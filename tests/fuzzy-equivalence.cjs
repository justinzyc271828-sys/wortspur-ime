// Verify narrowing the typo search against the original exhaustive bucket order.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const script=fs.readFileSync('build/native.js','utf8')
const begin=script.indexOf('  const viable=new Set()'),end=script.indexOf('    // If the first letter differs',begin)
assert.ok(begin>0&&end>begin)
function load(code){
 const context=vm.createContext({});vm.runInContext(code,context)
 const w=context.Wortspur
 return {w,query:q=>w.nearby(q).map(x=>[x.e.id,x.alias,x.source].join(':')).join('|')}
}
const fast=load(script),wide=load(script.slice(0,begin)+'  for(const id in groups){\n'+script.slice(end))
const aliases=new Set()
for(const e of fast.w.entries){
 for(const s of [e.word,...e.forms,...e.en,...e.py,e.plural].filter(Boolean)){
   const a=fast.w.fold(s)
   if(/^[a-z]{4,28}$/.test(a))aliases.add(a)
 }
}
const changes=new Set()
let sample=0
for(const a of aliases){
 const i=sample++%(a.length-1),ch=a[i]==='u'?'x':'u'
 for(const q of [a.slice(0,i)+ch+a.slice(i),a.slice(0,i)+a.slice(i+1),
    a.slice(0,i)+ch+a.slice(i+1),a.slice(0,i)+a[i+1]+a[i]+a.slice(i+2),
    ...(a.length===4?[a[0]+a[2]+a[1]+a[3]]:[])]){
    if(q.length>=4&&q.length<=28&&q!==a)changes.add(q)
 }
}
for(const q of changes)assert.equal(fast.query(q),wide.query(q),q)
console.log('PASS exact same ranked correction, insertion, deletion and swap results for',changes.size,'clues from',aliases.size,'aliases')
