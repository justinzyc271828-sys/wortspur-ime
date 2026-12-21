param([ValidateSet('x64','x86')] [string]$Arch='x64',[switch]$EngineOnly,[switch]$Fast)
. "$PSScriptRoot\msvc.ps1" -Arch $Arch
if($variant -cne '0.4.1'){throw 'Use this source only for its own release identity.'}
if(Test-Path -LiteralPath "$Out\Wortspur.cer"){throw 'Sealed release. Set a new WORTSPUR_WINDOWS_VARIANT.'}
Invoke-WortspurCompiler node.exe @('scripts/bundle.cjs')
Invoke-WortspurCompiler python.exe @('-X','utf8','-B','scripts/reference.py')
Invoke-WortspurCompiler python.exe @('-X','utf8','-B','scripts/readings.py')
foreach($dir in $Obj,$Bin,$Out){Copy-Item -LiteralPath 'build\reader.wsg' -Destination (Join-Path $dir 'reader.wsg')}
$base=@('/nologo','/O2','/MT','/utf-8','/guard:cf','/Zc:preprocessor','/DUNICODE','/D_UNICODE','/DWIN32_LEAN_AND_MEAN','/DNOMINMAX','/D_WIN32_WINNT=0x0A00','/Ivendor\quickjs','/Ibuild','/Inative','/Iwindows')
$cpp=$base+@('/std:c++20','/EHsc','/permissive-','/W3',"/Fo$Obj\")
$core=Join-Path $Obj 'core.obj'
Invoke-WortspurCompiler cl.exe ($base+@('/c','/std:c11',"/Fo$core",'native\core.c'))
$libs=@($Quick,$core,'bcrypt.lib','advapi32.lib','user32.lib','gdi32.lib','ole32.lib','oleaut32.lib','uuid.lib','shell32.lib','shlwapi.lib','comctl32.lib','imm32.lib')
$link=@('/link','/DYNAMICBASE','/NXCOMPAT','/guard:cf','/OPT:REF','/OPT:ICF','/Brepro')
Invoke-WortspurCompiler rc.exe @('/nologo','/Iassets','/Ibuild','/DWORTSPUR_DLL','/DWORTSPUR_REFERENCE',"/fo$Obj\tip.res",'windows\common.rc')
if(-not $Fast){
Invoke-WortspurCompiler cl.exe ($cpp+@('tests\core_win.cpp',"$Obj\tip.res","/Fe$Obj\core_test.exe")+$libs+$link)
Invoke-WortspurCompiler "$Obj\core_test.exe" @()
}
if($EngineOnly){return}
Invoke-WortspurCompiler cl.exe ($cpp+@('/LD','windows\service.cpp',"$Obj\tip.res","/Fe$Bin\Wortspur.dll")+$libs+$link+@('/DEF:windows\exports.def',"/IMPLIB:$Obj\Wortspur.lib"))
if($Arch -eq 'x64'){
  Invoke-WortspurCompiler rc.exe @('/nologo','/Iwindows','/Iassets','/Ibuild','/DWORTSPUR_REFERENCE','/c65001',"/fo$Obj\pad.res",'windows\pad.rc')
  Invoke-WortspurCompiler cl.exe ($cpp+@('windows\pad.cpp',"$Obj\pad.res","/Fe$Bin\Wortspur.exe")+$libs+$link+@('/MANIFEST:NO','/SUBSYSTEM:WINDOWS'))
  $check=Start-Process -FilePath "$Bin\Wortspur.exe" -ArgumentList '--self-test' -Wait -PassThru -WindowStyle Hidden
  if($check.ExitCode){throw "Pad flow test failed at $($check.ExitCode)"}
  Write-Output 'PASS hidden pad controls, selection, undo, wordbook and recall'
}
