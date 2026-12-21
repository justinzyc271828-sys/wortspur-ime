# Embed the final binaries and perform read-only PE and resource checks. No privileged operations.
. "$PSScriptRoot\msvc.ps1" -Arch x64
if($variant -cne '0.4.0'){throw 'Use this source only for its own release identity.'}
if($variant -ceq '0.3.0-audit'){throw 'The local compatibility build shares the installed identity. Never install this build.'}
$Location=$Out
if(Test-Path -LiteralPath "$Out\Wortspur.cer"){throw 'Sealed release. Set a new WORTSPUR_WINDOWS_VARIANT.'}
$setup=Join-Path $Location 'WortspurSetup.exe'
foreach($cpu in 'x64','x86'){
  if((Get-FileHash -LiteralPath "$Location\$cpu\reader.wsg").Hash -cne (Get-FileHash -LiteralPath "$Location\reader.wsg").Hash){throw 'Reader builds must match'}
}
$receipt=foreach($component in 'x64\Wortspur.dll','x86\Wortspur.dll','x64\Wortspur.exe','reader.wsg'){
  $hash=(Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $Location $component)).Hash
  "$hash  $component"
}
$receipt | Set-Content -LiteralPath "$Location\receipt.txt" -Encoding ascii
Invoke-WortspurCompiler python.exe @('-X','utf8','-B','scripts/notices.py')
Invoke-WortspurCompiler rc.exe @('/nologo','/Iassets','/Iwindows',"/I$Location",'/I.','/c65001',"/fo$Obj\setup.res",'windows\setup.rc')
Invoke-WortspurCompiler cl.exe @('/nologo','/utf-8','/std:c++20','/O2','/permissive-','/MT','/EHsc','/guard:cf','/we4456','/we4457','/we4458','/we4459','/DUNICODE','/D_UNICODE','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN','/Iwindows','windows\setup.cpp',"$Obj\setup.res","/Fo$Obj\setup.obj","/Fe$setup",'user32.lib','ole32.lib','shell32.lib','advapi32.lib','uuid.lib','/link','/MANIFEST:NO','/SUBSYSTEM:WINDOWS','/DYNAMICBASE','/NXCOMPAT','/guard:cf','/Brepro')
$test=Start-Process -FilePath $setup -ArgumentList '--verify-only' -WindowStyle Hidden -Wait -PassThru
if($test.ExitCode -ne 0){throw "Embedded component test failed: $($test.ExitCode)"}
# The Windows process loader normalizes ProgramFiles at startup. Exercise both negative
# cases inside the QA process below. The x86 environment can also be tested from here.
$negative=Start-Process -FilePath $setup -ArgumentList '--verify-only' -WindowStyle Hidden -Wait -PassThru -Environment @{'ProgramFiles(x86)'='Z:\invalid-fixture'}
if($negative.ExitCode -ne 1){throw "The path guard failed to reject a mismatched x86 folder"}
Write-Output 'PASS packaged destinations and embedded binary readback'
Invoke-WortspurCompiler cl.exe @('/nologo','/utf-8','/std:c++20','/O2','/permissive-','/MT','/EHsc','/we4459','/DUNICODE','/D_UNICODE','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN','/Iwindows','tests\setup_win.cpp',"$Obj\setup.res","/Fo$Obj\folder_test.obj","/Fe$Obj\folder_test.exe",'user32.lib','ole32.lib','shell32.lib','advapi32.lib','uuid.lib','/link','/MANIFEST:NO','/SUBSYSTEM:CONSOLE')
Invoke-WortspurCompiler "$Obj\folder_test.exe" @("$Obj\files-$([guid]::NewGuid().ToString('N'))",[Environment]::GetFolderPath('ProgramFiles'),[Environment]::GetFolderPath('ProgramFilesX86'))
