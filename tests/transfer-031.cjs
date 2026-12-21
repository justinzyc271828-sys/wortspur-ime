const {readFileSync}=require('node:fs'),path=require('node:path')
require(path.resolve(process.argv.find(x=>x.endsWith('.js'))||'build/native.js'))
const [rows,keys,ordinals]=JSON.parse(readFileSync('data/reference.json','utf8'))
const inverse=new Map(keys.map((k,i)=>[k,[ordinals[i]].flat().map(j=>rows[j].split('\t'))]))
globalThis.wortspurReference=k=>inverse.get(k)||[]
const data=require('./transfer-031.json')
const misses=[]
for (const [q,expected] of data.insert) {
 const top=wortspurCommand('inspect',q).items[0]
 if (!expected.includes(top?.text)||top.back)misses.push([q,top?.text,top?.back])
}
for (const [q,want] of data.repair.concat(data.quiet.map(s=>[s,s]))){
 const items=wortspurCommand('selection',q).items
 const actual=items.find(x=>x.source==='语法')?.text||q
 if(actual!==want)misses.push([q,actual])
}
console.log('Transfer',34-misses.length,'/ 34',JSON.stringify(misses))
if(misses.length&&process.argv.includes('--strict'))process.exitCode=1
