// Cross product of subjects, case cues, word positions and sentence types.
// Expected inflections are fixed independently of the engine's analysis.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
require(path.resolve(process.argv.find(x=>x.endsWith('.js'))||'build/native.js'))
const [rows,keys,ordinals]=JSON.parse(fs.readFileSync('data/reference.json','utf8'))
const inverse=new Map(keys.map((k,i)=>[k,[ordinals[i]].flat().map(j=>rows[j].split('\t'))]))
globalThis.wortspurReference=k=>inverse.get(k)||[]
const ask=wortspurCommand
const fail=[], counts={}
function check(group,line,got,want){
 const tally=counts[group]??=[0,0]
 tally[1]++
 if(got===want)tally[0]++
 else fail.push({group,line,got,want})
}
function type(s,want){
 const x=ask('inspect',s).items[0]
 check('type',s,x?.text,want)
}
function right(s){
 const edits=ask('selection',s).items.filter(x=>x.source==='语法')
 check('leave',s,edits[0]?.text||s,s)
}
function change(s,want){
 const top=ask('selection',s).items[0]
 check('order',s,top?.text,want)
 right(want)
 if(top?.label==='语序建议')assert.equal(top.id,'')
}
for(const [actor,buy,help,modal,be] of [
 ['ich','kaufe','helfe','muss','bin'],['du','kaufst','hilfst','musst','bist'],
 ['er','kauft','hilft','muss','ist'],['wir','kaufen','helfen','müssen','sind'],
 ['ihr','kauft','helft','müsst','seid'],['sie','kaufen','helfen','müssen','sind']
]){
 for(const lead of ['Heute','Danach','Morgen früh','Am Freitag','Vor dem Kurs','Nach der Arbeit','In Leipzig','Im nächsten Monat','Nächste Woche','Deshalb']){
  for(const [v,rest] of [[buy,'ein Buch'],[help,'dem Kind'],[modal,'früh aufstehen'],[be,'in Berlin']])
    change(lead+' '+actor+' '+v+' '+rest+'.',lead+' '+v+' '+actor+' '+rest+'.')
  for(const extra of ['','noch ','gleich ','hier ','am Bahnhof ']){
    for(const [cue,want] of [['coffee','einen Kaffee'],['book','ein Buch'],['yashua','eine Zahnbürste'],['shouji','ein Handy']])
      type(lead+' '+buy+' '+actor+' '+extra+cue,want)
    type(lead+' '+help+' '+actor+' '+extra+'mann','dem Mann')
  }
 }
 for(const linker of ['weil','obwohl','wenn','dass','falls','ob']){
  for(const [v,rest] of [[buy,'ein Buch'],[help,'dem Kind'],[modal,'früh aufstehen'],[be,'in Berlin']]){
   const stem=linker+' '+actor+' '
   change(stem+v+' '+rest,stem+rest+' '+v)
  }
 }
}
for(const [s,t] of [
 ['mit drei eggs','Eiern'],['zwei tickets','Fahrkarten'],['Für drei eggs','Eier'],
 ['mit einem yuehui','Termin'],['Ich bestelle ein Glas water','Wasser'],['Eine Tasse coffee','Kaffee'],
 ['Wir kaufen heute shoujichongdianqi','ein Handyladegerät'],['Ich brauche eine neue yingpan','Festplatte'],
 ['An der Ecke suche ich eine jiayouzhan','Tankstelle'],['Ich warte immer noch auf huoche','den Zug'],
 ['Er fährt mit drei friends','Freunden'],['Ich möchte eine neue toothbrush','Zahnbürste'],
 ['Mit der baoxian','Versicherung'],['Ich brauche eine neue yashua','Zahnbürste'],
 ['Am Schalter kauft meine Schwester ticket','eine Fahrkarte'],['Ich fahre morgen nach muenchen','München']
])type(s,t)
for(const q of ['Es wird vermutet, dass er bleibt.','Es wird geprüft.','Ich will meine Eltern besuchen.',
 'Ich weiß, dass ich arbeiten muss.','Ich bleibe, weil ich gestern angekommen bin.',
 'Peter glaubt, dass er sich geirrt hat.','Wenn sie Zeit hat, kommt sie vorbei.',
 'Ich bin froh, dass du mir helfen kannst.','Ich frage mich, wie lange du noch bleiben willst.',
 'Ich bringe dir einen Tee.','Wir haben den Kindern ein Buch gekauft.','Heute Abend gehen wir ins Kino.',
 'Ich möchte morgen mit der Bahn fahren.','Sie sagt, dass wir morgen kommen sollen.',
 'Ich will dir helfen.','Morgen werde ich früh aufstehen.','Ich habe meine Schlüssel verloren.',
 'Heute hat sie dich gesehen.','Warum kommst du so spät?','Bitte sagen Sie mir, wie ich zum Bahnhof komme.',
 'Normalerweise sind es Künstler, die eine Menge Sachen machen wollen.',
 'Er hat gefragt, wann du wiederkommst.','Gestern habe ich einen Song gehört.',
 'Mit einem alten Freund gehe ich ins Museum.','Nach der Schule gehen wir einkaufen.',
 'Ich habe Hunger.','Ich freue mich, dass du hier bist.','Wir haben keine Zeit.',
 'Kannst du mir bitte morgen helfen?','Kannst du mir bitte das Buch geben?',
 'Es ist schön, dass ihr gekommen seid.','Ich finde, dass ihr das gut gemacht habt.',
 'Ich möchte ein paar neue Schuhe kaufen.','Was für ein Glück!','Sie sagte, sie werde uns anrufen.',
 'Sie ist besser als ich.','Wie war dein Tag?','Mach bitte die Tür zu!',
 'Das Zimmer ist größer, als ich dachte.','Wenn du Zeit hast, ruf mich bitte an.',
 'Die Lieferung ist gestern angekommen.','Er hat den Bus verpasst.','Du bekommst morgen eine Antwort.',
 'Heute muss ich eine E-Mail schreiben.','Es wurde schon bezahlt.','Hast du noch einen Kaffee für mich?',
 'Ich glaube, dass wir uns bald wiedersehen.','Nach der Arbeit gehe ich mit meiner Frau spazieren.',
 'Seit einer Woche bin ich hier.','In Berlin leben meine Eltern.','Ist der Zug schon abgefahren?',
 'Ich möchte mich für den Kurs anmelden.','Die Rechnung habe ich gestern bezahlt.',
 'Ich würde gern einen Termin vereinbaren.','Mir fehlen noch zwei Eier.','Das Buch gefällt mir.',
 'Der Bus, der dort steht, fährt gleich ab.','Was du gesagt hast, stimmt.',
 'Im Hotel Bellevue gibt es ein Café.','In der Stadt Bremen steht ein Denkmal.',
 'Es sind schon mehrere Leute da.','Es haben sich alle gemeldet.','Es werden morgen Pakete geliefert.',
 'Es gehört meiner Schwester.','Sie gehört zum Team.','Es können alle mitmachen.',
 'Er ist hier, um mir zu helfen.','Sie spart, um ihm ein Geschenk zu kaufen.',
 'Ich weiß, dass er sein Buch sucht.','Wir wollten bei ihr bleiben.',
 'Nach ein paar Tagen kam sie wieder.','Seit ich hier bin, geht es mir gut.',
 'Die Kirche stammt aus dem Jahre 1820.','Wir treffen uns gegen ein Uhr.',
 'Wir haben gestern einen Song gehört.','Es lebe der Sport!','Hier fand es sein Ende.'])right(q)
const dump=process.argv.find(x=>x.startsWith('--out='))
for(const [s,want] of [['Morgen ich komme später.','Morgen komme ich später.'],
  ['Wann du kommst zurück?','Wann kommst du zurück?'],
  ['Ich glaube, dass du hast Recht.','Ich glaube, dass du Recht hast.']]){
 const prefix='Bis bald! '
 const x=ask('inspect',prefix+s).items[0]
 assert.equal(x?.query,s)
 assert.equal(x.text,want)
 assert.ok(x.delayed&&!x.space&&!x.id&&!x.back)
 assert.deepEqual(ask('inspect',prefix+s,' und mehr').items,[])
 assert.deepEqual(ask('inspect',prefix+want).items,[])
}
for(const s of ['ich@beispiel.de','https://example.org/','Gestern ich war in Berlin...','E-Mail: Gestern ich war in Berlin.','Meine Eltern waren in Berlin.','2. Die Gruppe ist da.'])assert.deepEqual(ask('inspect',s).items,[])
if(dump)fs.writeFileSync(dump.slice(6),JSON.stringify(fail,null,1))
console.log(JSON.stringify(counts),fail.length,'failed',JSON.stringify(fail.slice(0,6)))
if(process.argv.includes('--strict'))assert.equal(fail.length,0)
