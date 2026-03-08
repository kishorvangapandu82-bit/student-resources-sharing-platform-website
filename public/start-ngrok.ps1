<#
start-ngrok.ps1
Starts a local Python static server and an ngrok tunnel to it.
Requirements: Python on PATH, ngrok installed and authtoken configured (one-time).
Usage: .\start-ngrok.ps1 -Port 8000
#>

Param(
    [int]$Port = 8000
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

function Test-Command($cmd) {
    try {
        & $cmd --version > $null 2>&1
        return $true
    } catch {
        return $false
    }
}

if (-not (Test-Command python)) {
    Write-Host "Python not found in PATH. Install Python and add to PATH." -ForegroundColor Red
    exit 1
}

$ngrokCmd = 'ngrok'
if (-not (Test-Command ngrok)) {
    $localNgrok = Join-Path $scriptDir 'ngrok.exe'
    if (Test-Path $localNgrok) {
        $ngrokCmd = $localNgrok
    } else {
        Write-Host "ngrok not found. Place ngrok.exe in this folder or add ngrok to PATH." -ForegroundColor Yellow
        Write-Host "Download: https://ngrok.com/download"
        exit 1
    }
}

Write-Host "Starting Python server on port $Port (working dir: $scriptDir)..."
Start-Process -FilePath python -ArgumentList "-m", "http.server", $Port -WorkingDirectory $scriptDir -WindowStyle Normal

Start-Sleep -Seconds 1

Write-Host "Starting ngrok tunnel to http://localhost:$Port ..."
Start-Process -FilePath $ngrokCmd -ArgumentList "http", $Port -WorkingDirectory $scriptDir -WindowStyle Normal

Write-Host "`nDone. Two new windows should be open: one for the Python server and one for ngrok."
Write-Host "If ngrok asks for an authtoken, run: ngrok authtoken <YOUR_AUTHTOKEN> and re-run this script."
