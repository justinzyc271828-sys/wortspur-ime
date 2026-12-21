# Dot-source from a clean PowerShell 7 process. Keep compiler effects process-local.
param([ValidateSet("x64","x86")] [string] $Arch="x64")
$ErrorActionPreference="Stop"
$Root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root
$vswhere=Join-Path "${env:ProgramFiles(x86)}" "Microsoft Visual Studio\Installer\vswhere.exe"
$vs=& $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if(-not $vs) {throw "Install Visual Studio Build Tools with Desktop development with C++ and the Windows SDK."}
$module=Join-Path $vs 'Common7\Tools\Microsoft.VisualStudio.DevShell.dll'
Import-Module -Name $module
Enter-VsDevShell -VsInstallPath $vs -SkipAutomaticLocation -DevCmdArguments "-arch=$Arch -host_arch=x64 -no_logo" | Out-Null
if($env:VSCMD_ARG_TGT_ARCH -ne $Arch){throw "Unexpected compiler target. Launch the $Arch script from a fresh pwsh -NoProfile process."}
$Obj=Join-Path $Root "build\win-$Arch"
. "$PSScriptRoot\windows-output.ps1"
$Bin=Join-Path $Out $Arch
foreach ($dir in $Obj,$Bin) {[void][IO.Directory]::CreateDirectory($dir)}
function Invoke-WortspurCompiler([string]$File,[string[]]$Arguments) {
  & $File @Arguments
  if($LASTEXITCODE -ne 0) {throw "$File exited with code $LASTEXITCODE"}
}
$Quick=Join-Path $Obj 'qjs.obj'
$QjsSource=Get-Item -LiteralPath 'vendor\quickjs\quickjs-amalgam.c'
if (-not (Test-Path -LiteralPath $Quick) -or (Get-Item -LiteralPath $Quick).LastWriteTimeUtc -lt $QjsSource.LastWriteTimeUtc) {
  Invoke-WortspurCompiler cl.exe @('/nologo','/c','/O2','/MT','/utf-8','/std:c11','/experimental:c11atomics','/D_CRT_SECURE_NO_WARNINGS','/DQUICKJS_NG_BUILD','/DNDEBUG','/Zc:preprocessor','/guard:cf','/W1',"/Fo$Quick",$QjsSource.FullName)
}
