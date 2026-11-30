$wscript = New-Object -ComObject WScript.Shell
$shortcutPath = "C:\Users\nova\Desktop\Nova Cast.lnk"
$shortcut = $wscript.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "C:\Users\nova\.gemini\antigravity\scratch\nova-cast\engine\launch-nova-cast.bat"
$shortcut.WorkingDirectory = "C:\Users\nova\.gemini\antigravity\scratch\nova-cast\engine"
$shortcut.Description = "Nova Cast - 120Hz Esports Mirror + HyperOS Voice Fix"
$shortcut.IconLocation = "shell32.dll,15"
$shortcut.Save()
Write-Output "Desktop shortcut updated!"
