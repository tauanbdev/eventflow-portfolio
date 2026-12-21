$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path $compiler)) { $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (!(Test-Path $compiler)) { throw '.NET Framework 4.8 compiler not available' }
$out = Join-Path $root 'bin'
New-Item -ItemType Directory -Force $out | Out-Null
$exe = Join-Path $out 'EventFlowNotifier.exe'
& $compiler /nologo /target:winexe /optimize+ /platform:anycpu /codepage:65001 "/win32icon:$root\eventflow.ico" "/out:$exe" /reference:System.dll /reference:System.Core.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Web.Extensions.dll /reference:System.Security.dll "$root\src\Notifier.cs"
if ($LASTEXITCODE -ne 0) { throw 'Compilation failed' }
$test = Start-Process -FilePath $exe -ArgumentList '--self-test' -PassThru -Wait
if ($test.ExitCode -ne 0) { throw "Self-test failed (exit $($test.ExitCode))" }
Write-Host "Build and offline self-test passed: $exe"
