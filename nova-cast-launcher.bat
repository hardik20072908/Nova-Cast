@echo off
setlocal
title Nova Cast Control Center

set ROOT_DIR=%~dp0
set SCRIPT_DIR=%ROOT_DIR%bin
set ENGINE_DIR=%ROOT_DIR%engine

echo ========================================================
echo                 NOVA CAST v1.0
echo   Esports Screen Mirroring & Gaming Voice Fix
echo            Optimized for Poco X6 Pro
echo ========================================================
echo.
echo Choose an option:
echo   [1] Open Nova Cast Control Center (Modern Web Dashboard)
echo   [2] Quick Launch 120Hz Esports Mode (In-Game + Voice Chat)
echo   [3] Apply Poco X6 Pro HyperOS Audio Permission Fix
echo   [4] Quick Launch Standard Mirroring
echo   [5] Wireless Cast (120Hz Esports over Wi-Fi)
echo   [6] Exit
echo.

set /p CHOICE="Select [1-6] (Default: 1): "
if "%CHOICE%"=="" set CHOICE=1

if "%CHOICE%"=="1" (
    echo [Nova Cast] Starting Nova Cast Control Center on http://localhost:8920 ...
    start "" http://localhost:8920
    node "%ROOT_DIR%ui\server.mjs"
    goto end
)

if "%CHOICE%"=="2" (
    echo [Nova Cast] Launching 120Hz Esports Mode with HyperOS Voice Chat Fix...
    cd /d "%ROOT_DIR%\engine"
    nova-cast.exe --window-title=NovaCast --window-width=720 --max-fps=120 --video-bit-rate=16M --audio-source=playback --audio-dup --audio-buffer=50
    goto end
)

if "%CHOICE%"=="3" (
    call "%SCRIPT_DIR%\fix-poco-audio.bat"
    goto end
)

if "%CHOICE%"=="4" (
    echo [Nova Cast] Launching Standard Mirroring...
    call "%SCRIPT_DIR%\nova-cast.bat"
    goto end
)

if "%CHOICE%"=="5" (
    echo [Nova Cast] Launching Wireless Cast over Wi-Fi...
    cd /d "%ROOT_DIR%\engine"
    nova-cast.exe --tcpip --window-title=NovaCast --window-width=720 --window-x=50 --window-y=50 --always-on-top --max-fps=120 --video-bit-rate=16M --audio-source=playback --audio-dup --audio-buffer=50
    goto end
)

:end
endlocal
