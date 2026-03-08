Param(
    [int]$Port = 8000
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$venvPython = Join-Path $scriptDir '.venv\Scripts\python.exe'

function Find-PythonExecutable {
    if (Test-Path $venvPython) { return $venvPython }
    # check Windows Python launcher
    try { & py --version > $null 2>&1; return 'py' } catch {}
    try { & python --version > $null 2>&1; return 'python' } catch {}
    return $null
}

$pythonExe = Find-PythonExecutable
if (-not $pythonExe) {
    Write-Host "No Python executable found. Install Python or create a venv first." -ForegroundColor Red
    Write-Host "Download: https://www.python.org/downloads/" -ForegroundColor Yellow
    exit 1
}

Write-Host "Starting HTTP server on port $Port using: $pythonExe"
Start-Process -FilePath $pythonExe -ArgumentList '-m','http.server',$Port,'--bind','0.0.0.0' -WorkingDirectory $scriptDir -NoNewWindow
Write-Host "Server started. Open http://<this-pc-ip>:$Port or http://127.0.0.1:$Port in browser."