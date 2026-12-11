$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$rootDir = Split-Path -Parent $PSScriptRoot
$engineDir = Join-Path $rootDir 'engine'
if (-not (Test-Path $engineDir)) {
    New-Item -ItemType Directory -Path $engineDir -Force | Out-Null
}

Write-Output "[Nova Cast] Fetching latest scrcpy + adb release info from GitHub..."
$headers = @{ 'User-Agent' = 'NovaCast-Setup' }
$release = Invoke-RestMethod -Uri 'https://api.github.com/repos/genymobile/scrcpy/releases/latest' -Headers $headers
$asset = $release.assets | Where-Object { $_.name -like 'scrcpy-win64-*.zip' } | Select-Object -First 1

if (-not $asset) {
    throw "Could not locate scrcpy-win64 zip asset in latest release."
}

Write-Output "[Nova Cast] Downloading: $($asset.name)..."
$destZip = Join-Path $engineDir "scrcpy.zip"
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $destZip -Headers $headers

Write-Output "[Nova Cast] Extracting binaries..."
$tempDir = Join-Path $engineDir "temp_extract"
if (Test-Path $tempDir) { Remove-Item $tempDir -Recurse -Force }
Expand-Archive -Path $destZip -DestinationPath $tempDir -Force

$extractedFolder = Get-ChildItem $tempDir | Where-Object { $_.PSIsContainer } | Select-Object -First 1
if ($extractedFolder) {
    Copy-Item -Path "$($extractedFolder.FullName)\*" -Destination $engineDir -Recurse -Force
} else {
    Copy-Item -Path "$tempDir\*" -Destination $engineDir -Recurse -Force
}

# Create branded nova-cast.exe
$scrcpyExe = Join-Path $engineDir "scrcpy.exe"
$novaExe = Join-Path $engineDir "nova-cast.exe"
if (Test-Path $scrcpyExe) {
    Copy-Item $scrcpyExe $novaExe -Force
}

$customLogo = Join-Path $rootDir 'ui\logo.png'
if (Test-Path $customLogo) {
    Copy-Item $customLogo (Join-Path $engineDir 'scrcpy.png') -Force
}

# Cleanup
Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $destZip -Force -ErrorAction SilentlyContinue

Write-Output "[Nova Cast] Engine setup complete! Binaries installed:"
Get-ChildItem $engineDir -Filter "*.exe" | Select-Object Name
