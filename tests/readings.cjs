// Read the actual packed file. Confirm a headword alone never overrides a
// conflicting beginner sense, article or part of speech.
const assert=require('node:assert/strict'),fs=require('node:fs')
require('../build/native.js')
const data=fs.readFileSync('build/reader.wsg')
assert.equal(data.toString('ascii',0,4),'WSG2')
const n=data.readUInt32LE(4),heap=8+n*8
function get(pos){
  const off=heap+data.readUInt32LE(pos)
  assert.ok(off<data.length)
  const end=data.indexOf(0,off)
  assert.ok(end>=off)
  return data.toString('utf8',off,end)
}
function find(k){
  let lo=0,hi=n
  const target=Buffer.from(k)
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2),off=8+8*mid
    const key=get(off),cmp=target.compare(Buffer.from(key))
    if(!cmp)return get(off+4).split('\n').map(t=>t.split('\t'))
    if(cmp<0)hi=mid;else lo=mid+1
  }
  return []
}
let count=0,reference=0
const gender={f:'die',m:'der',n:'das'}
for(const e of Wortspur.entries){
  if(e.chunk)assert.deepEqual(find(e.id)[0],[e.chunk.verb,'搭配',e.zh[0],e.word,e.chunk.example,e.chunk.zh,'ws'])
  if(e.word.includes(' '))continue
  const cards=find(e.id)
  const [head,label,hint,definition,example,translation,author]=cards[0]||find(e.word)[0]||[]
  assert.equal(head,e.word,e.id)
  assert.ok(definition&&example,e.id)
  if(e.pos==='n')assert.equal(label.split(' ')[0],gender[e.gender],e.id)
  if(e.pos==='v')assert.match(label,/动词|反身用法|情态用法/,e.id)
  if(e.pos==='a')assert.match(label,e.word==='gern'?/副词/:/形容词/,e.id)
  if(e.pos==='p')assert.match(label,/代词/,e.id)
  if(author==='ws')assert.ok(hint&&translation,e.id)
  if(cards.length){
    const meaning=hint.split('，')[0].replace(/单数|第/g,'')
    assert.equal(meaning,e.zh[0],e.id)
  }
  count++
}
for(const row of fs.readFileSync('data/reference.tsv','utf8').trim().split(/\r?\n/)){
  const [word,sex]=row.split('\t')
  const item=find(word)[0]
  if(!item||item[0]!==word)continue
  assert.equal(item[1].split(' ')[0],gender[sex],word)
  reference++
}
assert.equal(find('n:Bank:长椅')[0][2],'长椅')
assert.equal(find('n:Bank:银行')[0][2],'银行')
for(const [word,a,b] of [['Gehalt','das','der'],['Kunde','der','die'],['Reis','der','das']]){
  assert.deepEqual(find(word).map(row=>row[1]),[a,b])
}
assert.ok(!find('zzzzWortspurNoEntry').length&&count>=1431&&reference>5000)
console.log('PASS packed definitions and examples for',count,'core single-word senses and gender check for',reference,'additional literal noun headings')
