// Select a completion, ask about it later and check the exact record that survives.
const assert=require('node:assert/strict'),fs=require('node:fs')
require('../build/native.js')
const W=Wortspur, ask=wortspurCommand
wortspurHost('nouns',fs.readFileSync('data/reference.json','utf8'))
const fresh=()=>ask('load','{"format":1,"book":{}}')
const complete=(s,r)=>r?s.slice(0,s.length-r.query.length-r.back)+r.text:s
let slots=0,fills=0,quizzes=0,pairs=0
for(const e of W.entries.filter(e=>e.chunk)){
 const {verb,example,cues,also}=e.chunk
 const noun=e.word.slice(0,-verb.length)
 assert.ok(example.endsWith(verb+'.')||example.endsWith(verb+'?'))
 for(const lead of ['Ich möchte ','Wir wollen ','Können Sie bitte ','Darf ich ','Heute muss ich ']){
  const line=lead+noun
  const options=ask('inspect',line,'').items
  const hint=options.find(x=>x.id===e.id)
  assert.ok(hint?.delayed&&!hint.space&&hint.source==='接写',line+verb)
  assert.equal(complete(line,hint),lead+e.word)
  assert.equal(hint.head,verb)
  assert.equal(ask('inspect',line,'heute').items.length,0)
  assert.equal(ask('inspect',line+' ','').items.length,0)
  assert.ok(!options.some(x=>x.space))
  slots++
  for(const cue of cues){
   const row=ask('inspect',line+cue,'').items[0]
   assert.equal(row?.id,e.id,line+cue)
   assert.equal(complete(line+cue,row),lead+e.word,line+cue)
   assert.equal(ask('draft',line+cue).items[0]?.text,verb,line+cue)
   fills++
  }
 }
 for(const s of ['Ich habe ','Wir haben ','Hast du ','Gestern hat er ']){
  const line=s+noun+cues[0]
  assert.equal(ask('inspect',line,'').items[0]?.text,W.verbsByName.get(verb).forms[4],line)
  pairs++
 }
 const reading=ask('selection',e.word).items.find(x=>x.id===e.id&&x.source==='查词')
 assert.equal(reading?.text,e.word,e.id)
 fresh()
 assert.ok(ask('help',e.id,verb).dirty)
 const saved=JSON.stringify(ask('save'))
 assert.ok(!saved.includes('möchte')&&!saved.includes('bitte')&&!saved.includes(example))
 assert.equal(ask('load',saved).count,1)
 assert.equal(ask('list').items[0].lemma,e.word)
 for(const answer of [noun.trim(),W.verbsByName.get(verb).forms[4],verb]){
  const card=ask('review',e.id,'start')
  assert.ok(card.prompt.includes('…')&&!card.prompt.includes(answer),JSON.stringify([e.id,card,answer]))
  const r=ask('answer',answer)
  assert.ok(r.ok&&r.dirty&&r.answer===answer)
  quizzes++
 }
 if(also.length){
  fresh()
  ask('help',e.id,e.word)
  ask('review',e.id)
  const before=JSON.stringify(ask('save'))
  const result=ask('answer',also[0])
  assert.ok(result.alternative&&!result.ok&&!result.dirty)
  assert.equal(JSON.stringify(ask('save')),before)
 }
 fresh()
 ask('help',e.id,verb)
 assert.ok(ask('undo',e.id).dirty)
 assert.equal(ask('size').count,0)
}
for(const line of ['Ich habe einen Termin ','Sie ist beim Arzt ','Kann ich mit dem Kurs ','Ich will ohne eine Pause ',
                    'Ich wünsche Ihnen einen Termin ','Er möchte für die Rechnung ','Wir sehen uns vor dem Kurs ',
                    'Er will mit einem Vertrag ','Ich möchte einen Termin, aber ','Ich will es nach dem Kurs ',
                    'https://www.test/Termin ','ich@example.org ','C:\\temp\\Termin ','Ich bin im Kurs '])
 assert.equal(ask('inspect',line,'').items.length,0,line)
for(const line of ['Ich bin Lehrer','Sie ist Ärztin','Ich trinke Kaffee','Er isst Brot','Ich fahre Bus','Ich brauche Hilfe',
  'Ich lerne Deutsch','Wir spielen Fußball','Ich muss noch kurz weg','Der Zug fährt gleich ab','Ich komme aus Berlin',
  'Da bin ich wieder','Ich melde mich','Ich bin frisch verliebt','Morgen bin ich dran','Das hat gut geklappt',
  'Danke fürs Warten','Das ist mir egal','Ich bin zu Hause','Ich habe Durst','Ich habe keine Zeit','Ich liebe Musik',
  'Wir reisen gern','Wir treffen uns am Bahnhof','Ich suche Arbeit','Wir essen um acht','Ich habe genug','Ihr seid toll',
  'Sie lassen viel zu wünschen übrig','Das ist es wert','Wir gehen dorthin','Ich gehe da nicht hin',
  'Die Arbeit ist einfach klasse','Wir werden darüber berichten','Er sagt, das sei ideal',
  'Wir wohnen in Holzhäusern','Familien in Betonhäusern','Wir übernachten in Gästehäusern','Sie sind auf den Marschflächen',
  'Die Zeit steht still','Das tut weh','Er setzt seine Laufbahn fort','Sie wohnen in Mehrfamilienhäusern',
  'Alles klar','Wie geht es dir','Ich warte auf dem Bahnsteig','Ich nehme an einem Kurs teil','Ich esse gerade',
  'Ich hätte gern zwei Brötchen','Ich hätte gerne Wasser','Ich habe das Paket abgeholt','Ich komme etwas später']){
 for(const mark of ['','.','!']){
   const raw=line+mark
   const top=ask('draft',raw).items[0]
   assert.equal(complete(raw,top),raw,raw)
 }
}
for(const [from,to] of [['Ich möchte einen Termin yuyue','vereinbaren'],['mit huoche','dem Zug'],['Du drive','fährst']]){
 const x=ask('inspect',from,'').items[0]
 assert.equal(x.text,to)
 if(from.endsWith('yuyue'))assert.ok(x.space)
}
for(const line of ['Die Idee ist echt cool','Wir sind total happy','Das ist ganz easy','Please take the train','I would like coffee']){
 const rows=ask('draft',line).items
 assert.equal(complete(line,rows[0]),line)
 assert.ok(rows.some(r=>r.text!==r.query),line)
}
console.log('PASS',JSON.stringify({slots,fills,quizzes,pairs}),'literal chat tails, alternative answers, typed cue, scope and undo')
