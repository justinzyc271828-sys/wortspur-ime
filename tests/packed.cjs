// Run the same dictionary via the readable sources and QuickJS's build-time packed representation.
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const run=f=>{const ctx=vm.createContext({}); vm.runInContext(readFileSync('build/'+f+'.js','utf8'),ctx);return ctx}
const plain=run('wortspur'),packed=run('native')
assert.equal(JSON.stringify(plain.Wortspur.entries),JSON.stringify(packed.Wortspur.entries))
const all=new Set()
for(const e of plain.Wortspur.entries){
  for(const q of [...e.en,...e.zh,...e.py,e.word,...e.forms,e.plural].filter(Boolean))all.add(q)
}
for(const q of all){
  const matches=W=>JSON.stringify(W.find(q).map(x=>[x.e.id,x.source,x.alias,x.exact]))
  assert.equal(matches(plain.Wortspur),matches(packed.Wortspur),q)
  assert.equal(plain.Wortspur.directMatch(q),packed.Wortspur.directMatch(q),q)
}
for(const ctx of [plain,packed]){
  const cmd=ctx.wortspurCommand
  for(const [s,correct] of [['mit dich','dir'],['für mir','mich'],['Ich helfe dich','dir'],
    ['mit der Zug','dem Zug'],['mit einen Freund','einem Freund'],['Ich muss gehe','gehen']]){
    const result=cmd('inspect',s,'','full').items
    assert.equal(result.length,1,s)
    assert.equal(result[0].text,correct)
    assert.equal(result[0].source,'语法')
    assert.ok(cmd('inspect',s,'','full',result[0].id).items.length>1)
  }
  assert.equal(cmd('selection','Bank').items.length,2,'distinct senses stay available')
  for(const [q,word] of [['du','du'],['wo','wo'],['gefahren','gefahren'],['bist','bist']]){
    const a=cmd('inspect',q,'','full').items[0]
    assert.equal(a.text,word)
    assert.equal(a.source,'查词')
  }
  assert.ok(cmd('inspect','wo','','full').items.some(x=>x.lemma==='ich'))
  for(const [s,value] of [['mit ich','mir'],['für du','dich'],['Ich helfe er','ihm'],['Ich liebe dir','dich']]){
    assert.equal(cmd('inspect',s,'').items[0]?.text,value,s)
    assert.equal(cmd('inspect',s,'','full').items[0]?.text,value,s)
  }
  for(const correct of ['Ich kaufe dir einen Kaffee','Wir helfen ihnen','Er hat mir geschrieben','Sie kennen uns','Ich reise mit ihr']){
    assert.equal(cmd('inspect',correct,'').items.length,0,correct)
  }
  assert.equal(cmd('selection','gefahren','','','v:fahren:乘车').items[0].text,'fahren')
  for(const term of ['hucohe','huoch','xuoche','uoche','w huoche','Banhof','cofee','strasse','zug','unknown','constructor','__proto__']){
    const a=plain.wortspurJSON('inspect',term,'','full')
    const b=packed.wortspurJSON('inspect',term,'','full')
    assert.equal(a,b,term)
  }
  assert.ok(ctx.Wortspur.nearby('xuoche').some(x=>x.alias==='huoche'))
  assert.ok(ctx.Wortspur.nearby('uoche').some(x=>x.alias==='huoche'))
  const press=(...a)=>JSON.parse(ctx.wortspurMobile(...a))
  press('start','{}')
  press('press','lookup','','')
  let state
  for(const c of 'mit dich')state=press('press',c===' '?'space':'ch:'+c,'','')
  assert.equal(state.keys.filter(x=>x[0].startsWith('pick:')).length,1)
  assert.equal(state.keys[0][1],'mit dir')
  assert.deepEqual(JSON.stringify(press('press','pick:0','','').ops),'[["marked","mit dir"]]')
  assert.equal(cmd('list').items[0].help,1)
}
console.log('PASS same lookup order and direct credit across',all.size,'unique cues and forms. Six single corrections, alternate forms, ambiguity, private composer and typo paths.')
