param([ValidateSet("x64","x86")] [string] $Arch="x64")
. "$PSScriptRoot\msvc.ps1" -Arch $Arch
$test=Join-Path $Obj 'readings.exe'
if((Get-FileHash -LiteralPath "$Obj\reader.wsg").Hash -ne (Get-FileHash -LiteralPath 'build\reader.wsg').Hash){throw 'Rebuild both reading copies'}
Invoke-WortspurCompiler cl.exe @('/nologo','/O2','/utf-8','/std:c++20','/permissive-','/MT','/EHsc','/DUNICODE','/D_UNICODE','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN','/Iwindows','/Ivendor\quickjs','/Inative','tests\readings_win.cpp',"/Fo$Obj\readings.obj","/Fe$test",'ole32.lib','uuid.lib','shlwapi.lib','shell32.lib','user32.lib','advapi32.lib','/link','/MANIFEST:EMBED',"/MANIFESTUAC:level='asInvoker' uiAccess='false'")
Invoke-WortspurCompiler $test @()
