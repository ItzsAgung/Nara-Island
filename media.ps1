# Baca media Windows (SMTC). Perintah (toggle | next | prev | seek:<detik>) dibaca dari file $env:ISLAND_CMD.
# v3.1: nggak pakai stdin lagi (dulu bisa bikin script keluar diam-diam), tutup sendiri kalau Electron mati,
#       semua error dikirim ke stderr supaya kecatat di island.log.
function Err($m){try{[Console]::Error.WriteLine([string]$m)}catch{}}
try{[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding $false}catch{Err "encoding: $_"}
$ProgressPreference='SilentlyContinue'
# hemat RAM: tiap ~30 detik sampah memori dibuang dan working set diciutkan (psapi EmptyWorkingSet)
try{
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class IslandMem {
  [DllImport("psapi.dll")] static extern bool EmptyWorkingSet(IntPtr h);
  public static void Trim() {
    try { GC.Collect(); GC.WaitForPendingFinalizers(); EmptyWorkingSet(System.Diagnostics.Process.GetCurrentProcess().Handle); } catch (Exception) { }
  }
}
'@
}catch{Err "mem init: $_"}
$ParentPid=0;[void][int]::TryParse([string]$env:ISLAND_PARENT,[ref]$ParentPid)
$CmdFile=[string]$env:ISLAND_CMD
$Diag=($env:ISLAND_DIAG -eq '1')
Err ("media.ps1 start, PowerShell "+$PSVersionTable.PSVersion+", mode "+$ExecutionContext.SessionState.LanguageMode)

try{Add-Type -AssemblyName System.Runtime.WindowsRuntime}catch{Err "load WinRT: $_"}
$gen=$null
try{$gen=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]}catch{Err "AsTask: $_"}
if(-not $gen){Err 'AsTask tidak ditemukan, WinRT nggak bisa dipakai di sini';exit 2}
# nunggu hasil async dengan batas waktu supaya nggak nge-hang selamanya
function Await($op,$t,$ms=5000){
  try{$task=$gen.MakeGenericMethod($t).Invoke($null,@($op));if(-not $task.Wait($ms)){return $null};return $task.Result}
  catch{Err "await: $_";return $null}
}
try{
  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]|Out-Null
  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]|Out-Null
  [Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime]|Out-Null
}catch{Err "load types: $_"}

function ParentGone{
  if($ParentPid -le 0){return $false}
  try{$null=Get-Process -Id $ParentPid -ErrorAction Stop;return $false}catch{return $true}
}
# ambil perintah yang ditulis Electron ke file, lalu hapus filenya
function ReadCmds{
  try{
    if(-not $CmdFile -or -not [System.IO.File]::Exists($CmdFile)){return @()}      # v0.5.4: dipanggil ~10x/detik saat lagu diputar; File.Exists jauh lebih ringan daripada cmdlet Test-Path
    $tmp=$CmdFile+'.p'
    Move-Item -LiteralPath $CmdFile -Destination $tmp -Force -ErrorAction Stop
    $t=Get-Content -LiteralPath $tmp -Raw
    Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
    return @(([string]$t) -split "`r?`n"|?{$_})
  }catch{return @()}
}

$mgr=$null;$tryMgr=0
while(-not $mgr){
  if(ParentGone){exit}
  $mgr=Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  if(-not $mgr){$tryMgr++;Err "session manager belum siap (percobaan $tryMgr)";Start-Sleep -Seconds 2}
}
Err 'session manager siap'

# pilih sesi: Playing > Paused > lainnya. Yang sebelumnya dipilih dan yang dianggap "current" Windows dapat bonus kecil
$script:selId=''
function Choose{
  $cands=@()
  try{$cands=@($mgr.GetSessions())}catch{Err "GetSessions: $_"}
  $cur=$null;try{$cur=$mgr.GetCurrentSession()}catch{}
  if($cands.Count -eq 0 -and $cur){$cands=@($cur)}
  $curId='';if($cur){$curId=[string]$cur.SourceAppUserModelId}
  $best=$null;$bs=-1
  foreach($s in $cands){
    try{
      $st=[string]$s.GetPlaybackInfo().PlaybackStatus;$id=[string]$s.SourceAppUserModelId;$sc=0
      if($st -eq 'Playing'){$sc=100}elseif($st -eq 'Paused'){$sc=10}
      if($id -eq $script:selId){$sc+=5}
      if($id -eq $curId){$sc+=3}
      if($sc -gt $bs){$bs=$sc;$best=$s}
    }catch{}
  }
  if($best){$script:selId=[string]$best.SourceAppUserModelId}
  return $best
}

# alasan terakhir cover gagal diambil (dikirim ke Diagnostics dan island.log)
$script:artWhy=''
function Thumb($pr){
  $script:artWhy=''
  try{
    $th=$pr.Thumbnail
    if(-not $th){$script:artWhy='belum ada thumbnail dari aplikasi';return ''}
    $st=Await ($th.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
    if(-not $st){$script:artWhy='OpenReadAsync gagal atau timeout';return ''}
    $b=$null
    try{
      $sz=[int64]$st.Size
      if($sz -gt 4000000){$script:artWhy="gambar terlalu besar ($sz byte)";return ''}
      # V0.5.2: dibaca sampai habis (batas 4 MB), nggak lagi menolak kalau Size dilaporkan 0 (beberapa browser begitu)
      $ns=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st)
      $ms=New-Object System.IO.MemoryStream
      $buf=New-Object byte[] 65536
      while(($rd=$ns.Read($buf,0,$buf.Length)) -gt 0){$ms.Write($buf,0,$rd);if($ms.Length -gt 4000000){$script:artWhy='gambar terlalu besar';return ''}}
      $b=$ms.ToArray()
    }finally{try{$st.Dispose()}catch{}}
    if($b -and $b.Length -gt 0){return [Convert]::ToBase64String($b)}
    $script:artWhy='hasil baca 0 byte'
  }catch{$script:artWhy="error: $_"}
  return ''
}

$lastKey='';$lastStatus='';$artFor='';$tries=0;$lastErr='';$lastWhy='';$tick=0
while($true){
  if($tick % 50 -eq 0 -and (ParentGone)){exit}       # Electron udah mati
  if($tick % 300 -eq 150){try{[IslandMem]::Trim()}catch{}}
  $force=$false
  foreach($cmd in (ReadCmds)){
    try{
      $s=Choose
      if($s){
        if($cmd -eq 'toggle'){[void](Await ($s.TryTogglePlayPauseAsync()) ([bool]))}
        elseif($cmd -eq 'next'){[void](Await ($s.TrySkipNextAsync()) ([bool]))}
        elseif($cmd -eq 'prev'){[void](Await ($s.TrySkipPreviousAsync()) ([bool]))}
        elseif($cmd -like 'seek:*'){$sec=[double]::Parse($cmd.Substring(5),[Globalization.CultureInfo]::InvariantCulture);[void](Await ($s.TryChangePlaybackPositionAsync([long]($sec*10000000))) ([bool]))}
      }
      $force=$true
    }catch{Err "ctl $cmd : $_"}
  }
  if($force -or $tick % 8 -eq 0){
    $o=[ordered]@{status='none';title='';artist='';album='';app='';pos=0;dur=0;key=''}
    try{
      $s=Choose
      if($s){
        $pr=Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        $o.status=[string]$s.GetPlaybackInfo().PlaybackStatus
        $script:lastStatus=$o.status
        $o.app=[string]$s.SourceAppUserModelId
        if($pr){$o.title=[string]$pr.Title;$o.artist=[string]$pr.Artist;$o.album=[string]$pr.AlbumTitle}
        $tl=$s.GetTimelineProperties()
        $dur=($tl.EndTime-$tl.StartTime).TotalSeconds;$pos=$tl.Position.TotalSeconds
        # Posisi = Position + waktu sejak LastUpdatedTime. Beberapa aplikasi (browser, Spotify) TIDAK memperbarui LastUpdatedTime
        # saat lagu di-resume dari pause atau ganti lagu, jadi selisihnya ikut menghitung lama pause (posisi lompat maju, lirik ikut salah).
        # Kalau kita sendiri melihat perubahan itu dan LastUpdatedTime ternyata lebih tua dari 2,5 dtk sebelum kejadian, pakai waktu kejadian.
        $now=[DateTimeOffset]::UtcNow;$lu=$tl.LastUpdatedTime
        if($null -ne $script:prevSt -and $o.status -ne $script:prevSt -and $o.status -eq 'Playing'){$script:playObs=$now}
        $script:prevSt=$o.status
        $kNow=$o.title+'|'+$o.artist
        if($null -ne $script:prevK -and $kNow -ne $script:prevK){$script:keyObs=$now}
        $script:prevK=$kNow
        if($o.status -eq 'Playing'){
          $ref=$lu
          foreach($ob in @($script:playObs,$script:keyObs)){if($null -ne $ob -and $ob -gt $ref -and ($ob-$lu).TotalSeconds -gt 2.5 -and ($now-$ob).TotalSeconds -lt 3600){$ref=$ob}}
          if($ref -ne $lu -and $script:lastFix -ne $ref){$script:lastFix=$ref;Err ("posisi basi dikoreksi: LastUpdatedTime tua "+[math]::Round(($ref-$lu).TotalSeconds,1)+" dtk")}
          $d=($now-$ref).TotalSeconds;if($d -gt 0 -and $d -lt 86400){$pos+=$d}
        }
        if($dur -gt 0){$o.dur=[math]::Round($dur,1);if($pos -gt $dur){$pos=$dur}}
        $o.pos=[math]::Round([math]::Max(0,$pos),1)
        $o.key=$o.title+'|'+$o.artist
        if($o.key -ne $lastKey){$lastKey=$o.key;$tries=0;$artFor=''}
        if(-not $Diag -and $pr -and $artFor -ne $o.key -and ($tries -lt 30 -or ($tries -lt 60 -and $tick % 80 -eq 0))){   # cover dikirim sekali per lagu, dicoba sampai ~25 detik (YouTube sering telat ngasih)
          $tries++;$a=Thumb $pr
          if($a){$o['art']=$a;$artFor=$o.key;Err ("cover ok: $([int]($a.Length*3/4)) byte (percobaan $tries)")}
          elseif($script:artWhy -ne $lastWhy){$lastWhy=$script:artWhy;Err ("cover belum ada: $($script:artWhy) (percobaan $tries)")}
        }
        $o['at']=$tries;$o['aw']=$script:artWhy
      }
    }catch{if("$_" -ne $lastErr){$lastErr="$_";Err "poll: $_"}}
    try{[Console]::WriteLine(($o|ConvertTo-Json -Compress))}catch{exit}
  }
  $tick++
  $delay=if($script:lastStatus -eq 'Playing'){100}else{300}
  Start-Sleep -Milliseconds $delay
}
