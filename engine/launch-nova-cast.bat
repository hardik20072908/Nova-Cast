@echo off
setlocal
title Nova Cast

cd /d "%~dp0"

echo ========================================================
echo   NOVA CAST - Poco X6 Pro 120Hz Esports Mirror
echo ========================================================
echo.
echo   Screen window will open in a moment...
echo   Controls: Ctrl+C to stop, Ctrl+H = home, Ctrl+B = back
echo.

nova-cast.exe --window-title=NovaCast --window-width=720 --window-x=50 --window-y=50 --always-on-top --max-fps=120 --video-bit-rate=16M --audio-source=playback --audio-dup --audio-buffer=50

echo.
echo [Nova Cast] Session ended.
pause
endlocal
