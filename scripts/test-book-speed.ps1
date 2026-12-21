param([ValidateSet("x64","x86")] [string]$Arch='x64')
. "$PSScriptRoot\msvc.ps1" -Arch $Arch
$js=@"
const fs=require('node:fs')
require('./build/native.js')
fs.mkdirSync('build/test-books',{recursive:true})
const ids=Wortspur.entries.map(e=>e.id).concat(fs.readFileSync('data/reference.tsv','utf8').trim().split('\n').map(row=>'r:'+row.split('\t')[0]))
fs.writeFileSync('build/test-books/count.txt',String(ids.length))
for(const n of [1,500,1286,ids.length]){
 const book=Object.fromEntries(ids.slice(0,n).map(id=>[id,Wortspur.change(null,'help')]))
 if(Object.keys(book).length!==n||!book['n:Zug:火车'])throw Error('check fixture')
 fs.writeFileSync('build/test-books/'+n+'.json',JSON.stringify({format:1,book}))
}
"@
$js | node.exe -
if($LASTEXITCODE){throw 'Book fixtures'}
Invoke-WortspurCompiler cl.exe @('/nologo','/O2','/MT','/utf-8','/std:c++20','/EHsc','/permissive-','/Zc:preprocessor','/DUNICODE','/D_UNICODE','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN','/Ivendor\quickjs','/Inative','/Iwindows','tests\book_speed.cpp',"/Fo$Obj\book_speed.obj","/Fe$Obj\book_speed.exe",$Quick,"$Obj\core.obj","$Obj\tip.res",'user32.lib','ole32.lib','uuid.lib','shell32.lib','advapi32.lib','bcrypt.lib')
Invoke-WortspurCompiler "$Obj\book_speed.exe" @("$Root\build\test-books","$Obj\benchmark-$([guid]::NewGuid().ToString('N'))",(Get-Content -LiteralPath "$Root\build\test-books\count.txt"))
