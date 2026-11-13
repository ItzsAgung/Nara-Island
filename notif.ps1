# Pembaca notifikasi Windows untuk Shuzu Island (v4.10).
# Dua cara, dicoba berurutan:
#  1) UserNotificationListener (API resmi Windows). Butuh izin "akses notifikasi" dari Windows.
#  2) Cadangan: baca database notifikasi Windows milik user sendiri (%LOCALAPPDATA%\Microsoft\Windows\Notifications\wpndatabase.db)
#     lewat winsqlite3.dll bawaan Windows. Dipakai kalau cara 1 ditolak (biasanya untuk app yang bukan paket MSIX).
# Keluaran: satu JSON per baris.
#   {"type":"notification","id":..,"app":..,"title":..,"text":..}
#   {"type":"status","status":"ok|denied|unavailable","mode":"listener|db","message":..}
# Notifikasi yang sudah ada waktu island dibuka TIDAK diputar ulang, cuma yang baru masuk.
function Err($m){try{[Console]::Error.WriteLine([string]$m)}catch{}}
try{[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding $false}catch{}
$ProgressPreference='SilentlyContinue'
$ErrorActionPreference='Continue'
function Out-Json($o){try{[Console]::Out.WriteLine(($o|ConvertTo-Json -Compress -Depth 6));[Console]::Out.Flush()}catch{Err "out: $_"}}
function Status($s,$mode,$msg){Out-Json ([ordered]@{type='status';status=$s;mode=$mode;message=$msg})}
$ParentPid=0;[void][int]::TryParse([string]$env:ISLAND_PARENT,[ref]$ParentPid)
function ParentGone{
  if($ParentPid -le 0){return $false}
  try{$null=Get-Process -Id $ParentPid -ErrorAction Stop;return $false}catch{return $true}
}
Err ("notif.ps1 start, PowerShell "+$PSVersionTable.PSVersion)

# ---------- nama app yang enak dibaca ----------
$Known=[ordered]@{whatsapp='WhatsApp';telegram='Telegram';discord='Discord';msedge='Edge';chrome='Chrome';outlook='Outlook';teams='Teams';slack='Slack';spotify='Spotify';instagram='Instagram';signal='Signal';facebook='Facebook';messenger='Messenger';gmail='Gmail';firefox='Firefox';zoom='Zoom';line='LINE';tiktok='TikTok';twitter='X'}
function Friendly($id){
  if(-not $id){return 'Windows'}
  $n=[string]$id
  $n=$n -replace '!.*$',''
  $n=$n -replace '_[a-z0-9]{13}$',''
  $n=($n -split '[\\/]')[-1]
  $n=$n -replace '\.exe$',''
  $parts=@($n -split '\.')
  $n=$parts[$parts.Count-1]
  if($n -match '^(app|main)$' -and $parts.Count -gt 1){$n=$parts[$parts.Count-2]}
  $low=$n.ToLower()
  foreach($k in $Known.Keys){if($low.Contains($k)){return $Known[$k]}}
  $n=$n -replace 'Desktop$',''
  $n=[regex]::Replace($n,'(?<=[a-z])(?=[A-Z])',' ')
  if(-not $n){return [string]$id}
  return $n
}

# ---------- cara 1: UserNotificationListener ----------
$script:gen=$null;$script:awaitOk=$true;$listener=$null
function Await($op,$t,$ms=8000){
  $script:awaitOk=$false
  try{$task=$script:gen.MakeGenericMethod($t).Invoke($null,@($op));if(-not $task.Wait($ms)){return $null};$script:awaitOk=$true;return ,$task.Result}
  catch{Err "await: $($_.Exception.Message)";return $null}
}
function Init-Listener{
  try{Add-Type -AssemblyName System.Runtime.WindowsRuntime}catch{Err "load WinRT: $_"}
  try{$script:gen=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]}catch{Err "AsTask: $_"}
  if(-not $script:gen){return 'noastask'}
  try{
    [Windows.UI.Notifications.Management.UserNotificationListener,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null
    [Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null
    [Windows.UI.Notifications.UserNotification,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null
    [Windows.UI.Notifications.NotificationKinds,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null
    [Windows.UI.Notifications.KnownNotificationBindings,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null
    $script:listener=[Windows.UI.Notifications.Management.UserNotificationListener]::Current
    $st=[string]$script:listener.GetAccessStatus()
    if($st -ne 'Allowed'){
      $r=Await ($script:listener.RequestAccessAsync()) ([Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus]) 20000
      $st=if($script:awaitOk -and $r){[string]$r[0]}else{'error'}
    }
    Err "listener access: $st"
    if($st -ne 'Allowed'){return 'denied:'+$st}
    # coba sekali beneran: kalau Windows menolak di sini, jangan anggap berhasil
    $t=[System.Collections.Generic.IReadOnlyList[Windows.UI.Notifications.UserNotification]]
    $null=Await ($script:listener.GetNotificationsAsync([Windows.UI.Notifications.NotificationKinds]::Toast)) $t 8000
    if(-not $script:awaitOk){return 'error:GetNotificationsAsync gagal'}
    return 'ok'
  }catch{Err "listener init: $($_.Exception.Message)";return 'error:'+$_.Exception.Message}
}
$script:lSeen=@{};$script:lPrimed=$false;$script:lFail=0
function Poll-Listener{
  $out=@()
  $t=[System.Collections.Generic.IReadOnlyList[Windows.UI.Notifications.UserNotification]]
  $items=Await ($script:listener.GetNotificationsAsync([Windows.UI.Notifications.NotificationKinds]::Toast)) $t 8000
  if(-not $script:awaitOk){$script:lFail++;return $null}
  $script:lFail=0
  $now=@{}
  foreach($item in @($items[0])){
    if(-not $item){continue}
    $id=[string]$item.Id;$now[$id]=1
    if($script:lSeen.ContainsKey($id)){continue}
    if($script:lPrimed){
      try{
        $binding=$item.Notification.Visual.GetBinding([Windows.UI.Notifications.KnownNotificationBindings]::ToastGeneric)
        if($binding){
          $vals=@($binding.GetTextElements()|ForEach-Object{[string]$_.Text}|?{$_})
          if($vals.Count -gt 0){
            $app='Windows';try{$app=[string]$item.AppInfo.DisplayInfo.DisplayName}catch{}
            $out+=,([ordered]@{type='notification';id='l'+$id;app=$app;title=$vals[0];text=(($vals|Select-Object -Skip 1) -join ' · ')})
          }
        }
      }catch{Err "baca notif: $($_.Exception.Message)"}
    }
  }
  $script:lSeen=$now;$script:lPrimed=$true
  return $out
}

# ---------- cara 2: wpndatabase.db lewat winsqlite3.dll ----------
$dbOk=$false
try{
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class IslandSql {
  const string D = "winsqlite3.dll";
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern int sqlite3_open_v2(byte[] f, out IntPtr db, int flags, IntPtr vfs);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern int sqlite3_close(IntPtr db);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern int sqlite3_busy_timeout(IntPtr db, int ms);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern int sqlite3_prepare_v2(IntPtr db, byte[] sql, int n, out IntPtr st, IntPtr tail);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern int sqlite3_step(IntPtr st);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern int sqlite3_finalize(IntPtr st);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern long sqlite3_column_int64(IntPtr st, int i);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern IntPtr sqlite3_column_blob(IntPtr st, int i);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern int sqlite3_column_bytes(IntPtr st, int i);
  [DllImport(D, CallingConvention = CallingConvention.Cdecl)] static extern IntPtr sqlite3_errmsg(IntPtr db);
  [DllImport("psapi.dll")] static extern bool EmptyWorkingSet(IntPtr h);
  public static void Trim() { try { GC.Collect(); GC.WaitForPendingFinalizers(); EmptyWorkingSet(System.Diagnostics.Process.GetCurrentProcess().Handle); } catch (Exception) { } }
  public static string Err = "";
  static byte[] Z(string s) { return Encoding.UTF8.GetBytes(s + "\0"); }
  static byte[] Blob(IntPtr st, int i) {
    int n = sqlite3_column_bytes(st, i);
    byte[] b = new byte[n];
    if (n > 0) { IntPtr p = sqlite3_column_blob(st, i); if (p != IntPtr.Zero) Marshal.Copy(p, b, 0, n); }
    return b;
  }
  static string Txt(byte[] b) {
    if (b.Length == 0) return "";
    string s;
    if (b.Length >= 2 && b[0] == 0xFF && b[1] == 0xFE) s = Encoding.Unicode.GetString(b);
    else if (b.Length >= 4 && b[1] == 0 && b[3] == 0) s = Encoding.Unicode.GetString(b);
    else s = Encoding.UTF8.GetString(b);
    return s.TrimStart('\uFEFF');
  }
  public static bool Copy(string src, string dst) {
    try {
      using (FileStream i = new FileStream(src, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
      using (FileStream o = new FileStream(dst, FileMode.Create, FileAccess.Write)) { i.CopyTo(o); }
      return true;
    } catch (Exception e) { Err = "copy: " + e.Message; return false; }
  }
  // kolom: 0 = id (int), 1 = app id (teks), 2 = payload (teks/blob), 3 = waktu (int)
  public static List<string[]> Query(string path, string sql, int flags) {
    IntPtr db = IntPtr.Zero, st = IntPtr.Zero;
    try {
      int rc = sqlite3_open_v2(Z(path), out db, flags, IntPtr.Zero);
      if (rc != 0) { Err = "open rc=" + rc; return null; }
      sqlite3_busy_timeout(db, 1500);
      rc = sqlite3_prepare_v2(db, Z(sql), -1, out st, IntPtr.Zero);
      if (rc != 0) { Err = "prepare rc=" + rc + " " + Marshal.PtrToStringAnsi(sqlite3_errmsg(db)); return null; }
      List<string[]> rows = new List<string[]>();
      while (true) {
        rc = sqlite3_step(st);
        if (rc == 100) rows.Add(new string[] { sqlite3_column_int64(st, 0).ToString(), Txt(Blob(st, 1)), Txt(Blob(st, 2)), sqlite3_column_int64(st, 3).ToString() });
        else if (rc == 101) break;
        else { Err = "step rc=" + rc + " " + Marshal.PtrToStringAnsi(sqlite3_errmsg(db)); return null; }
        if (rows.Count > 200) break;
      }
      return rows;
    } catch (Exception e) { Err = "sqlite: " + e.Message; return null; }
    finally { if (st != IntPtr.Zero) sqlite3_finalize(st); if (db != IntPtr.Zero) sqlite3_close(db); }
  }
}
'@
$dbOk=$true
}catch{Err "winsqlite3 init: $($_.Exception.Message)"}

$dbDir=Join-Path ([string]$env:LOCALAPPDATA) 'Microsoft\Windows\Notifications'
$dbPath=Join-Path $dbDir 'wpndatabase.db'
$tmpDir=Join-Path ([IO.Path]::GetTempPath()) ('island-wpn-'+$PID)
$script:dbCopy=$false;$script:lastSig='';$script:since=0;$script:dSeen=@{};$script:dFail=0
function DbSql($since,$withType){
  $w=if($withType){"n.Type='toast' AND "}else{''}
  return "SELECT n.Id, h.PrimaryId, n.Payload, n.ArrivalTime FROM Notification n LEFT JOIN NotificationHandler h ON h.RecordId=n.HandlerId WHERE $w n.ArrivalTime>=$since ORDER BY n.ArrivalTime LIMIT 200"
}
function DbSig{
  $s=''
  foreach($ext in '','-wal'){try{$f=New-Object IO.FileInfo ($dbPath+$ext);if($f.Exists){$s+=[string]$f.Length+'/'+[string]$f.LastWriteTimeUtc.Ticks+';'}}catch{}}
  return $s
}
$script:dbRows=$null
# $true kalau query berhasil (hasil di $script:dbRows, bisa kosong). Sengaja nggak mengembalikan koleksi lewat pipeline
# karena PowerShell membongkar koleksi kosong jadi $null dan itu nggak bisa dibedakan dari error.
function DbFetch{
  $script:dbRows=$null
  $q=DbSql $script:since $true
  if($script:dbCopy){
    $sig=DbSig
    if($sig -eq $script:lastSig){$script:dbRows=@();return $true}
    if(-not (Test-Path -LiteralPath $tmpDir)){[void](New-Item -ItemType Directory -Path $tmpDir -Force)}
    foreach($ext in '','-wal'){
      $src=$dbPath+$ext;$dst=Join-Path $tmpDir ('wpn.db'+$ext)
      if(Test-Path -LiteralPath $src){if(-not [IslandSql]::Copy($src,$dst)){return $false}}
      elseif(Test-Path -LiteralPath $dst){Remove-Item -LiteralPath $dst -Force -ErrorAction SilentlyContinue}
    }
    Remove-Item -LiteralPath (Join-Path $tmpDir 'wpn.db-shm') -Force -ErrorAction SilentlyContinue
    $cp=Join-Path $tmpDir 'wpn.db'
    $rows=[IslandSql]::Query($cp,$q,2)      # salinan pribadi: boleh read-write supaya WAL bisa dipulihkan
    if($null -eq $rows -and [IslandSql]::Err -match 'no such column'){$rows=[IslandSql]::Query($cp,(DbSql $script:since $false),2)}
    if($null -eq $rows){return $false}
    $script:lastSig=$sig;$script:dbRows=$rows;return $true
  }
  $rows=[IslandSql]::Query($dbPath,$q,1)
  if($null -eq $rows -and [IslandSql]::Err -match 'no such column'){$rows=[IslandSql]::Query($dbPath,(DbSql $script:since $false),1)}
  if($null -eq $rows){return $false}
  $script:dbRows=$rows;return $true
}
function Init-Db{
  if(-not $dbOk){return 'error:winsqlite3 tidak bisa dimuat'}
  if(-not (Test-Path -LiteralPath $dbPath)){return 'error:wpndatabase.db tidak ditemukan'}
  $script:since=[DateTime]::UtcNow.ToFileTimeUtc()
  if(-not (DbFetch)){
    Err ("db langsung gagal: "+[IslandSql]::Err+", coba lewat salinan")
    $script:dbCopy=$true;$script:lastSig=''
    if(-not (DbFetch)){return 'error:'+[IslandSql]::Err}
  }
  return 'ok'
}
function Poll-Db{
  if(-not (DbFetch)){$script:dFail++;return $null}
  $script:dFail=0
  $out=@();$now=@{}
  foreach($r in $script:dbRows){
    if(-not $r){continue}
    $key=$r[0]+':'+$r[3];$now[$key]=1
    if([int64]$r[3] -gt $script:since){$script:since=[int64]$r[3]}
    if($script:dSeen.ContainsKey($key)){continue}
    try{
      $x=New-Object System.Xml.XmlDocument;$x.LoadXml(([string]$r[2]).Trim())
      $nodes=@($x.SelectNodes("//binding[@template='ToastGeneric']/text"))
      if($nodes.Count -eq 0){$nodes=@($x.SelectNodes("//binding/text"))}
      $vals=@()
      foreach($n in $nodes){if($n.GetAttribute('placement') -eq 'attribution'){continue};$t=([string]$n.InnerText).Trim();if($t){$vals+=$t}}
      if($vals.Count -eq 0){continue}
      $out+=,([ordered]@{type='notification';id='d'+$key;app=(Friendly $r[1]);title=$vals[0];text=(($vals|Select-Object -Skip 1) -join ' · ')})
    }catch{Err "payload: $($_.Exception.Message)"}
  }
  $script:dSeen=$now
  return $out
}

# ---------- jalan ----------
$mode='';$why=''
$li=Init-Listener
if($li -eq 'ok'){$mode='listener'}
else{
  Err "listener tidak dipakai ($li), coba database notifikasi"
  $di=Init-Db
  if($di -eq 'ok'){$mode='db'}else{$why="listener: $li; db: $di"}
}
if(-not $mode){
  $st=if($li -like 'denied*'){'denied'}else{'unavailable'}
  Status $st '' $why
  # jangan keluar (nanti di-restart terus tiap beberapa detik), diam saja sampai island ditutup
  while($true){if(ParentGone){exit};Start-Sleep -Seconds 5}
}
Status 'ok' $mode ''
Err "notif mode: $mode"
$tick=0
while($true){
  if(ParentGone){try{if(Test-Path -LiteralPath $tmpDir){Remove-Item -LiteralPath $tmpDir -Recurse -Force -ErrorAction SilentlyContinue}}catch{};exit}
  $res=$null
  try{if($mode -eq 'listener'){$res=Poll-Listener}else{$res=Poll-Db}}catch{Err "poll: $($_.Exception.Message)"}
  if($res -ne $null){foreach($n in @($res)){if($n){Out-Json $n}}}
  # listener error terus-menerus: pindah ke database
  if($mode -eq 'listener' -and $script:lFail -ge 5){
    Err 'listener gagal 5x, pindah ke database notifikasi'
    $di=Init-Db
    if($di -eq 'ok'){$mode='db';Status 'ok' 'db' ''}else{Status 'unavailable' '' ("listener gagal; db: $di");$script:lFail=0}
  }
  if($mode -eq 'db' -and $script:dFail -ge 10){Status 'unavailable' 'db' ([IslandSql]::Err);$script:dFail=0}
  $tick++
  if($tick % 30 -eq 0){if($dbOk){try{[IslandSql]::Trim()}catch{}}else{[GC]::Collect()}}      # hemat RAM: ciutkan working set tiap ~30 dtk
  Start-Sleep -Milliseconds 1000
}
