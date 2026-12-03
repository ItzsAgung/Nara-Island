# Robust fullscreen detector for Windows. Emits {"fs":true/false} only on change.
function Err($m){try{[Console]::Error.WriteLine([string]$m)}catch{}}
$ProgressPreference='SilentlyContinue'
$mine=@(); foreach($x in ([string]$env:ISLAND_HWNDS -split ',')){try{if($x){$mine+=[int64]$x}}catch{}}
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public class IslandFullscreen {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
  [StructLayout(LayoutKind.Sequential)] public struct MONITORINFO { public uint cbSize; public RECT rcMonitor; public RECT rcWork; public uint flags; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h,out RECT r);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr h,uint flags);
  [DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr h,ref MONITORINFO i);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h,StringBuilder s,int n);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h,int n);
  [DllImport("shell32.dll")] public static extern int SHQueryUserNotificationState(out int state);
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);
  public static bool LDown(){ return (GetAsyncKeyState(1) & 0x8000) != 0; }
  [DllImport("psapi.dll")] static extern bool EmptyWorkingSet(IntPtr h);
  public static void Trim(){ try{ GC.Collect(); GC.WaitForPendingFinalizers(); EmptyWorkingSet(System.Diagnostics.Process.GetCurrentProcess().Handle); }catch(Exception){} }
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
  public static uint ForegroundPid(){uint p=0;try{GetWindowThreadProcessId(GetForegroundWindow(),out p);}catch(Exception){}return p;}
  public static long Foreground(){return GetForegroundWindow().ToInt64();}
  public static bool ShellFullscreen(){int s=0;try{if(SHQueryUserNotificationState(out s)==0)return s==3||s==4;}catch{}return false;}
  public static bool GeometryFullscreen(){
    IntPtr h=GetForegroundWindow(); if(h==IntPtr.Zero)return false;
    var name=new StringBuilder(128);GetClassName(h,name,name.Capacity);string c=name.ToString();
    if(c=="Progman"||c=="WorkerW"||c=="Shell_TrayWnd")return false;
    RECT r;if(!GetWindowRect(h,out r))return false;IntPtr m=MonitorFromWindow(h,2);var i=new MONITORINFO();i.cbSize=(uint)Marshal.SizeOf(typeof(MONITORINFO));if(!GetMonitorInfo(m,ref i))return false;
    bool covers=r.L<=i.rcMonitor.L+4&&r.T<=i.rcMonitor.T+4&&r.R>=i.rcMonitor.R-4&&r.B>=i.rcMonitor.B-4;
    if(!covers)return false;
    int style=GetWindowLong(h,-16); // WS_CAPTION
    bool borderless=(style&0x00C00000)==0;
    return borderless||ShellFullscreen();
  }
}
'@
# v0.5.4: jendela milik Nara-Island (island + Settings) dikenali lewat PID proses utama (ISLAND_PARENT), jadi script ini nggak perlu di-restart
# tiap Settings dibuka/ditutup (dulu: PowerShell baru + kompilasi C# tiap kali). Daftar HWND tetap dipakai sebagai cadangan.
$ParentPid=0;[void][int]::TryParse([string]$env:ISLAND_PARENT,[ref]$ParentPid)
# ISLAND_BTN=0 (Shelf drag dimatikan): nggak perlu baca tombol mouse, loop 250 ms. Kalau nyala: 50 ms (dulu 40 ms), cek fullscreen tiap 5 iterasi (~250 ms)
$btnOn=([string]$env:ISLAND_BTN -ne '0')
$sleepMs=250;$every=1;$trimEvery=120
if($btnOn){$sleepMs=50;$every=5;$trimEvery=600}
# FIX v0.5.4: script lain (sys/media/notif) berhenti sendiri kalau Electron mati; yang ini dulu nggak, jadi kalau app di-kill lewat Task Manager
# watcher-nya jadi yatim dan polling terus sampai reboot. Sekarang cek tiap ~30 dtk.
function ParentGone{if($ParentPid -le 0){return $false};try{$pp=[Diagnostics.Process]::GetProcessById($ParentPid);return $pp.HasExited}catch{return $true}}
$last=$null;$n=0;$lb=$false
while($true){
  $n++;if($n % $trimEvery -eq 1){try{[IslandFullscreen]::Trim()}catch{};if($n -gt 1 -and (ParentGone)){exit}}      # hemat RAM: ciutkan working set PowerShell tiap ~30 dtk
  if($btnOn){
    try{$b=[IslandFullscreen]::LDown();if($b -ne $lb){$lb=$b;if($b){[Console]::WriteLine('{"btn":true}')}else{[Console]::WriteLine('{"btn":false}')}}}catch{Err $_}
  }
  if($n -eq 1 -or ($n % $every) -eq 0){
    try{
      $fg=[IslandFullscreen]::Foreground();$mineNow=($mine -contains $fg)
      if((-not $mineNow) -and $ParentPid -gt 0){$mineNow=([IslandFullscreen]::ForegroundPid() -eq $ParentPid)}
      $v=(-not $mineNow) -and ([IslandFullscreen]::ShellFullscreen() -or [IslandFullscreen]::GeometryFullscreen())
      if($null -eq $last -or $v -ne $last){$last=$v;if($v){[Console]::WriteLine('{"fs":true}')}else{[Console]::WriteLine('{"fs":false}')}}
    }catch{Err $_}
  }
  Start-Sleep -Milliseconds $sleepMs
}
