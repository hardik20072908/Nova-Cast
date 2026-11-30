$wscript = New-Object -ComObject WScript.Shell
$desktopPath = [Environment]::GetFolderPath("Desktop")
if (-not $desktopPath) {
    $desktopPath = "C:\Users\nova\Desktop"
}

$shortcutPath = Join-Path $desktopPath "Nova Cast.lnk"
$targetBat = "C:\Users\nova\.gemini\antigravity\scratch\nova-cast\nova-cast-launcher.bat"
$workDir = "C:\Users\nova\.gemini\antigravity\scratch\nova-cast"

$shortcut = $wscript.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $targetBat
$shortcut.WorkingDirectory = $workDir
$shortcut.Description = "Nova Cast - Esports Screen Mirroring & Poco X6 Pro Voice Fix"
$shortcut.IconLocation = "shell32.dll,15"
$shortcut.Save()

Write-Output "Created shortcut at: $shortcutPath"
Write-Output "Target: $targetBat"
