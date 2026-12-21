$ErrorActionPreference='Stop'
. "$PSScriptRoot\msvc.ps1" -Arch x64
Invoke-WortspurCompiler cl.exe @('/nologo','/O2','/MT','/utf-8','/Zc:preprocessor','/DNOMINMAX','/Ivendor\quickjs','/Inative','/std:c++20','/EHsc','/permissive-','/W3',"/Fo$Obj\portable_core.obj",'tests\portable_core.cpp',"/Fe$Obj\portable_core.exe",$Quick,'bcrypt.lib','advapi32.lib','user32.lib','ole32.lib')
& "$Obj\portable_core.exe"
if($LASTEXITCODE){throw 'portable runtime failed'}
