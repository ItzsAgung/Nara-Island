@echo off
rem Ngetes pembaca media dan sistem tanpa app. Putar YouTube/Spotify dulu, lalu jalanin file ini.
cd /d "%~dp0"
set ISLAND_DIAG=1
echo Ngetes media.ps1 dan sys.ps1 masing-masing 8 detik...
powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($f in 'media','sys'){ $p=Start-Process -FilePath powershell -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File',($f+'.ps1') -NoNewWindow -PassThru -RedirectStandardOutput ('test-'+$f+'-out.txt') -RedirectStandardError ('test-'+$f+'-err.txt'); if(-not $p.WaitForExit(8000)){$p.Kill()} }"
echo.
echo ===== media.ps1: error =====
type test-media-err.txt
echo ===== media.ps1: output (3 baris pertama) =====
powershell -NoProfile -Command "Get-Content test-media-out.txt -TotalCount 3"
echo.
echo ===== sys.ps1: error =====
type test-sys-err.txt
echo ===== sys.ps1: output (3 baris pertama) =====
powershell -NoProfile -Command "Get-Content test-sys-out.txt -TotalCount 3"
echo.
echo Selesai. Kirim isi layar ini (atau file test-*-err.txt dan test-*-out.txt) ke Claude.
pause
