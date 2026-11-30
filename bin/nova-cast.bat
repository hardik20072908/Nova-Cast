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
    echo [Nova Cast] Engine binaries not found in %ENGINE_DIR%
    echo [Nova Cast] Running engine setup...
    node "%SCRIPT_DIR%setup-engine.mjs"
    if exist "%ENGINE_DIR%\nova-cast.exe" (
        set "EXE_PATH=%ENGINE_DIR%\nova-cast.exe"
    ) else if exist "%ENGINE_DIR%\scrcpy.exe" (
        set "EXE_PATH=%ENGINE_DIR%\scrcpy.exe"
    ) else (
        echo [Nova Cast] Error: Could not locate Nova Cast engine executable.
        pause
        exit /b 1
    )
)

echo [Nova Cast] Launching Nova Cast screen mirroring...
"%EXE_PATH%" --window-title="Nova Cast - Poco X6 Pro" %*
endlocal
