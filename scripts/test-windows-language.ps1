# Run from a completed local bundle. Never replace a sealed package.
param([switch]$WithCorpora,[string]$LocalSpellingFile)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
function Invoke-WortspurNodeCheck([string[]]$Argv){
    & node.exe @Argv
    if($LASTEXITCODE){throw "Failed node check $($Argv -join ' ')"}
}
Invoke-WortspurNodeCheck @('--test','tests/engine.test.js','tests/mobile.test.js','tests/learning.test.js')
if(Test-Path -LiteralPath 'build\reader.wsg'){Invoke-WortspurNodeCheck @('tests/readings.cjs')}
foreach($name in 'packed','writing','fluent','reference','daily','transfer','daily-windows','correspondence','context','transfer-031','scenarios','beginner','practice','typing-flow'){
    $cli=@("tests/$name.cjs")
    if($name -in 'daily','transfer','daily-windows','correspondence','context','transfer-031','scenarios'){$cli+='--strict'}
    Invoke-WortspurNodeCheck $cli
}
if($LocalSpellingFile){Invoke-WortspurNodeCheck @('tests/local-lexicon.cjs',$LocalSpellingFile)}
if($WithCorpora){
    foreach($probe in 'gsd-dev','gsd-test','pud-test'){Invoke-WortspurNodeCheck @('tests/natural.cjs',$probe,'--with-reference','--details')}
}
