@echo off
setlocal
title Nova Cast Launcher

set SCRIPT_DIR=%~dp0
set ROOT_DIR=%SCRIPT_DIR%..
set ENGINE_DIR=%ROOT_DIR%\engine

if exist "%ENGINE_DIR%\nova-cast.exe" (
    set "EXE_PATH=%ENGINE_DIR%\nova-cast.exe"
) else if exist "%ENGINE_DIR%\scrcpy.exe" (
    set "EXE_PATH=%ENGINE_DIR%\scrcpy.exe"
) else (
    echo [Nova Cast] Error: Engine not found. Run nova-cast-launcher.bat first.
    pause
    exit /b 1
)

echo [Nova Cast] Launching Nova Cast - Poco X6 Pro screen mirror window...
cd /d "%ENGINE_DIR%"
"%EXE_PATH%" --window-title="Nova Cast" --window-width=720 --window-height=1560 %*
endlocal
