// Proof by replay for the auto-prefix shortcut. No persisted records or input logs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const ctx=vm.createContext({})
vm.runInContext(fs.readFileSync('build/native.js','utf8'),ctx)
ctx.wortspurHost('nouns',fs.readFileSync('data/reference.json','utf8'))
const full=ctx.Wortspur.lookup
const old=(s,end,n)=>full(s,end,n,false)
const W=ctx.Wortspur
const words=new Set()
for(const e of W.entries){
 for(const w of [e.word,e.plural,...e.forms,...e.py,...e.en].filter(Boolean)){
  for(let i=1;i<=Math.min(w.length,3);i++)words.add(w.slice(0,i))
 }
}
const comparison=(line,right)=>{
 W.lookup=old;const expected=ctx.wortspurJSON('inspect',line,right,'auto')
 W.lookup=full;const next=ctx.wortspurJSON('inspect',line,right,'auto')
 assert.equal(next,expected,line+'|'+right)
}
let n=0
for(const q of words)for(const p of ['','Ich ','mit ','Ich habe heute eine ','Wo ist der ','ich bin ']){
 comparison(p+q,'');n++
}
for(const f of ['de_gsd-ud-dev','de_gsd-ud-test','de_pud-ud-test']){
 const lines=fs.readFileSync('build/dictionaries/'+f+'.conllu','utf8').split('\n')
 for(const s of lines.filter(l=>l.startsWith('# text = ')).map(l=>l.slice(9))){
  for(const m of s.matchAll(/\p{Script=Latin}+/gu))for(let i=1;i<=Math.min(3,m[0].length);i++){
   comparison(s.slice(Math.max(0,m.index+i-96),m.index+i),'');n++
  }
 }
}
console.log('PASS byte-identical automatic results for',n,'dictionary and public-corpus prefix contexts')
