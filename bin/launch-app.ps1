$ErrorActionPreference = 'SilentlyContinue'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$serverScript = Join-Path $rootDir 'ui\server.mjs'
$profileDir = Join-Path $rootDir '.app-profile'
$appUrl = 'http://127.0.0.1:8920'

# Auto-setup scrcpy + adb binaries on first run if cloned from source
$novaExe = Join-Path $rootDir 'engine\nova-cast.exe'
if (-not (Test-Path $novaExe)) {
  $downloadScript = Join-Path $scriptDir 'download-engine.ps1'
  if (Test-Path $downloadScript) {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $downloadScript
  }
}

function Test-ServerReady {
  try {
    $resp = Invoke-WebRequest -Uri "$appUrl/api/status" -UseBasicParsing -TimeoutSec 1
    return ($resp.StatusCode -eq 200)
  } catch {
    return $false
  }
}

$nodeProc = $null
if (-not (Test-ServerReady)) {
  $portableNode = Join-Path $rootDir 'runtime\node.exe'
  $nodeExe = if (Test-Path $portableNode) {
    $portableNode
  } else {
    (Get-Command node -ErrorAction SilentlyContinue).Source
  }
  if (-not $nodeExe -and (Test-Path 'C:\Program Files\nodejs\node.exe')) {
    $nodeExe = 'C:\Program Files\nodejs\node.exe'
  }
  if ($nodeExe) {
    $nodeProc = Start-Process -FilePath $nodeExe -ArgumentList "`"$serverScript`"" -WorkingDirectory $rootDir -WindowStyle Hidden -PassThru
    for ($i = 0; $i -lt 30; $i++) {
      if (Test-ServerReady) { break }
      Start-Sleep -Milliseconds 150
    }
  }
}

$edgePath = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$chromePath = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$browserExe = if (Test-Path $edgePath) { $edgePath } elseif (Test-Path $chromePath) { $chromePath } else { $null }

if ($browserExe) {
  $args = @(
    "--app=$appUrl",
    "--window-size=1260,780",
    "--user-data-dir=$profileDir",
    "--no-first-run"
  )
  Start-Process -FilePath $browserExe -ArgumentList $args -Wait
} else {
  Start-Process $appUrl
}

if ($nodeProc -and -not $nodeProc.HasExited) {
  Stop-Process -Id $nodeProc.Id -Force -ErrorAction SilentlyContinue
}
