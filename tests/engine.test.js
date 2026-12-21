const test = require('node:test')
const assert = require('node:assert/strict')
for(const name of ['lexicon','grammar','lookup','memory']) require('../app/'+name+'.js')
const W=globalThis.Wortspur
const items=input=>W.lookup(input,input.length)?.items||[]
const texts=input=>items(input).map(x=>x.text)
function top(input,i=0) {
  const {start,items}=W.lookup(input,input.length)
  return input.slice(0,start-items[i].back)+items[i].text
}
test('every entry has a stable sense, searchable cues, forms, and prompts',()=>{
  assert.equal(W.entries.length,W.dictionary.size)
  for(const e of W.entries) {
    for(const q of [...e.py,...e.en,...e.zh,e.word]) {
      assert.ok(W.find(q).some(x=>x.e===e && x.exact),q)
    }
    for(const x of W.options(e,'',true)) {
      assert.ok(x.text && x.label && !/undefined|NaN/.test(x.text+x.why),e.id)
    }
    for(let hits=0;hits<5;hits++) {
      const prompt=W.promptFor(e,{hits})
      assert.ok(prompt.every(Boolean),e.id)
      assert.equal(W.assess(prompt[2],prompt[2]),'')
    }
  }
})
test('mixed-language and ASCII spelling, local replacement only',()=>{
  for(const cue of ['huoche','huo che','火车','train','Zug']) {
    assert.equal(top('Ich fahre mit '+cue),'Ich fahre mit dem Zug')
  }
  assert.equal(top('Wir fahren nach Muenchen'),'Wir fahren nach München')
  assert.ok(texts('Strasse').includes('Straße'))
  assert.ok(texts('Du fahren').includes('fährst'))
  assert.equal(top('Du read'),'Du liest')
  assert.equal(top('Ich bestelle coffee'),'Ich bestelle einen Kaffee')
  assert.equal(top('wo ai ni'),'Ich liebe dich')
  assert.equal(top('guten morgen'),'Guten Morgen')
  assert.equal(top('我喜欢苹果'),'我喜欢der Apfel')
  assert.equal(W.lookup('train',3),undefined)
  assert.deepEqual(texts('zzzz'),[])
})
test('cases, article handling and plural endings',()=>{
  assert.deepEqual(texts('Ich fahre mit train'),['dem Zug','einem Zug','den Zügen','Zug'])
  assert.equal(top('Wir fahren mit dem train'),'Wir fahren mit dem Zug')
  assert.equal(top('Ich lese ein shu'),'Ich lese ein Buch')
  assert.equal(top('Ich sehe den shu'),'Ich sehe den Baum')
  for(const [word,out] of [['Kind','Kindern'],['Frau','Frauen'],['Auto','Autos'],['Buch','Büchern']]) {
    assert.ok(texts('mit '+word).includes('den '+out))
  }
  assert.ok(texts('Ich kaufe kafei').includes('Kaffee'))
  assert.ok(texts('Ich kaufe kafei').includes('den Kaffee'))
  assert.equal(top('Ich warte auf huoche'),'Ich warte auf den Zug')
  assert.equal(top('Ich laufe in che zhan'),'Ich laufe im Bahnhof')
  assert.equal(top('Ich laufe in che zhan',1),'Ich laufe in den Bahnhof')
  assert.equal(top('Ich gehe zu bahnhof'),'Ich gehe zum Bahnhof')
  assert.equal(top('Wir gehen in gongyuan'),'Wir gehen im Park')
})
test('ambiguity, verbs, adjective comparison and distinct senses',()=>{
  assert.deepEqual(texts('Sie drive'),['fährt','fahren'])
  assert.equal(top('Ich will drive'),'Ich will fahren')
  assert.equal(top('Du drive'),'Du fährst')
  assert.equal(top('ihr drive'),'ihr fahrt')
  assert.equal(top('Wir be'),'Wir sind')
  assert.ok(texts('Das ist good').includes('am besten'))
  assert.equal(W.directMatch('Bank'),undefined)
  assert.equal(W.directMatch('zug'),undefined)
  assert.equal(W.directMatch('Zug'),'n:Zug:火车')
  assert.equal(W.directMatch('Zügen'),'n:Zug:火车')
  assert.notEqual(W.find('银行')[0].e.id,W.find('长椅')[0].e.id)
  assert.equal(top('Ich he'),'Ich trinke')
})
test('only assisted insertions add words, delays and first attempts are separate',()=>{
  const t=1e12,d=W.day
  assert.equal(W.change(undefined,'typed',t),undefined)
  const initial=W.change(undefined,'help',t)
  assert.equal(initial.help,1)
  assert.equal(initial.due,t+600000)
  const typed=W.change(initial,'typed',t+1000)
  assert.equal(typed.hits,0)
  assert.equal(typed.typed,1)
  assert.equal(W.change(typed,'hit',t+d).late,0)
  const fast=W.change(typed,'hit',t+2000)
  assert.equal(fast.late,0)
  assert.equal(fast.hits,1)
  let late=W.change(fast,'hit',fast.due)
  for(const [i,n] of [3,7,14,14].entries()) {
    assert.equal(late.due-late.updated,n*d)
    assert.equal(late.late,i+1)
    late=W.change(late,'hit',late.due)
  }
  const miss=W.change(late,'miss',late.due)
  assert.equal(miss.step,0)
  assert.equal(miss.due-miss.updated,600000)
  assert.equal(W.change(miss,'help',miss.due).step,0)
})
test('strict answers, Unicode normalization, and private record whitelist',()=>{
  assert.equal(W.assess('  den   Zu\u0308gen ','den Zügen'),'')
  for(const word of ['den zug','die Züge','den Zuegen','Zügen','']) assert.ok(W.assess(word,'den Zügen'))
  assert.equal(W.clean('bad',{help:1}),undefined)
  assert.equal(W.clean('__proto__',{}),undefined)
  assert.equal(W.clean('n:Zug:火车',{help:1,sentence:'secret'}).sentence,undefined)
})
test('bounded search on long text',()=>{
  const times=[],s='a'.repeat(50000)+' Ich fahre mit huoche'
  for(let i=0;i<1000;i++) {
    const start=performance.now()
    assert.equal(W.lookup(s,s.length).items[0].text,'dem Zug')
    times.push(performance.now()-start)
  }
  console.log('lookup p95 ms', times.sort((a,b)=>a-b)[949].toFixed(3))
})
test('governed pronouns, polite address, inversion and dative plurals',()=>{
  for (const [input,first] of [
    ['Ich fahre mit 你','dir'],['Ich sehe 他','ihn'],['Ich helfe 他','ihm'],
    ['mit 您','Ihnen'],['für 我','mich'],['mit 他们','ihnen'],
    ['mit den Zuege','Zügen'],['mit meinen 孩子','Kindern'],['mit unseren 狗','Hunden'],
    ['wenn Sie 开车','fahren'],['Kannst du 开车','fahren'],['Wo kann ich 买','kaufen'],
    ['Morgen werde ich 乘车','fahren'],['Ich habe 狗','einen Hund'],['Ich helfe 男人','dem Mann']
  ]) assert.equal(texts(input)[0],first,input)
})
