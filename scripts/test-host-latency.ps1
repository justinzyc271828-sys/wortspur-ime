param([string]$Tag='control',[int]$Interval=0,[int]$Loops=4)
$ErrorActionPreference='Stop'
if($Tag -cnotmatch '^[a-z0-9-]+$'){throw 'Invalid label'}
. .\scripts\msvc.ps1 -Arch x64
$p=Join-Path $root 'checks\performance'
[void][IO.Directory]::CreateDirectory($p)
Invoke-WortspurCompiler node.exe @('tests/fluent.cjs','--cpp')
Invoke-WortspurCompiler cl.exe @('/nologo','/O2','/EHsc','/utf-8','/std:c++20','/permissive-','/MT','/DUNICODE','/D_UNICODE','/DWIN32_LEAN_AND_MEAN','/DNOMINMAX','/Iwindows','tests\host_latency.cpp',"/Fo$p\host-test.obj","/Fe$p\host-test.exe",'user32.lib','imm32.lib','psapi.lib','gdi32.lib','ole32.lib','oleaut32.lib','uuid.lib','shell32.lib','/link','/MANIFEST:EMBED',"/MANIFESTUAC:level='asInvoker' uiAccess='false'")
foreach($mode in 'rich','plain','null'){
 $dest=Join-Path $p "$Tag-$mode-$Interval"
 & "$p\host-test.exe" $mode "$Interval" "$Loops" "$dest.csv" *> "$dest.txt"
 if($LASTEXITCODE){Get-Content "$dest.txt" -Tail 5;throw "Check $mode"}
 Get-Content "$dest.txt" -Tail 2
}
