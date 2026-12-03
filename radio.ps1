# V0.6.1: Mode pesawat lewat Windows.Devices.Radios (Wi-Fi, Bluetooth, seluler, dll). Dijalankan main.js SEKALI per perintah,
# hasilnya satu baris JSON di stdout. Sengaja bukan di sys.ps1: SetStateAsync bisa makan beberapa detik dan akan menahan
# pembacaan volume/kecerahan di sys.ps1.
#   radio.ps1 get              -> {"ap":0|1,"n":<jumlah radio>}. ap=1 kalau ada radio dan semuanya mati.
#   radio.ps1 on               -> matikan semua radio yang menyala -> {"ap":1,"n":..,"off":["Wi-Fi","Bluetooth"]} (nama yang tadi dimatikan)
#   radio.ps1 off [a|b]        -> nyalakan lagi radio bernama a dan b (tanpa daftar = semua radio yang mati) -> {"ap":0,"n":..}
# Gagal / izin radio ditolak / nggak ada radio -> {"ap":-1,"n":0}, alasannya ke stderr (masuk island.log).
param([string]$Mode='get',[string]$Names='')
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
try{[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding $false}catch{}

function Done($ap,$n,$off){
  $j='{"ap":'+[int]$ap+',"n":'+[int]$n
  if($null -ne $off){$j+=',"off":'+(ConvertTo-Json -InputObject ([string[]]@($off)) -Compress)}
  [Console]::WriteLine($j+'}')
}

try{
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $gen=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
  if(-not $gen){throw 'AsTask tidak ditemukan, WinRT nggak bisa dipakai di sini'}
  # nunggu hasil async dengan batas waktu supaya nggak nge-hang selamanya
  function Aw($op,$t){
    $task=$gen.MakeGenericMethod($t).Invoke($null,@($op))
    if(-not $task.Wait(15000)){throw 'timeout nunggu Windows'}
    return $task.Result
  }
  [void][Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]
  [void][Windows.Devices.Radios.RadioAccessStatus,Windows.System.Devices,ContentType=WindowsRuntime]
  [void][Windows.Devices.Radios.RadioState,Windows.System.Devices,ContentType=WindowsRuntime]
  $acc=Aw ([Windows.Devices.Radios.Radio]::RequestAccessAsync()) ([Windows.Devices.Radios.RadioAccessStatus])
  if([string]$acc -ne 'Allowed'){throw "akses radio: $acc"}
  function Radios{return ,@(Aw ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]]))}

  $rs=Radios
  $off=$null
  if($Mode -eq 'on'){
    $off=@()
    foreach($r in $rs){
      if([string]$r.State -ne 'On'){continue}
      $st=Aw ($r.SetStateAsync([Windows.Devices.Radios.RadioState]::Off)) ([Windows.Devices.Radios.RadioAccessStatus])
      if([string]$st -eq 'Allowed'){$off+=[string]$r.Name}
    }
  }elseif($Mode -eq 'off'){
    $want=@($Names -split '\|'|?{$_})
    foreach($r in $rs){
      if([string]$r.State -ne 'Off'){continue}
      if($want.Count -gt 0 -and ($want -notcontains [string]$r.Name)){continue}
      [void](Aw ($r.SetStateAsync([Windows.Devices.Radios.RadioState]::On)) ([Windows.Devices.Radios.RadioAccessStatus]))
    }
  }
  if($Mode -ne 'get'){$rs=Radios}                      # baca ulang supaya hasilnya keadaan sebenarnya
  $n=$rs.Count
  $anyOn=@($rs|?{[string]$_.State -eq 'On'}).Count -gt 0
  Done $(if($n -gt 0 -and -not $anyOn){1}else{0}) $n $off
}catch{
  [Console]::Error.WriteLine("radio.ps1 ($Mode): $_")
  Done -1 0 $null
}
