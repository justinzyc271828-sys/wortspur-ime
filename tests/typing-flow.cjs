// Cross-host regressions observed in the Windows preview and nearby transfer cases.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
require(path.resolve(process.argv.find(s=>s.endsWith('.js'))||'build/native.js'))
wortspurHost('nouns',fs.readFileSync('data/reference.json','utf8'))
const ask=wortspurCommand, failed=[],counts={}
function test(group,label,got,want){
  counts[group]=(counts[group]||0)+1
  if(got!==want)failed.push({group,label,got,want})
}
const apply=(s,t)=>!t?s:s.slice(0,s.length-t.query.length-t.back)+t.text
const repair=[
 ['Ich möchte ein Kaffee.','Ich möchte einen Kaffee.'],
 ['Wir möchten bitte ein Tisch.','Wir möchten bitte einen Tisch.'],
 ['Möchtest du ein Tee?','Möchtest du einen Tee?'],
 ['Ich hätte gern ein Termin.','Ich hätte gern einen Termin.'],
 ['Er hätte gerne eine Kaffee.','Er hätte gerne einen Kaffee.'],
 ['Ich möchte ein schwarzen Kaffee.','Ich möchte einen schwarzen Kaffee.'],
 ['Sie möchte ein großer Tee.','Sie möchte einen großen Tee.'],
 ['Ich hätte gern einen kalten Milch.','Ich hätte gern eine kalte Milch.'],
 ['Ich kaufe ein neuen Laptop.','Ich kaufe einen neuen Laptop.'],
 ['Ich nehme den U-Bahn.','Ich nehme die U-Bahn.'],
 ['Ich nehme den Bahn.','Ich nehme die Bahn.'],
 ['Ich möchte ein Kaffee bestellen.','Ich möchte einen Kaffee bestellen.'],
 ['Kann ich ein Kaffee bekommen?','Kann ich einen Kaffee bekommen?'],
 ['Wir wollen ein Termin vereinbaren.','Wir wollen einen Termin vereinbaren.'],
 ['Wir möchten eine Tisch reservieren.','Wir möchten einen Tisch reservieren.'],
 ['Ich stehe auf um sieben Uhr.','Ich stehe um sieben Uhr auf.'],
 ['Ich stehe auf um 7 Uhr.','Ich stehe um 7 Uhr auf.'],
 ['Wir stehen auf um 08:30 Uhr.','Wir stehen um 08:30 Uhr auf.'],
 ['Ich möchte ein Kaffee mit Milch.','Ich möchte einen Kaffee mit Milch.'],
 ['Ich möchte ein Brötchen und ein Kaffee.','Ich möchte ein Brötchen und einen Kaffee.'],
 ['Ich möchte einen Kaffee ohne Zucker und ein Tee.','Ich möchte einen Kaffee ohne Zucker und einen Tee.'],
 ['Möchtest du einen Tee und ein Kaffee mit Milch?','Möchtest du einen Tee und einen Kaffee mit Milch?'],
 ['Ich hätte gern ein kaltes Wasser und ein heißen Kaffee.','Ich hätte gern ein kaltes Wasser und einen heißen Kaffee.'],
 ['Ich möchte einen Kaffee mit Hafermilch und ein Tee.','Ich möchte einen Kaffee mit Hafermilch und einen Tee.'],
 ['Ich hätte gern eine kleine Brezel oder ein Kaffee.','Ich hätte gern eine kleine Brezel oder einen Kaffee.'],
 ['Ich möchte ein Tisch für zwei Personen reservieren.','Ich möchte einen Tisch für zwei Personen reservieren.'],
 ['Ich möchte ein Freund von dir treffen.','Ich möchte einen Freund von dir treffen.'],
 ['Ich hätte gern eine Brezel und ein Schwarztee.','Ich hätte gern eine Brezel und einen Schwarztee.'],
 ['Ich hätte gern ein kalt Wasser.','Ich hätte gern ein kaltes Wasser.'],
 ['Ich möchte ein heiß Tee.','Ich möchte einen heißen Tee.'],
 ['Ich hätte gerne ein grünen Tee zum Mitnehmen.','Ich hätte gerne einen grünen Tee zum Mitnehmen.'],
 ['Wir steigen aus an der nächsten Haltestelle.','Wir steigen an der nächsten Haltestelle aus.'],
 ['Ich rufe an meine Mutter.','Ich rufe meine Mutter an.'],
 ['Morgen stehe ich auf um acht Uhr.','Morgen stehe ich um acht Uhr auf.']
]
for(const [s,want] of repair){
 const select=ask('selection',s).items.find(x=>x.source==='语法')
 test('selection',s,select?.text||s,want)
 for(const op of ['draft','inspect']){
   const t=ask(op,s,'').items[0]
   test(op,s,apply(s,t),want)
   if(t?.space)throw Error('Space applied to a grammar edit')
 }
}
const keep=[
 'Ich möchte ein Arzt werden.','Ich möchte ein guter Lehrer sein.','Ich möchte meinem Bruder helfen.',
 'Ich möchte ein guter Freund für dich sein.','Ich möchte ein guter Freund von dir bleiben.',
 'Ich möchte ein guter Vater für meine Kinder sein.','Ich möchte ein Lehrer an dieser Schule werden.',
 'Ich möchte ein Student in Berlin sein.','Ich möchte kein schlechter Kollege für dich sein.',
 'Ich möchte ein Kollege von dir sein.','Ich möchte ein Teil des Teams werden.',
 'Sie möchte ein Arzt im Krankenhaus werden.','Ich möchte ein Freund von Maria sein.',
 'Ich möchte einen Kaffee mit Milch und ein Freund kommt später.',
 'Ich möchte ein Brötchen und ein Freund mit Hund kommt mit.',
 'Ich hätte gern ein kaltes Wasser und einen heißen Kaffee.',
 'Ich möchte ein kaltes Wasser und ein guter Freund möchte Tee.',
 'Wir möchten den Kindern helfen.','Ich hätte gern ein kleines Zimmer.','Ich möchte eine kalte Milch.',
 'Möchten Sie einen Tee?','Ich hätte gern einen Kaffee.','Ich hätte gern ein Glas Wasser.',
 'Ich möchte gern mit einem Freund Kaffee trinken.','Wir möchten um ein Uhr essen.',
 'Ich möchte keinen Kaffee.','Ich möchte die Züge sehen.','Ich möchte mit der U-Bahn fahren.',
 'Ich nehme den Kindern nichts weg.','Ich habe der Frau ein Buch gegeben.','Ich sehe den Mann.',
 'Wir wollen ein gutes Team bleiben.','Ich würde gern ein guter Arzt werden.',
 'Er hat eine große Familie.','Kann ich ein Buch haben?','Darf ich einen Kaffee bestellen?',
 'Ich stehe auf dem Bahnsteig.','Er geht auf die Straße.','Ich rufe an, wenn ich zu Hause bin.',
 'Ich stehe um 7 Uhr auf.','Wir stehen um 08:30 Uhr auf.','Ich stehe auf um 99:78 Uhr.',
 'Ich möchte eine Brezel und einen Tee.','Er nimmt einen Kaffee und ein Brötchen.',
 'Ich kaufe ein Brot und ein Freund bezahlt.','Ich hätte gerne ein Glas Wasser und ein Brötchen.',
 'Ich möchte ein Glas Milch zum Frühstück.','Ich möchte ein guter Lehrer sein.',
 'Ich stehe auf dich.','Ich komme an einem Montag.','Ich stehe um sieben Uhr auf.',
 'Wir steigen an der nächsten Haltestelle aus.','Ich rufe meine Mutter an.',
 'Heute rufe ich meine Freundin an.','Ich will ein Bild malen.','Wir kommen am Freitag an.',
 'Ich rufe an und frage nach.','Weil ich früh aufstehe, bin ich müde.','Kann ich Ihnen helfen?',
 'Das ist ein schöner Tag.','Ich fahre mit dem Zug.','Ich möchte eine Frage stellen.',
 'Ich möchte einen neuen Termin vereinbaren.','Ich möchte den Bus nehmen.','Ich habe den Kindern geholfen.',
 'Er will ein guter Freund sein.','Er will ein Freund werden.','Ich habe ein schnelles Auto.',
 'Er hat einen alten Computer.','Sie hatte oft ein Problem.','Ich werde ein guter Vater.',
 'Ich möchte einem guten Freund etwas schenken.','Sie hilft den alten Menschen.'
]
for(const s of keep){
 const f=ask('selection',s).items.find(x=>x.source==='语法')
 test('keepSelection',s,f?.text||s,s)
 const p=ask('inspect',s,'').items[0]
 test('keepPause',s,apply(s,p),s)
 test('keepDraft',s,apply(s,ask('draft',s,'').items[0]),s)
}
for(const [s,want] of [
 ['Ich möchte eine kafei','Ich möchte einen Kaffee'],['Ich hätte gern ein kafei','Ich hätte gern einen Kaffee'],
 ['Ich möchte einen groß kafei','Ich möchte einen großen Kaffee'],
 ['Heute kauft ihr gleich coffee','Heute kauft ihr gleich einen Kaffee'],
 ['Morgen bestellt ihr gleich book','Morgen bestellt ihr gleich ein Buch'],
 ['Ich nehme den ditie','Ich nehme die U-Bahn'],['Ich nehme den subway','Ich nehme die U-Bahn'],
 ['Möchtest du ein tea','Möchtest du einen Tee'],['Ich möchte ein 红茶','Ich möchte einen Schwarztee'],
 ['Ich möchte ein Termin','Ich möchte einen Termin'],['Ich brauche eine Laptop','Ich brauche einen Laptop'],
 ['Ich hätte gern ein Kaffee','Ich hätte gern einen Kaffee'],['Ich möchte eine schwarzen kafei','Ich möchte einen schwarzen Kaffee']
]){
 for(const op of ['inspect','draft']){
  const row=ask(op,s,'').items[0]
  test('articleAndClue',s,apply(s,row),want)
  test('noImplicitChange',s,!!row?.space,false)
 }
}
for(const [s,w] of [['du bi','bist'],['ich bi','bin'],['wir si','sind'],['wir ha','haben'],['ihr se','seid'],['er ha','hat'],['ich ha','habe'],['du ko','kommst'],['du bin','bist'],['mit huo','dem Zug'],['mi','Mit'],['ic','Ich'],['wi','Wir']]){
 const t=ask('draft',s).items[0]
 test('pausedChat',s,t?.text||s,w)
 test('prefixNoSpace',s,!!t?.space,false)
}
for(const s of ['Ich komme mit zhanghao','Ich spreche mit zhengming','Ich rede mit zhangdan','Wir kommen mit wangye','mit Zhanghao','mit zhang hao','Ich telefoniere mit wangluo']){
 const t=ask('inspect',s,'').items[0]
 test('guardName',s,!!t?.space,false)
 const draft=ask('draft',s)
 test('guardDraft',s,apply(s,draft.items[0]),s)
}
for(const s of ['mit huoche','Ich fahre mit zixingche','mit ditie','Ich nehme den huoche','Ich nehme den pingguo','Wir fahren mit dem zixingche','Du kaiche','Ich möchte einen Termin yuyue']){
 test('validConfirmation',s,!!ask('inspect',s,'').items[0]?.space,true)
}
for(const text of ['Kommst du bi','Sie und ich bi','mit ihr se','bis wir si'])for(const op of ['inspect','draft'])
 test('noDuplicateVerb',text,/^(bist|bin|seid|sind)$/.test(ask(op,text,'').items[0]?.text),false)
for(const [s,w] of [['du bi','bist'],['ich bi','bin'],['wir si','sind']]){
 const top=ask('inspect',s,'').items[0]
 test('deferredVerb',s,!!top?.delayed&&!top.space&&top.text===w,true)
}
for(const text of ['Kaffee','ein Kaffee','Kaffee.']){
 const row=ask('selection',text,'Ich möchte ein ','').items
 test('boundedEdit',text,row.every(x=>!x.back&&x.query===text),true)
}
for(const value of ['Ich stehe auf um 98765 Uhr.','Ich stehe auf um 08:61 Uhr.','https://example.org/7 Uhr','ID: 007 ein Tee.','+49 0000.']){
 test('ignoreNumbers',value,ask('selection',value).items.length,0)
 test('ignoreNumbers',value,ask('inspect',value,'').items.length,0)
}
console.log(JSON.stringify({counts,failed:failed.length,total:Object.values(counts).reduce((a,b)=>a+b,0)}))
if(failed.length)console.log(JSON.stringify(failed,null,1))
if(!process.argv.includes('--report'))assert.equal(failed.length,0)
