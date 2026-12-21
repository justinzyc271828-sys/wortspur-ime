param([ValidateSet("x64","x86")] [string]$Arch='x64')
. "$PSScriptRoot\msvc.ps1" -Arch $Arch
Invoke-WortspurCompiler cl.exe @('/nologo','/MT','/utf-8','/std:c++20','/EHsc','/permissive-','/Zc:preprocessor','/DUNICODE','/D_UNICODE','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN','/Ivendor\quickjs','/Inative','/Iwindows','tests\storage_win.cpp',"/Fo$Obj\storage.obj","/Fe$Obj\storage.exe",$Quick,"$Obj\core.obj","$Obj\tip.res",'user32.lib','ole32.lib','uuid.lib','shell32.lib','advapi32.lib','bcrypt.lib')
Invoke-WortspurCompiler "$Obj\storage.exe" @("$Obj\study-$([guid]::NewGuid().ToString('N'))")
Invoke-WortspurCompiler cl.exe @('/nologo','/O2','/MT','/utf-8','/std:c++20','/EHsc','/permissive-','/Zc:preprocessor','/DUNICODE','/D_UNICODE','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN','/Ivendor\quickjs','/Inative','/Iwindows','tests\keyboard_storage.cpp',"/Fo$Obj\keyboard_storage.obj","/Fe$Obj\keyboard_storage.exe",$Quick,"$Obj\core.obj","$Obj\tip.res",'user32.lib','ole32.lib','uuid.lib','shell32.lib','advapi32.lib','bcrypt.lib')
Invoke-WortspurCompiler "$Obj\keyboard_storage.exe" @("$Obj\typing-$([guid]::NewGuid().ToString('N'))")
