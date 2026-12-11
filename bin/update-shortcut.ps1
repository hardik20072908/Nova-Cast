$wscript = New-Object -ComObject WScript.Shell
$rootDir = Split-Path -Parent $PSScriptRoot
$desktopPath = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktopPath "Nova Cast.lnk"
$vbsTarget = Join-Path $PSScriptRoot "nova-cast-app.vbs"
$logoIco = Join-Path $rootDir "ui\logo.ico"
$iconExe = Join-Path $rootDir "engine\nova-cast.exe"

$shortcut = $wscript.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "$env:WINDIR\System32\wscript.exe"
$shortcut.Arguments = "`"$vbsTarget`""
$shortcut.WorkingDirectory = $rootDir
$shortcut.Description = "Nova Cast Desktop App - An App By Hardik"
if (Test-Path $logoIco) {
    $shortcut.IconLocation = "$logoIco,0"
} elseif (Test-Path $iconExe) {
    $shortcut.IconLocation = "$iconExe,0"
} else {
    $shortcut.IconLocation = "shell32.dll,15"
}
$shortcut.Save()
Write-Output "Created Desktop shortcut at: $shortcutPath"
