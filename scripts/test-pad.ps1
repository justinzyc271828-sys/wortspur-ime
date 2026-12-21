. "$PSScriptRoot\msvc.ps1" -Arch x64
[void][IO.Directory]::CreateDirectory("$Root\checks")
Invoke-WortspurCompiler cl.exe @('/nologo','/O2','/MT','/utf-8','/Zc:preprocessor','/DUNICODE','/D_UNICODE','/DWIN32_LEAN_AND_MEAN','/DNOMINMAX','/D_WIN32_WINNT=0x0A00','/Ivendor\quickjs','/Ibuild','/Inative','/Iwindows','/std:c++20','/EHsc','/permissive-','/W3',"/Fo$Obj\",'tests\pad_visual.cpp',"$Obj\pad.res","/Fe$Obj\pad_visual.exe",$Quick,"$Obj\core.obj",'bcrypt.lib','advapi32.lib','user32.lib','gdi32.lib','ole32.lib','oleaut32.lib','uuid.lib','shell32.lib','shlwapi.lib','comctl32.lib','imm32.lib','/link','/MANIFEST:NO','/SUBSYSTEM:CONSOLE')
Invoke-WortspurCompiler "$Obj\pad_visual.exe" @()
Add-Type -AssemblyName System.Drawing
foreach($name in @('pad','saved-win','book-win','quiz-win','feedback-win','small-win','filter-win','empty-win','dictionary-win','panel64','panel32','grammar64','lookup64','chattrial64','entry64','pronoun64','pronoun32','compose64','continuation64','reference64')){
    $base=Join-Path $Root "checks\$name"
    if(Test-Path -LiteralPath "$base.bmp"){
        $image=[Drawing.Bitmap]::new("$base.bmp")
        try{$image.Save("$base.png",[Drawing.Imaging.ImageFormat]::Png)}finally{$image.Dispose()}
    }
}
