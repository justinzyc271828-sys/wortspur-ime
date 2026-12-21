// Source is embedded at build time. No downloaded JS is executed by a keyboard.
const fs=require('node:fs'), path=require('node:path')
const root=path.resolve(__dirname,'..')
const files=['app/lexicon.js','app/grammar.js','app/lookup.js','app/memory.js','core/keyboard.js','core/mobile.js']
const parts=files.map(f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r\n','\n'))
const source=parts.join('\n;\n')
if(source.includes('\0')) throw Error('Unexpected NUL')
new Function(source)
// QuickJS is initialized in the typing application. Avoid rebuilding every
// lookup bucket during the first keystroke. The source dictionary stays canonical.
for(const f of files.slice(0,3))require(path.join(root,f))
const {entries,buildIndex}=globalThis.Wortspur, tables=buildIndex()
for(const key of Object.keys(tables.groups)) tables.groups[key]=JSON.stringify(tables.groups[key])
const header='globalThis.Wortspur=JSON.parse('+JSON.stringify(JSON.stringify({entries,tables}))+')'
const native=[header,...parts.slice(1)].join('\n;\n')
const bytes=Buffer.from(native+'\0')
const output=Array.from({length:Math.ceil(bytes.length/24)},(_,i)=>bytes.subarray(i*24,i*24+24).join(',')).join(',\n')
const dest=path.join(root,'build')
fs.mkdirSync(dest,{recursive:true})
const file=path.join(dest,'bundle.inc')
if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==output) fs.writeFileSync(file,output)
fs.writeFileSync(path.join(dest,'wortspur.js'),source)
fs.writeFileSync(path.join(dest,'native.js'),native)
console.log('Embedded',bytes.length-1,'UTF-8 bytes')
