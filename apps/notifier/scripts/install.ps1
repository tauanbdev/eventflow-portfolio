$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'build.ps1')
$root = Split-Path -Parent $PSScriptRoot
$dest = Join-Path $env:LOCALAPPDATA 'EventFlowNotifier'
New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item (Join-Path $root 'bin\EventFlowNotifier.exe') $dest -Force
$cfg = Join-Path $dest 'notificador-config.json'
if (!(Test-Path $cfg)) { Copy-Item (Join-Path $root 'notificador-config.example.json') $cfg }
Write-Host "Edit the configuration before signing in: $cfg"
Start-Process notepad.exe -ArgumentList ('"' + $cfg + '"')
Write-Host "Executable: $dest\EventFlowNotifier.exe"
