// Read back every native resource key, without relying on the build-time mapper.
// The same data is exercised in a real signed TIP and desktop executable separately.
const assert=require('node:assert/strict')
const fs=require('node:fs')
require('../build/native.js')
const W=Wortspur,ask=wortspurCommand
const raw=fs.readFileSync('data/reference.tsv','utf8').trim().split(/\r?\n/).map(line=>line.split('\t'))
const packed=fs.readFileSync('build/reference.bin')
const keys=packed.readUInt32LE(0), start=4+4*keys
const map=new Map()
let previous=Buffer.alloc(0)
for(let i=0;i<keys;i++){
 const k=start+packed.readUInt32LE(4+i*4)
 const end=packed.indexOf(0,k)
 assert.ok(end>k)
 const key=packed.subarray(k,end)
 assert.ok(key.compare(previous)>0);previous=key
 const rows=[]
 for(let j=0;j<packed[end+1];j++){
   const pos=start+packed.readUInt32LE(end+2+4*j)
   rows.push(JSON.parse(packed.toString('utf8',pos,packed.indexOf(0,pos))))
 }
 map.set(key.toString(),rows)
}
let implicit=0
const auto=raw.map(([word])=>JSON.stringify(ask('inspect',word,'').items))
globalThis.wortspurReference=k=>{implicit++;return map.get(k)}
for(const [i,[word]] of raw.entries())assert.equal(JSON.stringify(ask('inspect',word,'').items),auto[i],word)
console.log('Automatic candidate lookup changed for 0 of',raw.length,'reference words')
const existing=new Set(W.entries.map(e=>e.word))
let retrieved=0,shadows=[],plural=0
const prompts=new Map()
for(const [word,gender,pl,zh,py] of raw){
  assert.ok(!existing.has(word))
  assert.deepEqual(map.get('='+word),[[word,gender,pl,zh,py]])
  const id='r:'+word,e=W.resolve(id)
  assert.equal(e.zh[0],zh)
  assert.equal(e.word,word)
  assert.equal(e.gender,gender)
  assert.equal(e.plural,pl)
  assert.ok(map.get(zh).some(x=>x[0]===word))
  if(pl)plural++
  const response=ask('selection',word).items
  if(!response.some(x=>x.id===id&&x.text===word&&x.source==='查词'&&x.meaning===zh))shadows.push(word)
  else retrieved++
  const prompt=W.studyMeaning(e)
  for(let hits=0;hits<(pl?5:3);hits++){
    const [context,task,answer]=W.promptFor(e,{hits})
    assert.ok(!answer.includes('undefined'))
    const key=[prompt,context,task].join('|')
    if(prompts.has(key))assert.equal(prompts.get(key),answer,key)
    prompts.set(key,answer)
  }
}
console.log({keys,plural,readable:retrieved,prompts:prompts.size,shadowed:shadows.length,examples:shadows.slice(0,25)})
assert.equal(shadows.length,0,'All German reference headwords must be available as exact lookups')
for(const [q,word] of [['mit yingpan','der Festplatte'],['für 平底锅','die Pfanne'],['im xuehua','Schneeflocke']]){
 const pick=ask('inspect',q,'','full').items[0]
 assert.equal(pick?.text,word,q)
 assert.ok(pick.why.includes('参考词库'))
}
for(const q of ['user@yingpan','https://Festplatte','private_Seehund','123Festplatte'])assert.ok(!ask('inspect',q,'','full').items.length)
assert.equal(ask('list').items.length,0)
const id='r:Festplatte'
assert.ok(ask('help',id,'der Festplatte').dirty)
const saved=JSON.stringify(ask('save'))
assert.equal(ask('load',saved).count,1)
assert.ok(ask('typed','Festplatte').dirty)
const r=ask('review',id)
assert.ok(r.prompt.includes('硬盘'))
assert.ok(ask('answer','die Festplatte','check').ok)
assert.ok(!ask('help','r:NoSuchInventedWord').dirty)
console.log('PASS explicit pinyin and Chinese, protected suffixes, replay, spelling and recall')
const autoTerms=new Set(),secondary=new Set()
for(const [word,g,pl,zh,py] of raw){
 for(const q of [zh,py]){
   const x=ask('inspect','Ich brauche '+q).items.find(x=>x.id==='r:'+word)
   if(x){assert.ok(x.delayed&&!x.space);(q===py?autoTerms:secondary).add(word)}
 }
}
console.log('Supplemental nouns reachable by exact clues after Ich brauche:',autoTerms.size,'pinyin,',secondary.size,'Chinese')
assert.ok(autoTerms.size>5000&&secondary.size>5500)
for (const [cue,head] of W.englishHeads)assert.ok(W.reference('='+head).length,head)
for (const q of ['mit yingpan','Ich kaufe heute yashua','mit toothbrush']){
 const x=ask('inspect',q).items[0]
 assert.ok(x?.id.startsWith('r:')&&x.delayed&&!x.space,q)
}
for(const q of ['mit waren','mit linse','mit damen','test@yingpan','abc_yingpan'])assert.ok(!ask('inspect',q).items.some(i=>i.id.startsWith('r:')))
const packedMobile=fs.readFileSync('data/reference.json','utf8')
assert.equal(JSON.parse(wortspurHost('nouns',packedMobile)).count,raw.length)
for(const [key,rows] of map)assert.deepEqual(wortspurReference(key),rows,key)
console.log('PASS exact result parity for all',map.size,'keys between Windows resources and mobile indexes')
