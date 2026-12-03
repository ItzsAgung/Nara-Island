# Volume, kecerahan layar, baterai, serta CPU dan RAM. Nulis satu baris JSON tiap ada yang berubah.
# kecerahan: cuma layar bawaan laptop (WMI). Monitor eksternal biasanya nggak kebaca -> br = -1
# v3.1: nggak pakai stdin lagi, tutup sendiri kalau Electron mati, error dikirim ke stderr (island.log)
function Err($m){try{[Console]::Error.WriteLine([string]$m)}catch{}}
try{[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding $false}catch{Err "encoding: $_"}
$ProgressPreference='SilentlyContinue'
$ParentPid=0;[void][int]::TryParse([string]$env:ISLAND_PARENT,[ref]$ParentPid)
function ParentGone{
  if($ParentPid -le 0){return $false}
  try{$null=Get-Process -Id $ParentPid -ErrorAction Stop;return $false}catch{return $true}
}
Err ("sys.ps1 start, PowerShell "+$PSVersionTable.PSVersion+", mode "+$ExecutionContext.SessionState.LanguageMode)
try{Add-Type -AssemblyName System.Management}catch{Err "load System.Management: $_"}
$audioOk=$true
try{
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  int _0(); int _1(); int _2(); int _3();
  int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
  int _5();
  int GetMasterVolumeLevelScalar(out float pfLevel);
  int _7(); int _8(); int _9(); int _10();
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
  int GetMute([MarshalAs(UnmanagedType.Bool)] out bool pbMute);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { int Activate(ref Guid id, int clsCtx, IntPtr activationParams, out IAudioEndpointVolume aev); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { int f(); int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject { }
public class IslandAudio {
  static IAudioEndpointVolume ep; static DateTime at = DateTime.MinValue;
  static IAudioEndpointVolume Vol() {
    // device default bisa berganti (headset dicolok), jadi diperbarui tiap beberapa detik
    if (ep == null || (DateTime.UtcNow - at).TotalSeconds > 5) {
      var en = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator;
      IMMDevice dev = null;
      Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 1, out dev));
      IAudioEndpointVolume v = null;
      Guid id = typeof(IAudioEndpointVolume).GUID;
      Marshal.ThrowExceptionForHR(dev.Activate(ref id, 23, IntPtr.Zero, out v));
      ep = v; at = DateTime.UtcNow;
    }
    return ep;
  }
  public static float Volume { get { float v = -1; Marshal.ThrowExceptionForHR(Vol().GetMasterVolumeLevelScalar(out v)); return v; } }
  public static bool Mute { get { bool m; Marshal.ThrowExceptionForHR(Vol().GetMute(out m)); return m; } }
  // V0.5.5: slider volume di island. Nilai 0..1; volume yang dinaikkan sekaligus membuka mute (sama seperti tombol volume Windows).
  public static void SetVolume(float v) {
    if (v < 0f) v = 0f; if (v > 1f) v = 1f;
    Marshal.ThrowExceptionForHR(Vol().SetMasterVolumeLevelScalar(v, Guid.Empty));
    if (v > 0.001f) Marshal.ThrowExceptionForHR(Vol().SetMute(false, Guid.Empty));
  }
  public static void SetMute(bool m) { Marshal.ThrowExceptionForHR(Vol().SetMute(m, Guid.Empty)); }
}
'@
}catch{$audioOk=$false;Err "audio init: $_"}

# v3.6: CPU dan RAM lewat kernel32 (GetSystemTimes dan GlobalMemoryStatusEx). Ringan, nggak tergantung bahasa Windows.
$perfOk=$true
try{
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class IslandPerf {
  [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle, out long kernel, out long user);
  [StructLayout(LayoutKind.Sequential)]
  class MEMSTAT {
    public uint dwLength; public uint dwMemoryLoad;
    public ulong ullTotalPhys; public ulong ullAvailPhys;
    public ulong ullTotalPageFile; public ulong ullAvailPageFile;
    public ulong ullTotalVirtual; public ulong ullAvailVirtual; public ulong ullAvailExtendedVirtual;
    public MEMSTAT() { dwLength = (uint)Marshal.SizeOf(typeof(MEMSTAT)); }
  }
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool GlobalMemoryStatusEx([In, Out] MEMSTAT m);
  [DllImport("psapi.dll")] static extern bool EmptyWorkingSet(IntPtr h);
  // hemat RAM: buang sampah memori dan ciutkan working set proses ini (dipanggil ~30 detik sekali)
  public static void Trim() {
    try { GC.Collect(); GC.WaitForPendingFinalizers(); EmptyWorkingSet(System.Diagnostics.Process.GetCurrentProcess().Handle); } catch (Exception) { }
  }
  static long pi, pk, pu; static bool has;
  // dipanggil sekitar 1x per detik: pemakaian CPU 0-100, atau -1 kalau belum ada pembanding
  public static int Cpu() {
    long i, k, u;
    if (!GetSystemTimes(out i, out k, out u)) return -1;
    int r = -1;
    if (has) {
      long total = (k - pk) + (u - pu), idle = i - pi;
      if (total > 0) { r = (int)Math.Round(100.0 * (total - idle) / total); if (r < 0) r = 0; if (r > 100) r = 100; }
    }
    pi = i; pk = k; pu = u; has = true;
    return r;
  }
  // {persen terpakai, GB terpakai, GB total}
  public static double[] Mem() {
    MEMSTAT m = new MEMSTAT();
    if (!GlobalMemoryStatusEx(m)) return null;
    double t = m.ullTotalPhys / 1073741824.0, a = m.ullAvailPhys / 1073741824.0;
    return new double[] { m.dwMemoryLoad, Math.Round(t - a, 1), Math.Round(t, 1) };
  }
}
'@
}catch{$perfOk=$false;Err "perf init: $_"}

# V0.6.1: status Battery saver (GetSystemPowerStatus, SystemStatusFlag bit 0). Dipakai tombol Battery saver di panel slider. -1 kalau nggak terbaca.
$pwOk=$true
try{
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class IslandPower {
  [StructLayout(LayoutKind.Sequential)] struct SPS { public byte ac, bf, pct, sf; public uint life, full; }
  [DllImport("kernel32.dll")] static extern bool GetSystemPowerStatus(out SPS s);
  public static int Saver() { SPS s; return GetSystemPowerStatus(out s) ? (s.sf & 1) : -1; }
}
'@
}catch{$pwOk=$false;Err "power init: $_"}

$bs=$null;try{$bs=New-Object System.Management.ManagementObjectSearcher('root\WMI','SELECT CurrentBrightness FROM WmiMonitorBrightness')}catch{}
$bq=$null;try{$bq=New-Object System.Management.ManagementObjectSearcher('root\CIMV2','SELECT EstimatedChargeRemaining,BatteryStatus,EstimatedRunTime FROM Win32_Battery')}catch{}
function GetBr{
  if(-not $script:bs){return -1.0}
  try{foreach($o in $script:bs.Get()){return ([double]$o.CurrentBrightness)/100}}catch{if(-not $script:berr){$script:berr=$true;Err "brightness: $_"}}
  return -1.0
}
# V0.5.5: slider kecerahan di island (layar bawaan laptop, lewat WMI WmiMonitorBrightnessMethods; monitor eksternal biasanya nggak didukung)
$bm=$null;try{$bm=New-Object System.Management.ManagementObjectSearcher('root\WMI','SELECT * FROM WmiMonitorBrightnessMethods')}catch{}
function SetBr([int]$p){
  if(-not $script:bm){return}
  if($p -lt 0){$p=0};if($p -gt 100){$p=100}
  try{foreach($o in $script:bm.Get()){[void]$o.InvokeMethod('WmiSetBrightness',[object[]]@([uint32]1,[byte]$p))}}
  catch{if(-not $script:bserr){$script:bserr=$true;Err "set brightness: $_"}}
}
# V0.6: kecerahan yang halus. Dulu kecerahan dibaca tiap 0,8 dtk, jadi HUD/slider diam ~0,8 dtk lalu melompat (kelihatan jelas di video).
# Sekarang dua hal: (1) event WMI WmiMonitorBrightnessEvent (dikirim Windows begitu kecerahan berubah lewat tombol Fn / slider Windows)
# membangunkan pembacaan seketika, tanpa nunggu jadwal; (2) selama kecerahan lagi berubah ("burst", sampai 1,6 dtk setelah perubahan terakhir)
# dibaca tiap putaran loop (~40 ms), jadi sisi JS dapat ~15 sampel/dtk dan bisa meluncurkan bar dengan mulus. Di luar burst tetap hemat:
# 1 dtk sekali kalau event aktif (jaring pengaman), 0,6 dtk kalau event nggak tersedia di laptop ini.
$brEvt=$false
try{
  $bq2=New-Object System.Management.WqlEventQuery('SELECT * FROM WmiMonitorBrightnessEvent')
  $bsc=New-Object System.Management.ManagementScope('\\.\root\WMI')
  $script:bw=New-Object System.Management.ManagementEventWatcher($bsc,$bq2)
  [void](Register-ObjectEvent -InputObject $script:bw -EventName EventArrived -SourceIdentifier 'IslandBrEvt')
  $script:bw.Start()
  $brEvt=$true
}catch{Err "brightness event: $_"}
function BrEventPending{
  if(-not $script:brEvt){return $false}
  try{
    $ev=@(Get-Event -SourceIdentifier 'IslandBrEvt' -ErrorAction SilentlyContinue)
    if($ev.Count -gt 0){$ev|Remove-Event -ErrorAction SilentlyContinue;return $true}
  }catch{}
  return $false
}
# perintah dari Electron (slider di island): baris "vol:0.55", "br:70", "mute:1". Dibaca dari file $env:ISLAND_SYSCMD lalu dihapus.
$SysCmdFile=[string]$env:ISLAND_SYSCMD
function ReadSysCmds{
  try{
    if(-not $SysCmdFile -or -not [System.IO.File]::Exists($SysCmdFile)){return @()}
    $tmp=$SysCmdFile+'.p'
    Move-Item -LiteralPath $SysCmdFile -Destination $tmp -Force -ErrorAction Stop
    $t=Get-Content -LiteralPath $tmp -Raw
    Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
    return @(([string]$t) -split "`r?`n"|?{$_})
  }catch{return @()}
}
function GetBat{
  try{
    if($script:bq){foreach($b in $script:bq.Get()){
      $st=[int]$b.BatteryStatus;$run=[int64]$b.EstimatedRunTime
      $min=-1;if($st -eq 1 -and $run -gt 0 -and $run -lt 100000){$min=[int]$run}
      return [ordered]@{has=$true;pct=[int]$b.EstimatedChargeRemaining;chg=($st -in 2,3,6,7,8,9);min=$min}
    }}
  }catch{}
  return [ordered]@{has=$false;pct=100;chg=$false;min=-1}
}

# v0.5.4 hemat CPU: dulu TIAP iterasi (80 ms = 12,5x per detik) membuat [ordered]@{...} lalu ConvertTo-Json (relatif lambat di PowerShell 5.1)
# padahal hampir selalu nggak ada yang berubah. Sekarang JSON cuma dibuat kalau ada nilai yang berubah, dirakit langsung lewat String.Format
# (InvariantCulture, jadi titik desimalnya tetap titik di Windows berbahasa Indonesia). Hasil JSON-nya sama persis seperti sebelumnya.
# Jadwal tiap pembacaan sekarang berbasis waktu (Stopwatch): volume tiap 80 ms (HUD tetap responsif), kecerahan 0,8 dtk (kalau layar nggak punya
# data kecerahan: tiap 10 dtk, dulu query WMI sia-sia tiap 0,8 dtk), CPU/RAM 2 dtk, baterai 32 dtk.
$aerr='';$perr='';$last='';$bat=GetBat;$br=[math]::Round((GetBr),2);$vol=-1.0;$mute=$false;$cpu=-1;$ram=-1;$ramU=0.0;$ramT=0.0;$sv=-1;$nSv=0
$ci=[Globalization.CultureInfo]::InvariantCulture
$tf=@('false','true')
$fmt='{{"vol":{0:0.##},"mute":{1},"br":{2:0.##},"bat":{{"has":{3},"pct":{4},"chg":{5},"min":{6}}},"cpu":{7},"ram":{8},"ramU":{9:0.##},"ramT":{10:0.##},"bs":{11}}}'
$sw=[Diagnostics.Stopwatch]::StartNew()
$nPar=20000;$nTrim=30000;$nBr=800;$nCpu=0;$nBat=32000
$brBurst=0;$brIdle=$(if($brEvt){1000}else{600})      # V0.6: lihat komentar WmiMonitorBrightnessEvent di atas
$dirty=$true
while($true){
  $t=$sw.ElapsedMilliseconds
  if($t -ge $nPar){$nPar=$t+20000;if(ParentGone){exit}}       # Electron udah mati
  if($perfOk -and $t -ge $nTrim){$nTrim=$t+60000;try{[IslandPerf]::Trim()}catch{}}
  # V0.5.5: perintah slider. Kalau banyak masuk sekaligus (slider digeser), cuma nilai TERAKHIR tiap jenis yang dipakai.
  $cv=$null;$cm=$null;$cb=$null
  foreach($line in (ReadSysCmds)){
    try{
      if($line -like 'vol:*'){$cv=[float]::Parse($line.Substring(4),$ci)}
      elseif($line -like 'mute:*'){$cm=($line.Substring(5) -eq '1')}
      elseif($line -like 'br:*'){$cb=[int]::Parse($line.Substring(3),$ci)}
    }catch{Err "cmd '$line': $_"}
  }
  if($audioOk){
    try{
      if($null -ne $cv){[IslandAudio]::SetVolume([float]$cv)}
      if($null -ne $cm){[IslandAudio]::SetMute([bool]$cm)}
    }catch{if(-not $script:cerr){$script:cerr=$true;Err "set audio: $_"}}
  }
  if($null -ne $cb){SetBr $cb;$nBr=0;$brBurst=$t+1600}   # kecerahan dibaca ulang segera supaya slider/HUD ikut nilai sebenarnya
  if(BrEventPending){$nBr=0;$brBurst=$t+1600}            # V0.6: Windows bilang kecerahan berubah -> baca sekarang, lalu terus baca cepat (burst)
  if($audioOk){
    try{
      $v=[math]::Round([IslandAudio]::Volume,2);$mu=[IslandAudio]::Mute
      if($v -ne $vol -or $mu -ne $mute){$vol=$v;$mute=$mu;$dirty=$true}
    }catch{
      if("$_" -ne $script:aerr){$script:aerr="$_";Err "audio: $_"}
      if($vol -ne -1.0 -or $mute){$vol=-1.0;$mute=$false;$dirty=$true}
    }
  }
  if($t -ge $nBr){
    $b2=[math]::Round((GetBr),2)
    if($b2 -ne $br){$br=$b2;$dirty=$true;if($br -ge 0){$brBurst=$t+1600}}
    if($br -lt 0){$nBr=$t+10000}elseif($t -lt $brBurst){$nBr=0}else{$nBr=$t+$brIdle}   # burst: baca lagi di putaran berikutnya
  }
  if($perfOk -and $t -ge $nCpu){                    # CPU dan RAM tiap ~2 detik
    $nCpu=$t+2000
    try{
      $c=[IslandPerf]::Cpu();$mm=[IslandPerf]::Mem()
      if($c -ge 0 -and $c -ne $cpu){$cpu=$c;$dirty=$true}
      if($mm){
        $r=[int]$mm[0]
        if($r -ne $ram -or $mm[1] -ne $ramU -or $mm[2] -ne $ramT){$ram=$r;$ramU=$mm[1];$ramT=$mm[2];$dirty=$true}
      }
    }catch{if("$_" -ne $script:perr){$script:perr="$_";Err "perf: $_"}}
  }
  if($pwOk -and $t -ge $nSv){                       # V0.6.1: Battery saver tiap ~1 detik (murah: satu panggilan kernel32)
    $nSv=$t+1000
    try{$s2=[IslandPower]::Saver();if($s2 -ne $sv){$sv=$s2;$dirty=$true}}catch{if(-not $script:pwerr){$script:pwerr=$true;Err "power: $_"}}
  }
  if($t -ge $nBat){$nBat=$t+32000;$bat=GetBat;$dirty=$true}
  if($dirty){
    $dirty=$false
    $args2=[object[]]@([double]$vol,$tf[[int][bool]$mute],[double]$br,$tf[[int][bool]$bat.has],[int]$bat.pct,$tf[[int][bool]$bat.chg],[int]$bat.min,[int]$cpu,[int]$ram,[double]$ramU,[double]$ramT,[int]$sv)
    $j=[string]::Format($ci,$fmt,$args2)
    if($j -ne $last){$last=$j;try{[Console]::WriteLine($j)}catch{exit}}
  }
  if($t -lt $brBurst){Start-Sleep -Milliseconds 40}else{Start-Sleep -Milliseconds 80}
}
