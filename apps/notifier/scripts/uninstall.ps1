$ErrorActionPreference = 'Stop'
$dest = Join-Path $env:LOCALAPPDATA 'EventFlowNotifier'
if (Get-Process EventFlowNotifier -ErrorAction SilentlyContinue) { throw 'Close EventFlow from its tray menu first.' }
if ((Read-Host 'Delete this local app and local session only? Type REMOVE') -ne 'REMOVE') { return }
Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name EventFlowNotifier -ErrorAction SilentlyContinue
foreach ($file in @('EventFlowNotifier.exe','notificador-config.json','sessao.bin','sessao.bin.tmp')) {
  $path = Join-Path $dest $file
  if (Test-Path $path) { Remove-Item -LiteralPath $path }
}
