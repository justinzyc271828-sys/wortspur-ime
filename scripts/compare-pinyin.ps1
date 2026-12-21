# Paired local editor launches. Both processes own only cloaked test windows.
param([ValidateRange(1,12)][int]$Pairs=4,[ValidateRange(35,180)][int]$Cadence=95,
      [ValidatePattern('^[a-z0-9-]+$')][string]$Tag='comparison',
      [switch]$Installed,[switch]$Reuse,[switch]$Synchronize)
$ErrorActionPreference='Stop'
$Root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root
. "$PSScriptRoot\windows-output.ps1"
$dir="checks\pinyin-$Tag"
$dest=Join-Path $Root $dir
[void][IO.Directory]::CreateDirectory($dest)
$mode=if($Installed){'installed'}else{'candidate'}
$dll=if($Installed){Join-Path ([Environment]::GetFolderPath('ProgramFiles')) "$WortspurInstallName\Wortspur.dll"}else{Join-Path $Out 'x64\Wortspur.dll'}
if((Get-FileHash -LiteralPath $dll).Hash -ne (Get-FileHash -LiteralPath "$Out\x64\Wortspur.dll").Hash){throw 'Different binary'}
$exe=@{pinyin="$dest\paired-x64-pinyin.exe"}
$exe[$mode]=if($Installed){"$dest\paired-x64-installed.exe"}else{"$Out\x64\latency-paired.exe"}
if(!$Reuse){
 foreach($arm in 'pinyin',$mode){
   & pwsh -NoProfile -File "$PSScriptRoot\test-latency.ps1" -Arch x64 -Mode $arm -OutputDir $dir -Tag paired -BuildOnly
   if($LASTEXITCODE){throw "Cannot prepare $arm"}
 }
}
$hash=(Get-FileHash -LiteralPath $dll).Hash
foreach($round in 1..$Pairs){
 $order=if($round%4 -in 0,1){@('pinyin',$mode)}else{@($mode,'pinyin')}
 $target=([Environment]::TickCount64+6000).ToString()
 $pair=if($Synchronize){[guid]::NewGuid().ToString('N')}else{$null}
 $children=foreach($arm in $order){
   $base="$dest\side-$round-$arm"
   $arg=if($arm -eq 'pinyin'){'-'}else{'"'+$dll+'"'}
   Start-Process -FilePath $exe[$arm] -ArgumentList @($arm,"$Cadence",'1',$arg,"""$base.csv""") -WindowStyle Hidden -PassThru -Environment @{WORTSPUR_LAB_START=$target;WORTSPUR_LAB_SYNC=$pair} -RedirectStandardOutput "$base.txt" -RedirectStandardError "$base.err"
 }
 foreach($p in $children){$p.WaitForExit();$p.Refresh()}
 if($children.ExitCode -ne 0){
   Get-Content -LiteralPath "$dest\side-$round-pinyin.err","$dest\side-$round-$mode.err"
   throw "Check trial $round. No aggregate produced."
 }
 if($hash -ne (Get-FileHash -LiteralPath $dll).Hash){throw 'Binary was rebuilt during trial'}
 "PASS paired trial $round"
}
python -B -X utf8 tests\compare_pinyin.py "$dest" $mode $Pairs $Cadence $hash ([int]$Synchronize.IsPresent)
if($LASTEXITCODE){throw 'Comparison validation failed'}
