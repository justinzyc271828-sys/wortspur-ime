# From the repository root, run pwsh -NoProfile -File scripts/verify.ps1.
# Builds into this checkout. No certificate, administrator rights, network or registered keyboard required.
param([switch]$LanguageOnly,[switch]$NativeInteraction)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
if($PSVersionTable.PSVersion -lt [version]'7.4'){throw 'PowerShell 7.4 or later required.'}
function Invoke-WortspurCheck([string]$Command,[string[]]$Argv){
    & $Command @Argv
    if($LASTEXITCODE){throw "Failed $Command $($Argv -join ' ')"}
}
function Invoke-WortspurScript([string]$Name,[string[]]$Flags=@()){
    Invoke-WortspurCheck pwsh (@('-NoProfile','-File',"scripts/$Name.ps1")+$Flags)
}
if($LanguageOnly){
    Invoke-WortspurCheck node @('scripts/bundle.cjs')
    foreach($name in 'reference','readings'){Invoke-WortspurCheck python @('-B','-X','utf8',"scripts/$name.py")}
}else{
    if(!$IsWindows -or ![Environment]::Is64BitProcess){throw 'Use x64 Windows, or use -LanguageOnly.'}
    . "$PSScriptRoot\windows-output.ps1"
    if(Test-Path -LiteralPath "$Out\Wortspur.cer"){throw 'Use a fresh checkout for a sealed release.'}
    foreach($arch in 'x64','x86'){Invoke-WortspurScript build-win @('-Arch',$arch)}
    Invoke-WortspurScript build-setup
}
Invoke-WortspurCheck node @('scripts/preview.cjs')
Invoke-WortspurScript test-windows-language
if($LanguageOnly){return}
foreach($arch in 'x64','x86'){
    foreach($test in 'test-readings','test-storage'){Invoke-WortspurScript $test @('-Arch',$arch)}
    if($NativeInteraction){
        Invoke-WortspurScript test-tsf @('-Arch',$arch,'-InactiveDesktop')
        Invoke-WortspurScript test-controls @('-Arch',$arch)
    }
}
if($NativeInteraction){Invoke-WortspurScript test-pad}
'PASS offline build and requested cases. Nothing was installed.'
