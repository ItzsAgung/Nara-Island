@echo off
rem Bikin Nara-Island V0.6.3: Setup installer (.exe) DAN versi portable (.exe).
rem Dijalankan di laptop lu (yang ada Node.js), butuh internet buat download tool build.
rem Hasilnya ada di folder "dist".
cd /d "%~dp0"
set CSC_IDENTITY_AUTO_DISCOVERY=false

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nggak ketemu. Install dulu dari https://nodejs.org lalu coba lagi.
  pause
  exit /b 1
)

echo [1/2] npm install...
call npm install
if errorlevel 1 ( echo npm install gagal. & pause & exit /b 1 )

echo.
echo [2/2] Bikin .exe Setup + portable (bisa beberapa menit, pertama kali download tool)...
call npm run dist
if errorlevel 1 (
  echo.
  echo Build gagal. Kalau ada error "Cannot create symbolic link":
  echo   klik kanan build.bat lalu "Run as administrator", atau nyalain Developer Mode di Windows Settings.
  pause
  exit /b 1
)

echo.
echo Selesai! Cek folder "dist":
echo   Nara-Island-Setup-*.exe     = installer (pasang ke PC, ada shortcut dan uninstall)
echo   Nara-Island-Portable-*.exe  = tanpa install, tinggal klik dua kali
echo Buat update otomatis: upload file ini ke GitHub Release (lihat README).
start "" "%~dp0dist"
pause
