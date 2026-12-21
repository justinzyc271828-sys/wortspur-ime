// Everyday prompts frozen before changes, including one literal control in "insert".
const path=require('node:path'),assert=require('node:assert/strict')
require(path.resolve(process.argv.find(s=>s.endsWith('.js'))||'build/native.js'))
const ask=wortspurCommand
const cases=require('./independent-031.json')
function fill(s){
 const top=ask('inspect',s,'','auto').items[0]
 return top?s.slice(0,s.length-top.query.length-top.back)+top.text:s
}
function repair(s){return ask('selection',s).items.find(x=>x.source==='语法')?.text||s}
let miss=0
function probe(name,rows,solve){
 const failed=[]
 for(const [s,want] of rows){
   const got=solve(s)
   if(got!==want)failed.push([s,got,want])
 }
 console.log(name,rows.length-failed.length+'/'+rows.length,JSON.stringify(failed))
 miss+=failed.length
}
probe('Before-review cues (1 literal)',cases.insert,fill)
probe('Before-review sentence edits',cases.repair,repair)
probe('Before-review keep',cases.quiet.map(s=>[s,s]),repair)
probe('Observed Windows cases',[
 ['Am Bahnhof kaufe ich coffee','Am Bahnhof kaufe ich einen Kaffee'],
 ['Nach der Arbeit kauft er coffee','Nach der Arbeit kauft er einen Kaffee'],
 ['Wir bestellen heute noch coffee','Wir bestellen heute noch einen Kaffee'],
 ['Kaufen Sie am Bahnhof coffee','Kaufen Sie am Bahnhof einen Kaffee'],
 ['Heute braucht Anna einen arzt','Heute braucht Anna einen Arzt'],
 ['Zum Frühstück trinke ich gern coffee','Zum Frühstück trinke ich gern Kaffee'],
 ['Erst morgen bestelle ich ein coffee','Erst morgen bestelle ich einen Kaffee'],
 ['Kannst du mir bitte coffee bestellen','Kannst du mir bitte coffee bestellen'],
 ['Ich warte seit Stunden auf huoche','Ich warte seit Stunden auf den Zug'],
 ['Morgen helfe ich bei der Arbeit dem mann','Morgen helfe ich bei der Arbeit dem Mann'],
 ['Wir kommen mit drei kinder','Wir kommen mit drei Kindern'],
 ['Ich reise mit drei hund','Ich reise mit drei Hunden']
],fill)
probe('Transfer word order',[
 ['Gestern ich war in Berlin.','Gestern war ich in Berlin.'],
 ['Am langen Wochenende ich habe viel gelesen.','Am langen Wochenende habe ich viel gelesen.'],
 ['In München ich arbeite seit Juli.','In München arbeite ich seit Juli.'],
 ['Nächste Woche mein Bruder fährt nach Wien.','Nächste Woche fährt mein Bruder nach Wien.'],
 ['Heute du bist müde!','Heute bist du müde!'],
 ['Wann wir müssen umsteigen?','Wann müssen wir umsteigen?'],
 ['Wenn ich Zeit habe, ich rufe dich an.','Wenn ich Zeit habe, rufe ich dich an.'],
 ['Ich hoffe, dass du kommst heute zurück.','Ich hoffe, dass du heute zurückkommst.'],
 ['Ich denke, dass du musst heute arbeiten.','Ich denke, dass du heute arbeiten musst.'],
 ['Ich bleibe, obwohl ich habe wenig Zeit.','Ich bleibe, obwohl ich wenig Zeit habe.'],
 ['Morgen kommt du mit?','Morgen kommst du mit?'],
 ['Morgen fahren er mit dem Zug.','Morgen fährt er mit dem Zug.'],
 ['Wir fahren heute mit die Bahn.','Wir fahren heute mit der Bahn.'],
 ['Ich helfe heute meinen Bruder.','Ich helfe heute meinem Bruder.'],
 ['Am Bahnhof kaufe ich ein Kaffee.','Am Bahnhof kaufe ich einen Kaffee.']
],repair)
probe('Counterexamples',[
 'Ich frage mich, wann du kommst.','Ich weiß nicht, wo ihr wohnt.','Morgen werde ich in Berlin sein.',
 'Ich habe dir gerade ein Buch bestellt.','Die Wohnung gefällt meiner Mutter.',
 'Wann kommt der Zug in München an?','Gestern war ich in Berlin.','Mit dem Zug fahre ich morgen.',
 'Am Bahnhof kauft der Mann Kaffee.','Das Buch liest heute meine Tochter.',
 'Ich weiß, dass er das hat machen müssen.','Weil sie krank ist, bleibt sie zu Hause.',
 'Ich weiß, dass du früher aufstehst.','Wir fahren nach dem Essen los.',
 'Obwohl der Tag lang war, bin ich noch wach.','Nach dem Essen gehen wir einkaufen.',
 'Helfen Sie mir bitte?','Sie sagte, er habe keine Zeit.','Den Kollegen hilft meine Frau.',
 'Wenn du Zeit hast, dann ruf mich an.','Er hat gesagt, dass sie heute kommt.',
 'Meine Eltern haben ein Haus gekauft.','Wie spät ist es?','Ist das dein Handy?',
 'Am Dienstag kommt meine Schwester.','Hier liegen meine Schlüssel.','Heute arbeiten sie.',
 'Seine Frau und ich kommen zusammen.','Morgen möchte ich dich sehen.',
 'Ich hoffe, dass wir uns bald wiedersehen.','Sie sagt, dass er besser spielt als ich.',
 'Er hat mehr Geld als ich.','Ich habe ihm meinen Schlüssel gegeben.'
].map(s=>[s,s]),repair)
if(process.argv.includes('--strict'))assert.equal(miss,0)
