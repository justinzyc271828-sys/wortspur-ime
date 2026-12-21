const test=require('node:test')
const assert=require('node:assert/strict')
require('../build/native.js')
const W=Wortspur, ask=wortspurCommand
const fresh=()=>ask('load','{"format":1,"book":{}}')
test('word form expansion never doubles an article or edits past a selection',()=>{
  for (const [line,answer,whole] of [['Ich fahre mit der Zug','dem Zug','Ich fahre mit dem Zug'],
      ['Ich bestelle ein coffee','einen Kaffee','Ich bestelle einen Kaffee'],
      ['Ich fahre mit dem Zug','einem Zug','Ich fahre mit einem Zug']]){
    const top=ask('inspect',line,'','full').items[0]
    const id=top.id
    const full=ask('inspect',line,'','full',id).items
    const chosen=full.find(r=>r.text===answer)
    assert.ok(chosen,line+' '+JSON.stringify(full.map(x=>[x.text,x.back])))
    assert.equal(line.slice(0,-chosen.back-chosen.query.length)+chosen.text,whole)
  }
  const bounded=ask('selection','Zug','mit dem ',' nach Berlin','n:Zug:火车')
  assert.ok(bounded.items.length && bounded.items.every(x=>!x.back&&!x.text.includes(' ')))
  assert.deepEqual(ask('selection','Du kommt mit der Zug.').items.map(x=>x.text),['Du kommst mit der Zug.','Du kommt mit dem Zug.'])
})
test('no two identical prompts require different target answers',()=>{
 const all=new Map()
 for(const e of W.entries)for(let hits=0;hits<({n:e.plural?5:3,v:6,p:3,a:3,x:1})[e.pos];hits++){
   const [context,task,target]=W.promptFor(e,{hits})
   const key=JSON.stringify([W.studyMeaning(e),context,task])
   if(all.has(key))assert.equal(all.get(key),target,key)
   all.set(key,target)
 }
 console.log(all.size,'distinct graded prompts')
})
test('a valid synonym does not receive an undeserved failure or target credit',()=>{
 for(const [lemma,other] of [['Idee','dem Gedanken'],['Gedanke','der Idee'],['billig','günstig'],['günstig','billig']]){
   fresh()
   const id=W.entries.find(x=>x.word===lemma).id
   ask('help',id)
   const before=JSON.stringify(ask('save'))
   assert.ok(ask('review',id).prompt.includes('·'))
   const r=ask('answer',other)
   assert.ok(r.alternative && !r.ok && !r.dirty)
   assert.ok(!r.answer)
   assert.equal(JSON.stringify(ask('save')),before)
 }
})
test('another window can remove the next card without ending a round early',()=>{
 fresh()
 const ids=['Zug','Kaffee','Geld'].map(w=>W.entries.find(x=>x.word===w).id)
 for(const id of ids)ask('help',id)
 const card=ask('review')
 assert.equal(card.remaining,2)
 const data=JSON.parse(JSON.stringify(ask('save')))
 delete data.book[ids[1]]
 ask('load',JSON.stringify(data))
 const next=ask('review')
 assert.ok(!next.empty && next.prompt.includes('钱'))
 assert.ok(ask('review',ids[1]).stale)
 assert.ok(ask('answer','das Geld').stale)
})
test('separable verbs change with subject and word order',()=>{
 assert.ok(ask('inspect','Wir 打电话','').items.some(x=>x.text==='rufen an'))
 for(const [line,expected] of [['Du 起床','stehst auf'],['Wir 给人打电话','rufen an'],['Ich muss 换车','umsteigen'],
    ['Wir sind in Köln 下车','ausgestiegen'],['Wenn du 回来','zurückkommst'],['Wir gehen 购物','einkaufen']]){
   const rows=ask('inspect',line,'').items
   assert.equal(rows[0]?.text,expected,line)
 }
 for(const text of ['Das sind meine Eltern.','Er ist ein guter Freund.','Ich habe mir einen Kaffee gekauft.',
    'Ich kaufe meiner Mutter ein Buch.','Ich fahre mit meinen Kindern.','Sie ist in der Schweiz.',
    'Das finde ich auch so.','Ich habe dich angerufen.']){
    assert.ok(ask('selection',text).items.every(x=>x.text===text),text)
 }
})
test('agreement, adjective endings and irregular participles transfer to other phrases',()=>{
 for(const [before,after] of [
  ['Meine Mutter arbeiten heute.','Meine Mutter arbeitet heute.'],['Mein Sohn gehen zur Schule.','Mein Sohn geht zur Schule.'],
  ['Wir haben das Buch gelest.','Wir haben das Buch gelesen.'],['Ich bin nach Berlin gefahrt.','Ich bin nach Berlin gefahren.'],
  ['Ihr dürft jetzt hier wartet.','Ihr dürft jetzt hier warten.'],['Unser Kinder schlafen lange.','Unsere Kinder schlafen lange.'],
  ['Ich sehe das kleinen Haus.','Ich sehe das kleine Haus.'],['Die grüne Schuhe sind teuer.','Die grünen Schuhe sind teuer.']
 ])assert.equal(ask('selection',before).items[0]?.text,after,before)
 for(const s of ['Die roten Autos sind teuer.','Meine Eltern leben hier.','Am Abend helfe ich meinen Kindern.',
    'Ich brauche einen grünen Stift.','Das ist eine gute Idee.','Ich bin mit dem alten Auto gefahren.',
    'Das Buch lesen wir morgen.','Mein Sohn und ich gehen zur Schule.','Ich sehe meinen Bruder.',
    'Die Mutter kennen wir schon.','Wir sehen uns um Mitternacht.','Das ist meine neue Wohnung.',
    'Unser Haus haben wir verkauft.','Ich habe eine schöne Wohnung.','Ich fahre mit einem alten Auto.'])
    assert.ok(ask('selection',s).items.every(x=>x.text===s),s)
 for(const [s,first] of [['Ich gehe in kino','ins Kino'],['Wir gehen in museum','ins Museum'],
     ['Ich bin in museum','im Museum'],['Sie spielt in park','im Park']])
    assert.equal(ask('inspect',s,'').items[0]?.text,first,s)
 assert.equal(ask('inspect','Ich kaufe ein 新的',' Buch.').items[0]?.text,'neues')
 assert.equal(ask('inspect','Ich kaufe ein 新的',' Auto.').items[0]?.text,'neues')
 for(const q of ['整体搬过来','一直到深夜','替我留个地址'])assert.equal(ask('inspect','Hallo '+q,'').items.length,0,q)
})
test('ordinary reading stays quiet while deliberate cues stay available',()=>{
  for(const s of ['Ich bin der Meinung','Wir sind der Ansicht','gegen den','wie der','Das fand','Da kann man','Ich bin der Mutter dankbar',
    'Sie habe bereits geantwortet','Er sagte, er habe morgen frei','In den Händen','Er hielt es in den Armen',
    'Das hatte ich gehofft','Dort war ich geblieben','Ich hätte es gesagt']){
    assert.ok(!ask('inspect',s,'').items.length,s)
    assert.ok(ask('selection',s).items.every(x=>x.text===s),s)
  }
  for(const s of ['Ich find','Wir gehen gege','Das ist ein Hote','Sie hat sich Regi']){
    const row=ask('inspect',s,'').items[0]
    assert.ok(!row||row.delayed,s)
  }
  for(const q of ['Ich fahre mit huoche','Du read','Ich bestelle coffee','mit dem tongshi']){
    const row=ask('inspect',q,'').items[0]
    assert.ok(row&&!row.delayed,q)
  }
})
test('Windows review is finite, due-first, and ends on the chosen word',()=>{
  fresh()
  const entries=W.entries.slice(0,8)
  for(const e of entries)ask('help',e.id)
  assert.equal(ask('review','','start').remaining,4)
  const selected=ask('review',entries[0].id,'start')
  assert.equal(selected.remaining,0)
  assert.equal(ask('answer','dem Zug').retry,'1 天后再试')
  assert.ok(ask('review','','more').complete)
  const saved=JSON.parse(JSON.stringify(ask('save')))
  for(const i of [2,5])saved.book[entries[i].id].due=1
  ask('load',JSON.stringify(saved))
  const start=ask('review','','start')
  assert.ok(start.due&&start.remaining===1)
  assert.ok(ask('review','','more').due)
  assert.ok(ask('review','','more').complete)
})
test('an explicit reading recovers a declined adjective, determiner or separable verb without editing it',()=>{
  for(const [raw,head] of [['schöne','schön'],['sauberes','sauber'],['roten','rot'],['dunklen','dunkel'],['besseren','gut'],
    ['meinem','mein'],['eurem','euer'],['deinen','dein'],['keinen','kein'],['aufsteht','aufstehen'],['anrufst','anrufen']]){
    const rows=ask('selection',raw).items
    assert.ok(rows.some(x=>x.text===raw&&x.head===head&&x.source==='查词'),raw)
  }
})
test('only a complete single pinyin sense at a German anchor can confirm with a separator',()=>{
 for(const s of ['mit huoche','Ich sehe den pingguo','Du kaiche','Wir fahren mit dem zixingche']){
   const r=ask('inspect',s,'').items[0]
   assert.ok(r?.space&&r.source==='拼音',s)
 }
 for(const s of ['huoche','in chezhan','mit HUOCHE','mit train','mit der Zug','mit hua','mit dem tongshi','mit fujian','Ich queren',
     'Mit freundlichen Grüßen','Ich koche','mit huoch','mit hucohe','mit huo che','mit dir','mit huoche.com',
     'mit dem Zug','Du read','Sie fahren','mit einem Kaffee','im September','Ich bin','Für eine Freundin']){
   assert.ok(!ask('inspect',s,'').items.some(r=>r.space),s)
 }
})
test('Chinese punctuation bounds the context but does not become part of a replacement',()=>{
 for(const [left,term,right,want] of [['【mit ','huoche','】、','dem Zug'],['【','mit dich','】、','mit dir'],
   ['他说，「','Ich helfe dich heute.','」','Ich helfe dir heute.'],['','【mit dich】、','','【mit dir】、'],
   ['例句、','【Ich fahre mit der Zug.】','','【Ich fahre mit dem Zug.】'],['','（gefahren）','','（gefahren）']]){
   const x=ask('selection',term,left,right).items[0]
   assert.equal(x?.text,want,term);assert.equal(x.back,0);assert.equal(x.query,term)
 }
 assert.equal(ask('inspect','【mit huoche','】、').items[0].text,'dem Zug')
 for(const literal of ['【】、','【mit dich）','【】','、'])assert.deepEqual(ask('selection',literal).items,[])
})
