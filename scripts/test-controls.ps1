param([ValidateSet("x64","x86")] [string]$Arch='x64',[switch]$Installed)
. "$PSScriptRoot\msvc.ps1" -Arch $Arch
Invoke-WortspurCompiler node.exe @('tests/fluent.cjs','--cpp')
$link=@('/MANIFEST:EMBED',"/MANIFESTUAC:level='asInvoker' uiAccess='false'")
$run=@()
if($Installed){
    $Obj=Join-Path $Root "build\installed-$Arch"
    [void][IO.Directory]::CreateDirectory($Obj)
    if(Test-Path -LiteralPath "$Obj\Wortspur.dll"){throw 'Refusing a local DLL in installed test mode'}
    $pf=if($Arch -eq 'x64'){'ProgramFiles'}else{'ProgramFilesX86'}
    $server=Join-Path ([Environment]::GetFolderPath($pf)) "$WortspurInstallName\Wortspur.dll"
    if((Get-FileHash -LiteralPath $server).Hash -ne (Get-FileHash -LiteralPath "$Bin\Wortspur.dll").Hash -or
       (Get-AuthenticodeSignature -LiteralPath $server).Status -ne 'Valid'){throw 'Installed DLL does not match this build'}
    $run=@($server,'--installed-dll')
}else{
    Copy-Item -LiteralPath "$Bin\Wortspur.dll" -Destination "$Obj\Wortspur.dll"
    if((Get-FileHash -LiteralPath "$Bin\Wortspur.dll").Hash -ne (Get-FileHash -LiteralPath "$Obj\Wortspur.dll").Hash){throw 'Fixture bytes differ'}
    $link+='/MANIFESTINPUT:tests\activation.manifest'
    $run+="$Obj\Wortspur.dll"
}
Invoke-WortspurCompiler cl.exe (@('/nologo','/utf-8','/EHsc','/std:c++20','/permissive-','/MT','/DUNICODE','/D_UNICODE','/DWIN32_LEAN_AND_MEAN','/DNOMINMAX','/Iwindows','tests\win_controls.cpp',"/Fo$Obj\controls.obj","/Fe$Obj\controls.exe",'user32.lib','gdi32.lib','ole32.lib','oleaut32.lib','uuid.lib','/link')+$link)
Invoke-WortspurCompiler "$Obj\controls.exe" $run
