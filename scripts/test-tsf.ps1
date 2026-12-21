param([ValidateSet("x64","x86")] [string]$Arch='x64',[switch]$InactiveDesktop)
if($InactiveDesktop){$env:WORTSPUR_TEST_DESKTOP='1'}
. "$PSScriptRoot\msvc.ps1" -Arch $Arch
[void][IO.Directory]::CreateDirectory("$Root\checks")
Copy-Item -LiteralPath "$Bin\Wortspur.dll" -Destination "$Obj\Wortspur.dll"
if((Get-FileHash -LiteralPath "$Bin\Wortspur.dll").Hash -ne (Get-FileHash -LiteralPath "$Obj\Wortspur.dll").Hash){throw 'Fixture bytes differ'}
Invoke-WortspurCompiler cl.exe @('/nologo','/utf-8','/EHsc','/std:c++20','/permissive-','/MT','/DWINDOWS','/DUNICODE','/D_UNICODE','/DWIN32_LEAN_AND_MEAN','/DNOMINMAX','/Iwindows','tests\tsf_win.cpp',"/Fo$Obj\tsf_test.obj","/Fe$Obj\tsf_test.exe",'user32.lib','gdi32.lib','ole32.lib','oleaut32.lib','uuid.lib','/link','/MANIFEST:EMBED','/MANIFESTINPUT:tests\activation.manifest')
Invoke-WortspurCompiler "$Obj\tsf_test.exe" @("$Obj\Wortspur.dll")
Invoke-WortspurCompiler "$Obj\tsf_test.exe" @("$Obj\Wortspur.dll",'--transient')
Invoke-WortspurCompiler "$Obj\tsf_test.exe" @("$Obj\Wortspur.dll",'--chromium')
