param([ValidateSet('x64','x86')][string]$Arch='x64',
 [ValidateSet('pinyin','installed','excluded','baseline','candidate','probe')][string]$Mode='candidate',
 [int]$Interval=0,[int]$Rounds=1,[ValidatePattern('^[a-z0-9-]+$')][string]$Tag='trial',
 [string]$OutputDir='checks\performance',[string]$BinaryDir='',[switch]$Reuse,[switch]$BuildOnly)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
. "$PSScriptRoot\windows-output.ps1"
$dest=[IO.Path]::GetFullPath((Join-Path $root $OutputDir))
if(!$dest.StartsWith("$root\checks\")){throw 'Use a project-local check directory'}
[void][IO.Directory]::CreateDirectory($dest)
$base=Join-Path $dest "$Tag-$Arch-$Mode"
$log="$base-$Interval.csv"
$exe="$base.exe"
if($Mode -eq 'pinyin'){
  $dll='-'
  $desc=(Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\Microsoft\CTF\TIP\{81D4E9C9-1D3B-41BC-9E6C-4B40BF79E35E}\LanguageProfile\0x00000804\{FA550B04-5AD7-411F-A5AC-CA038EC515D7}').Description
  if($desc -ne 'Microsoft Pinyin'){throw 'Unexpected comparison client'}
}elseif($Mode -in 'installed','excluded'){
  $pf=if($Arch -eq 'x64'){'ProgramFiles'}else{'ProgramFilesX86'}
  $dll=Join-Path ([Environment]::GetFolderPath($pf)) "$WortspurInstallName\Wortspur.dll"
  $pins=Get-Content -LiteralPath "release\windows-$variant.json" -Raw|ConvertFrom-Json
  if((Get-FileHash -LiteralPath $dll).Hash -ne $pins.sha256."$Arch/Wortspur.dll" -or (Get-AuthenticodeSignature -LiteralPath $dll).Status -ne 'Valid'){throw 'Installed component differs'}
}else{
  $bin=if($BinaryDir){[IO.Path]::GetFullPath((Join-Path $root $BinaryDir))}else{Join-Path $Out $Arch}
  if(!$bin.StartsWith("$root\checks\") -and !$bin.StartsWith("$root\out\")){throw 'Expected a workspace DLL'}
  $dll=Join-Path $bin 'Wortspur.dll'
  $exe=Join-Path $bin "latency-$Tag.exe"
}
if(!$Reuse){
  . "$PSScriptRoot\msvc.ps1" -Arch $Arch
  Invoke-WortspurCompiler node.exe @('tests/fluent.cjs','--cpp')
  $options=@('/nologo','/utf-8','/std:c++20','/permissive-','/O2','/MT','/EHsc','/DUNICODE','/D_UNICODE','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN')
  $manifest=@()
  if($Mode -in 'probe','candidate','baseline'){
    $work=Split-Path -Parent $dll
    $include=if(Test-Path -LiteralPath "$work\types.hpp"){$work}else{"$root\windows"}
    $options+="/I$include"
    $m=if(Test-Path -LiteralPath "$work\activation.manifest"){"$work\activation.manifest"}else{"$root\tests\activation.manifest"}
    $manifest+="/MANIFESTINPUT:$m"
  }
  Invoke-WortspurCompiler cl.exe ($options+@('/Iwindows','tests\latency_win.cpp',"/Fo$base.obj","/Fe$exe",'user32.lib','gdi32.lib','ole32.lib','oleaut32.lib','uuid.lib','shell32.lib','/link','/MANIFEST:EMBED',"/MANIFESTUAC:level='asInvoker' uiAccess='false'")+$manifest)
}
if($BuildOnly){return}
& $exe $Mode "$Interval" "$Rounds" $dll $log
if($LASTEXITCODE){throw "Timing $Mode failed $LASTEXITCODE"}
