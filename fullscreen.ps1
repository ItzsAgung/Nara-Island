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
  [DllImport("psapi.dll")] static extern bool EmptyWorkingSet(IntPtr h);
  public static void Trim(){ try{ GC.Collect(); GC.WaitForPendingFinalizers(); EmptyWorkingSet(System.Diagnostics.Process.GetCurrentProcess().Handle); }catch(Exception){} }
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
$last=$null;$n=0
while($true){
  $n++;if($n % 120 -eq 1){try{[IslandFullscreen]::Trim()}catch{}}      # hemat RAM: ciutkan working set PowerShell tiap ~30 dtk
  try{$fg=[IslandFullscreen]::Foreground();$mineNow=$mine -contains $fg;$v=(-not $mineNow) -and ([IslandFullscreen]::ShellFullscreen() -or [IslandFullscreen]::GeometryFullscreen());if($null -eq $last -or $v -ne $last){$last=$v;[Console]::WriteLine((@{fs=$v}|ConvertTo-Json -Compress))}}catch{Err $_}
  Start-Sleep -Milliseconds 250
}
