@echo off
setlocal
title Nova Cast - Poco X6 Pro Audio Fixer

set SCRIPT_DIR=%~dp0
set ROOT_DIR=%SCRIPT_DIR%..
set ENGINE_DIR=%ROOT_DIR%\engine

set ADB=adb
if exist "%ENGINE_DIR%\adb.exe" (
    set "ADB=%ENGINE_DIR%\adb.exe"
)

echo ========================================================
echo   Nova Cast: Poco X6 Pro HyperOS Audio Permission Fixer
echo ========================================================
echo.
echo [1/3] Checking connected devices...
"%ADB%" devices
echo.

echo [2/3] Granting audio recording and playback capture permissions...
"%ADB%" shell cmd appops set com.genymobile.scrcpy RECORD_AUDIO allow
"%ADB%" shell pm grant com.genymobile.scrcpy android.permission.RECORD_AUDIO
"%ADB%" shell cmd appops set com.genymobile.scrcpy CAPTURE_AUDIO_OUTPUT allow
echo [Done] Permissions updated.
echo.

echo [3/3] Optimizing audio latency and buffer properties...
"%ADB%" shell settings put global op_voice_recording_half_second 0
echo [Done] HyperOS optimization complete.
echo.
echo ========================================================
echo  Poco X6 Pro is now ready for in-game voice chat casting!
echo  Launch Nova Cast with Gaming Audio Mode (--audio-dup).
echo ========================================================
pause
endlocal
