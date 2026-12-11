$wscript = New-Object -ComObject WScript.Shell
$shortcutPath = "C:\Users\nova\Desktop\Nova Cast.lnk"
$vbsTarget = "C:\Users\nova\.gemini\antigravity\scratch\nova-cast\bin\nova-cast-app.vbs"
$iconExe = "C:\Users\nova\.gemini\antigravity\scratch\nova-cast\engine\nova-cast.exe"

$shortcut = $wscript.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "$env:WINDIR\System32\wscript.exe"
$shortcut.Arguments = "`"$vbsTarget`""
$shortcut.WorkingDirectory = "C:\Users\nova\.gemini\antigravity\scratch\nova-cast"
$shortcut.Description = "Nova Cast Desktop App - An App By Hardik"
if (Test-Path $iconExe) {
    $shortcut.IconLocation = "$iconExe,0"
} else {
    $shortcut.IconLocation = "shell32.dll,15"
}
$shortcut.Save()
Write-Output "Desktop shortcut updated to zero-terminal Nova Cast Desktop App!"
