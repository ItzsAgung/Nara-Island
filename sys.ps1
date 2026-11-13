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

$bs=$null;try{$bs=New-Object System.Management.ManagementObjectSearcher('root\WMI','SELECT CurrentBrightness FROM WmiMonitorBrightness')}catch{}
$bq=$null;try{$bq=New-Object System.Management.ManagementObjectSearcher('root\CIMV2','SELECT EstimatedChargeRemaining,BatteryStatus,EstimatedRunTime FROM Win32_Battery')}catch{}
function GetBr{
  if(-not $script:bs){return -1.0}
  try{foreach($o in $script:bs.Get()){return ([double]$o.CurrentBrightness)/100}}catch{if(-not $script:berr){$script:berr=$true;Err "brightness: $_"}}
  return -1.0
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

$aerr='';$perr='';$last='';$i=0;$bat=GetBat;$br=GetBr;$vol=-1.0;$mute=$false;$cpu=-1;$ram=-1;$ramU=0.0;$ramT=0.0
# v3.3: volume dibaca tiap ~40 ms (murah, cuma COM), kecerahan tiap ~200 ms (WMI lebih berat), baterai tiap ~16 detik.
# Supaya HUD di island bisa ngikutin tombol volume/kecerahan dengan halus (nggak loncat-loncat tiap 250 ms).
while($true){
  if($i % 250 -eq 0 -and (ParentGone)){exit}       # Electron udah mati
  if($perfOk -and $i % 750 -eq 375){try{[IslandPerf]::Trim()}catch{}}
  if($audioOk){try{$vol=[math]::Round([IslandAudio]::Volume,2);$mute=[IslandAudio]::Mute}catch{if("$_" -ne $script:aerr){$script:aerr="$_";Err "audio: $_"};$vol=-1.0;$mute=$false}}
  if($i % 10 -eq 0){$br=GetBr}
  if($perfOk -and $i % 25 -eq 0){                    # CPU dan RAM tiap ~1 detik
    try{$c=[IslandPerf]::Cpu();if($c -ge 0){$cpu=$c};$m=[IslandPerf]::Mem();if($m){$ram=[int]$m[0];$ramU=$m[1];$ramT=$m[2]}}
    catch{if("$_" -ne $script:perr){$script:perr="$_";Err "perf: $_"}}
  }
  if($i -gt 0 -and $i % 400 -eq 0){$bat=GetBat}
  $i++
  $o=[ordered]@{vol=$vol;mute=$mute;br=[math]::Round($br,2);bat=$bat;cpu=$cpu;ram=$ram;ramU=$ramU;ramT=$ramT}
  $j=$o|ConvertTo-Json -Compress -Depth 3
  if($j -ne $last){$last=$j;try{[Console]::WriteLine($j)}catch{exit}}
  Start-Sleep -Milliseconds 80
}
