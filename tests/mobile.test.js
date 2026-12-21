const test=require('node:test')
const assert=require('node:assert/strict')
require('../build/wortspur.js')
const cmd=wortspurCommand
function phone(initial='',options={}){
  cmd('load','{"format":1,"book":{}}')
  let left=initial, right='', marked='', emitted=[]
  let state
  function send(...args){
    const out=JSON.parse(wortspurMobile(...args))
    for(const [op,arg] of out.ops) {
      emitted.push([op,arg])
      if(op==='marked'){
        assert.ok(left.endsWith(marked),'composition anchor')
        left=left.slice(0,left.length-marked.length)+arg
        marked=arg
      }
      if(op==='finish')marked=''
      if(op==='insert'){assert.equal(marked,'');left+=arg}
      if(op==='backspace')left=Array.from(left).slice(0,-1).join('')
    }
    assert.equal(out.marked,marked)
    state=out
    return out
  }
  send('start',JSON.stringify(options))
  const key=k=>send('press',k,left.slice(-96),right.slice(0,2))
  return {key,send,type(s){for(const ch of s) key(ch===' '?'space':'ch:'+ch)},
    get text(){return left}, get state(){return state}, get log(){return emitted},
    get book(){return cmd('list').items},move(l,r=''){left=l;right=r;marked=''}}
}
test('direct composing, explicit selection and delimiter, no pinyin after choice',()=>{
  const p=phone('Ich fahre mit ')
  p.type('huoche')
  assert.equal(p.state.keys[0][1],'dem Zug')
  p.key('pick:0')
  assert.equal(p.text,'Ich fahre mit dem Zug')
  assert.equal(p.book[0].help,1)
  p.key('back')
  assert.equal(p.text,'Ich fahre mit huoche')
  assert.equal(p.book.length,0)
  p.key('pick:0');p.type('nach Berlin.')
  assert.equal(p.text,'Ich fahre mit dem Zug nach Berlin.')
})
test('original text survives an explicit lookup, cancellation, return and undo',()=>{
  const p=phone()
  p.type('xyz');p.key('lookup');p.type('abc')
  assert.equal(p.text,'xyz')
  p.key('exit');assert.equal(p.text,'xyz')
  p.type(' qqq');p.key('lookup')
  for(let i=0;i<3;i++)p.key('back')
  p.type('train');p.key('enter')
  assert.equal(p.text,'xyz der Zug')
  p.key('undo')
  assert.equal(p.text,'xyz qqq')
  assert.equal(p.book.length,0)
})
test('private lookup never composes host characters and stale submit is consumed',()=>{
  const p=phone('Ich bestelle ')
  p.key('lookup');p.type('coffee')
  assert.equal(p.text,'Ich bestelle ')
  assert.equal(p.state.keys[0][1],'einen Kaffee')
  p.move('another place')
  const reply=p.key('enter')
  assert.deepEqual(reply.ops,[])
  assert.equal(p.text,'another place')
  assert.equal(p.book.length,0)
})
test('private phrases preserve their own prefix and corrections prompt a different form',()=>{
  for(const [phrase,expected] of [['mit huoche','mit dem Zug'],['Ich helfe dich','Ich helfe dir'],
      ['Ich fahre mit der Zug nach Berlin.','Ich fahre mit dem Zug nach Berlin.']]){
    const p=phone()
    p.key('lookup');p.type(phrase)
    assert.equal(p.text,'')
    p.key('pick:0')
    assert.equal(p.text,expected)
    if(expected.includes('Zug'))assert.match(p.key('quiz').hint,/词典形式/)
  }
})
test('same visible word elsewhere, right edit and long context',()=>{
  const p=phone('Im Original ')
  p.type('coffee')
  p.move('Ich trinke coffee')
  p.key('pick:0')
  assert.equal(p.text,'Ich trinke coffee')
  assert.equal(p.book.length,0)
  const q=phone('x'.repeat(200)+' mit ')
  q.type('huoche')
  assert.equal(q.state.keys[0][1],'dem Zug')
  q.move(q.text,'.')
  assert.deepEqual(q.key('space').ops,[['finish',''],['insert',' ']])
  assert.ok(q.text.endsWith('mit huoche '))
})
test('private fields and opt-out do not create learning history',()=>{
  const p=phone('',{secure:true})
  p.type('huoche pass123')
  assert.equal(p.text,'huoche pass123')
  assert.ok(p.log.every(([op])=>op==='insert'))
  assert.ok(p.state.keys.every(([k])=>k.startsWith('ch:')))
  const q=phone('Ich fahre mit ',{learn:false})
  q.type('huoche');q.key('pick:0')
  assert.equal(q.book.length,0)
})
test('typed spelling does not track URLs, unfamiliar terms or substitutions',()=>{
  const p=phone('Ich bestelle ')
  p.type('coffee');p.key('pick:0');p.type(' www.Kaffee ')
  assert.equal(p.book[0].typed,0)
  p.type('Kaffee ')
  assert.equal(p.book[0].typed,1)
  assert.equal(p.book[0].late,0)
  assert.equal(p.book.length,1)
})
test('practice varies the chosen inflection and never submits the answer',()=>{
  const p=phone('Ich fahre mit ')
  p.type('huoche');p.key('pick:0')
  assert.match(p.key('quiz').hint,/词典形式/)
  const n=p.log.length
  p.type('der Zug');p.key('enter')
  assert.equal(p.log.length,n)
  assert.equal(p.text,'Ich fahre mit dem Zug')
  assert.equal(p.book[0].hits,1)
  assert.equal(p.book[0].late,0)
  assert.equal(p.key('enter').mode,'type')
  p.key('quiz');p.key('peek')
  assert.equal(p.book[0].miss,1)
  assert.equal(p.log.length,n)
})
test('umlauts, symbol layer, shift, forms and no host write on menu/book',()=>{
  const p=phone('Du ',{globe:true})
  p.type('drive')
  assert.equal(p.state.keys[0][1],'fährst')
  p.key('forms:0');p.key('next');p.key('next')
  assert.ok(p.state.keys.some(k=>k[1]==='gefahren'))
  p.key('forms:7');p.key('pick:0')
  p.key('exit');p.key('menu');p.key('book')
  p.type('abc');p.key('enter');p.key('back')
  assert.equal(p.text,'Du fährst')
  p.key('remove:0');p.key('remove:0')
  assert.equal(p.book.length,0)
  p.key('exit');p.key('shift')
  assert.ok(p.state.rows.flat().some(k=>k[3]==='ch:Ü'))
  p.key('symbols')
  assert.equal(p.state.rows[0][0][1],'1')
  assert.ok(p.state.rows[3].some(k=>k[0]==='switch'))
})
test('QWERTZ layout and blind mode settings stay local',()=>{
  const p=phone('Ich fahre mit ')
  p.key('menu');p.key('layout');p.key('blind');p.key('exit')
  assert.equal(p.state.rows[0][5][1],'z')
  p.type('huoche')
  assert.ok(p.state.keys.some(k=>k[0]==='reveal'))
  assert.doesNotMatch(JSON.stringify(p.state),/dem Zug/)
  p.key('reveal');p.key('pick:0')
  assert.equal(p.text,'Ich fahre mit dem Zug')
})
test('a pick followed by review or done keeps a separator only at the original caret',()=>{
  for(const [review,rest,expected] of [[true,'nach Berlin.',' nach Berlin.'],[false,'nach',' nach'],
      [true,'!','!'],[false,' ',' ']]){
    const p=phone('Ich fahre mit ')
    p.type('huoche');p.key('pick:0')
    if(review){p.key('quiz');p.type('der Zug');p.key('enter')}
    p.key('exit');p.type(rest)
    assert.equal(p.text,'Ich fahre mit dem Zug'+expected)
  }
  const p=phone('Ich fahre mit ')
  p.type('huoche');p.key('pick:0');p.key('exit')
  p.move('alt');p.type('e')
  assert.equal(p.text,'alte')
})
test('no quiz for an unrelated word after disabling collection, no account-token spelling credit',()=>{
  const p=phone('Ich trinke ')
  p.type('coffee');p.key('pick:0')
  p.type(' Kaffee@example.org Kaffee123 Kaffee_abc Kaffee/test Kaffee.com ')
  assert.equal(p.book[0].typed,0)
  p.key('menu');p.key('learn');p.key('exit')
  p.type('huoche');p.key('pick:0')
  assert.ok(!p.state.keys.some(x=>x[0]==='quiz'))
  assert.equal(p.key('quiz').mode,'type')
  assert.equal(p.book.length,1)
})
test('an explicit mobile selection stays read-only until a fresh correction is picked',()=>{
  const p=phone('Ich fahre mit ')
  const action=(key,text='der Zug')=>p.send('press',key,'Ich fahre mit ','.',text)
  assert.equal(action('lookup','gefahren').mode,'selection')
  assert.match(p.state.hint,/fahren/)
  assert.deepEqual(p.log,[])
  action('exit','gefahren')
  assert.equal(action('lookup').keys[0][1],'dem Zug')
  assert.deepEqual(action('pick:0','das Buch').ops,[])
  assert.equal(p.book.length,0)
  action('lookup')
  assert.deepEqual(action('pick:0').ops,[['marked','dem Zug']])
  assert.equal(p.book[0].help,1)
  const u=p.send('press','undo','Ich fahre mit dem Zug','.','')
  assert.deepEqual(u.ops,[['marked','der Zug']])
  assert.equal(p.book.length,0)
  const q=phone('',{secure:true})
  assert.equal(q.send('press','lookup','','','Kaffee').mode,'type')
})
test('German grammatical transfer, spelling aliases and field boundaries',()=>{
  for(const [s,w] of [['mit dem tongshi','Kollegen'],['Ich helfe xuesheng','dem Schüler'],
    ['Ich fahre mit dem Student','Studenten'],['mit den visa','Visa'],['Ich bin nach Wien fly','geflogen'],
    ['Ich habe das Buch buy','gekauft'],['mit einem nice','netten'],['Du sleep','schläfst'],
    ['Ich trinke gerne shuǐ','Wasser'],['Ich brauche nvpengyou','eine Freundin']]){
      const all=cmd('inspect',s,'').items.map(x=>x.text)
      assert.ok(all.includes(w),s+' => '+all.join(','))
  }
  assert.deepEqual(cmd('inspect','test.name@domain.huoche','').items,[])
  assert.deepEqual(cmd('inspect','Ich lese huoche','haus').items,[])
})
test('typo repair is opt-in and close matches skip fluent typing',()=>{
  for(const [query,answer] of [['hucohe','dem Zug'],['Banhof','dem Bahnhof'],['cofee','dem Kaffee']]){
    const p=phone('Ich fahre mit ')
    p.type(query)
    assert.ok(!p.state.keys.some(k=>k[0].startsWith('pick:')))
    p.key('lookup')
    assert.ok(p.state.keys.some(k=>k[1]===answer))
    assert.match(p.state.hint,/近似/)
    p.key('exit')
    assert.ok(p.text.endsWith(query))
  }
})
test('compact redraws carry a full row set on new layout and preserve the original input',()=>{
  const p=phone('',{compact:true})
  assert.equal(p.state.rows.length,4)
  p.type('huoche')
  assert.equal(p.state.rows,undefined)
  assert.equal(p.key('symbols').rows[0][0][1],'1')
  assert.equal(p.key('symbols').rows[0][0][1],'q')
})
test('change of case, article and form are taught independently',()=>{
  const e=Wortspur.dictionary.get('n:Zug:火车')
  assert.match(Wortspur.assess('den Zug','dem Zug'),/den → dem/)
  assert.match(Wortspur.assess('Zug','der Zug'),/der/)
  assert.equal(Wortspur.promptFor(e,{hits:4})[2],'den Zügen')
  assert.equal(Wortspur.promptFor(Wortspur.entries.find(e=>e.word==='lesen'),{hits:5})[2],'gelesen')
})
test('all entries have at least one reachable Chinese, pinyin and English cue and a quiet German spelling',()=>{
  const W=Wortspur
  for(const e of W.entries){
    for (const language of ['py','zh','en']){
      const reachable=e[language].some(q=>cmd('suggest',q,'','explicit').items.some(x=>x.id===e.id))
      assert.ok(reachable,language+' '+e.id)
    }
    const spelling=e.pos==='n'?W.nominative(e):e.word
    assert.equal(cmd('inspect','Bitte '+spelling,'').items.length,0,e.id)
    for(let hits=0;hits<6;hits++)assert.ok(W.promptFor(e,{hits}).every(Boolean),e.id)
  }
  for (const word of ['warm','modern','normal','intelligent','mild']) {
    assert.equal(cmd('inspect','Das ist '+word,'.').items.length,0)
    assert.ok(cmd('suggest',word,'','explicit').items.length)
  }
})
test('natural space confirmation, immediate undo and correct punctuation',()=>{
 const p=phone('Ich fahre mit ')
 p.type('huoche')
 assert.equal(p.state.rows[3].find(x=>x[0]==='space')[1],'空格选')
 p.key('space');assert.equal(p.text,'Ich fahre mit dem Zug ')
 p.key('back');assert.equal(p.text,'Ich fahre mit huoche');assert.equal(p.book.length,0)
 p.type(' nach Berlin.');assert.equal(p.text,'Ich fahre mit dem Zug nach Berlin.')
 for(const [s,w] of [['mit ','train'],['mit ','tongshi'],['Zur ','zeit'],['mit ','fujian']]){
   const q=phone(s)
   q.type(w+' ');assert.equal(q.text,s+w+' ')
 }
 const hidden=phone('mit ',{blind:true})
 hidden.type('huoche ');assert.equal(hidden.text,'mit huoche ')
})
test('a touch selection previews without storage, can be saved without editing, and cancels on movement',()=>{
 const p=phone()
 for(const term of ['gefahren','sauberes','meinem']){
   const view=p.send('select','','','',term)
   assert.equal(view.mode,'selection');assert.deepEqual(view.ops,[])
   assert.ok(view.keys.some(k=>k[0]==='remember'))
 }
 assert.equal(p.book.length,0)
 assert.deepEqual(p.send('press','remember','','','meinem').ops,[])
 assert.equal(p.book.length,1)
 assert.equal(p.send('select','','','','Ich helfe dich.').keys[0][1],'Ich helfe dir.')
 assert.deepEqual(p.send('press','pick:0','','','Ich helfe ihr.').ops,[])
 assert.equal(p.book.length,1)
 p.send('select','','','','gefahren')
 assert.deepEqual(p.send('press','ch:b','','','gefahren').ops,[['insert','b']])
 const q=phone('',{secure:true})
 assert.equal(q.send('select','','','','gefahren').mode,'type')
})
test('portable reference loads as data and works in both query paths',()=>{
 const source=require('node:fs').readFileSync('data/reference.json','utf8')
 assert.equal(JSON.parse(wortspurHost('nouns',source)).count,6085)
 const p=phone()
 assert.match(p.send('select','','','','Festplatte').hint,/硬盘/)
 p.send('press','remember','','','Festplatte')
 assert.equal(p.book[0].id,'r:Festplatte')
 const q=phone('mit ')
 q.key('lookup');q.type('yingpan')
 assert.equal(q.state.keys[0][1],'der Festplatte')
 q.key('pick:0');assert.equal(q.text,'mit der Festplatte')
})
test('the symbol layer and comma provide Chinese punctuation without a mode switch to another app',()=>{
  const p=phone()
  p.key('symbols');p.key('shift')
  const bindings=p.state.rows.flat()
  for(const code of ['ch:【','ch:】','ch:、']){
    assert.ok(bindings.some(x=>x[3]===code))
    p.key(code)
  }
  assert.equal(p.text,'【】、')
  assert.equal(p.book.length,0)
})
