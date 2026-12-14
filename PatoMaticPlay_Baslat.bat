@echo off
setlocal EnableExtensions
title PatoMaticPlay - Baslat

set "BOT_DIR=C:\PatoMaticPlay"
set "CADDY_CONFIG=C:\Caddy\Caddyfile"

if /I "%~1"=="/kur" goto INSTALL
if /I "%~1"=="/kaldir" goto UNINSTALL

echo =======================================
echo       PATOMATICPLAY BASLATICI
echo =======================================

if not exist "%BOT_DIR%\webhook.js" (
    echo [HATA] %BOT_DIR%\webhook.js bulunamadi.
    pause
    exit /b 1
)
if not exist "%CADDY_CONFIG%" (
    echo [HATA] %CADDY_CONFIG% bulunamadi.
    pause
    exit /b 1
)

where node.exe >nul 2>&1
if errorlevel 1 (
    echo [HATA] node.exe PATH icinde bulunamadi.
    pause
    exit /b 1
)
where caddy.exe >nul 2>&1
if errorlevel 1 (
    echo [HATA] caddy.exe PATH icinde bulunamadi.
    pause
    exit /b 1
)

rem Port kullanimini kontrol et; baska servisi ikinci kez baslatma.
powershell.exe -NoProfile -Command "if(Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue){exit 0}else{exit 1}" >nul 2>&1
if not errorlevel 1 (
    echo [BOT] 3001 portu zaten dinleniyor. Ikinci kopya baslatilmadi.
) else (
    echo [BOT] Baslatiliyor...
    start "PatoMaticPlay BOT" /min cmd.exe /k "cd /d C:\PatoMaticPlay && node webhook.js"
)

powershell.exe -NoProfile -Command "if(Get-NetTCPConnection -LocalPort 443 -State Listen -ErrorAction SilentlyContinue){exit 0}else{exit 1}" >nul 2>&1
if not errorlevel 1 (
    echo [HTTPS] 443 portu zaten dinleniyor. Ikinci Caddy baslatilmadi.
) else (
    echo [HTTPS] Caddy baslatiliyor...
    start "PatoMaticPlay HTTPS" /min cmd.exe /k "caddy run --config C:\Caddy\Caddyfile --adapter caddyfile"
)

echo.
echo Webhook: https://patomaticplay.duckdns.org/health
echo.
echo Windows oturum acilisinda otomatik baslatmak icin:
echo   "%~f0" /kur
echo.
exit /b 0

:INSTALL
set "STARTUP_DIR=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
if not exist "%STARTUP_DIR%" mkdir "%STARTUP_DIR%"
copy /Y "%~f0" "%STARTUP_DIR%\PatoMaticPlay_Baslat.bat" >nul
if errorlevel 1 (
    echo [HATA] Otomatik baslatma klasorune kopyalanamadi.
    pause
    exit /b 1
)
echo [OK] Windows oturum acilisinda otomatik baslatma etkin.
echo Dosya: "%STARTUP_DIR%\PatoMaticPlay_Baslat.bat"
echo Not: Bu yontem Windows kullanici oturumu acildiginda calisir.
pause
exit /b 0

:UNINSTALL
set "STARTUP_FILE=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\PatoMaticPlay_Baslat.bat"
if exist "%STARTUP_FILE%" del /Q "%STARTUP_FILE%"
echo [OK] Otomatik baslatma kaydi kaldirildi.
pause
exit /b 0
