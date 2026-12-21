// Exercise the same entry points as the Windows hosts. --report compares an older bundle.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
require(path.resolve(process.argv.find(s=>s.endsWith('.js'))||'build/native.js'))
const ask=wortspurCommand, W=Wortspur
wortspurHost('nouns',fs.readFileSync('data/reference.json','utf8'))
const report=process.argv.includes('--report')
let bad=0
const counts={}
function check(group,name,ok,seen){
  const count=counts[group]??={pass:0,total:0}
  count.total++
  if(ok){count.pass++;return}
  bad++
  if(!report||process.argv.includes('--details'))console.log(group,name,'got',JSON.stringify(seen))
}
const context=[
 ['Ich bin 饿','hungrig'],['Ich habe 饿','Hunger'],['Du bist kouke','durstig'],['Ich habe 渴','Durst'],
 ['Er ist ganmao','erkältet'],['Ich habe 感冒','eine Erkältung'],['Wir sind chidao','zu spät'],
 ['Sie hat 迟到','Verspätung'],['Ich habe 头痛','Kopfschmerzen'],['Ich habe touteng','Kopfschmerzen'],
 ['Er hat 牙疼','Zahnschmerzen'],['Ich habe duziteng','Bauchschmerzen'],['Wir haben 饥饿','Hunger'],
 ['Ich bin sehr 饿','hungrig'],['Jetzt bin ich 口渴','durstig'],['Ich habe heute 头疼','Kopfschmerzen'],
 ['Ich möchte mich baoming','anmelden'],['Wir wollen uns 报名','anmelden'],['Ich stehe um sieben 起床','auf'],
 ['Du steigst hier 下车','aus'],['Ich nehme an einem Kurs 参加','teil'],['Er ruft mich dadianhua','an'],
 ['Ich 打电话','rufe',' meine Mutter an.'],['Wir 打电话','rufen',' dich morgen an.'],['Ich muss um sieben 起床','aufstehen'],
 ['Ich möchte einen Termin 预约','vereinbaren'],['Ich möchte einen Termin yueding','vereinbaren'],['Ich will den Termin 取消','absagen'],
 ['Darf ich eine Frage 问','stellen'],['Ich möchte eine Frage tiwen','stellen'],['Er möchte eine Pause 休息','machen'],
 ['Ich muss eine Entscheidung zuo','treffen'],['Ich muss meine Hausaufgaben 做','machen'],['Ich möchte einen Kurs 参加','besuchen'],
 ['Wir haben einen Termin 约定','vereinbart'],['Hast du eine Frage 问','gestellt'],['Können wir den Termin 改期','verschieben'],
 ['Wir müssen noch eine wichtige Entscheidung 做','treffen'],['Sie möchte eine Frage ask','stellen'],
 ['Wir möchten eine Pause take','machen'],['Ich möchte einen Termin make','vereinbaren'],
 ['Ich muss die Rechnung 付钱','bezahlen'],['Er möchte ein Formular 填写','ausfüllen'],
 ['Ich warte auf huoche','den Zug'],['Wir fahren mit huoche','dem Zug'],['Ich bin in kino','im Kino'],
 ['Ich helfe meiner Mutter bei den zuoye','Hausaufgaben'],['Wir sind mit zwei haizi','Kindern']
]
const repair=[
 ['Ich warte für den Bus.','Ich warte auf den Bus.'],['Wir warten schon für die Bahn!','Wir warten schon auf die Bahn!'],
 ['Wartest du für den Zug?','Wartest du auf den Zug?'],['Ich interessiere mich an Musik.','Ich interessiere mich für Musik.'],
 ['Er interessiert sich an den Kurs.','Er interessiert sich für den Kurs.'],['Wir interessieren uns an der Sprache.','Wir interessieren uns für die Sprache.'],
 ['Ich habe gegangen.','Ich bin gegangen.'],['Wir haben gestern lange zu Hause geblieben.','Wir sind gestern lange zu Hause geblieben.'],
 ['Bist du schon gefrühstückt?','Hast du schon gefrühstückt?'],['Ich bin gegessen.','Ich habe gegessen.'],
 ['Er hat nach Hause gegangen.','Er ist nach Hause gegangen.'],['Hast du früh aufgestanden?','Bist du früh aufgestanden?'],
 ['Ich bin Hunger.','Ich habe Hunger.'],['Hast du durstig?','Bist du durstig?'],['Wir sind großen Hunger.','Wir haben großen Hunger.'],
 ['Ich möchte eine Frage fragen.','Ich möchte eine Frage stellen.'],['Wir müssen eine Entscheidung machen.','Wir müssen eine Entscheidung treffen.'],
 ['Wir haben eine Entscheidung gemacht.','Wir haben eine Entscheidung getroffen.'],['Ich möchte einen Kurs teilnehmen.','Ich möchte an einem Kurs teilnehmen.'],
 ['Ich helfe meine Mutter.','Ich helfe meiner Mutter.'],['Ich muss morgen arbeite.','Ich muss morgen arbeiten.'],
 ['Am Samstag wir gehen ins Kino.','Am Samstag gehen wir ins Kino.'],['Ich fahre mit der Zug.','Ich fahre mit dem Zug.'],
 ['Ich habe einen kleinen Hund.  ','Ich habe einen kleinen Hund.  ']
]
const keep=[
 'Ich warte für dich am Empfang.','Ich warte für gewöhnlich hier.','Ich warte auf dem Bahnsteig.','Wir warten seit einer Stunde auf den Zug.',
 'Er interessiert sich für Musik.','Ich interessiere mich an der Uni für Musik.','Sie interessiert sich an der Schule für Sport.',
 'Die Uhr ist stehen geblieben.','Ich habe das Auto gefahren.','Wir haben ihn zum Bahnhof gefahren.','Er ist eingeladen.',
 'Das Essen ist gekocht.','Ich bin angekommen.','Ich habe heute gut gegessen.','Er hat heute frei.','Die Tür ist geschlossen.',
 'Ich bin hungrig.','Ich habe Hunger.','Du bist zu spät.','Ich bin kalt.','Sie haben eine Frage gestellt.','Wir haben eine Pause gemacht.',
 'Ich habe eine schnelle Entscheidung getroffen.','Ich möchte an einem Kurs teilnehmen.','Ich möchte einen Termin machen.',
 'Ich bin gegangen, weil ich müde war.','Ich habe kommen müssen.','Wenn ich Hunger habe, esse ich etwas.','Er ist Lehrer.',
 'Ich frage meine Mutter.','Morgen warten wir auf dich.','Ich freue mich auf die Reise.','Ich freue mich über das Geschenk.',
 'Ich habe Fußball gespielt.','Ich gehe in der Stadt spazieren.','Wir sind Freunde.','Ich habe mich angemeldet.',
 'Ich stehe um sieben Uhr auf.','Der Bus fährt gleich ab.','Ich nehme an einem Kurs teil.','Ich rufe meine Mutter an.',
 'Der Zug hat heute Verspätung.','Ich habe sie gehen lassen.','Die Kinder sind müde.','Sie ist oft im Büro.',
 'Wir haben uns gerade eine Wohnung angesehen.','Ich bin es gewesen.','Der Kurs hat gestern begonnen.',
 'Wir sind das Essen für heute los.','Er hat das getan.','Er hat die Stadt verlassen.','Das Buch habe ich gelesen.'
]
for(const [s,want,right=''] of context){
 const i=ask('inspect',s,right).items[0]
 const expected=(want==='im Kino'?'Ich bin ':s.slice(0,s.lastIndexOf(' ')+1))+want+right
 const fill=x=>x&&s.endsWith(x.query)?s.slice(0,s.length-x.query.length-x.back)+x.text+right:undefined
 check('inContext',s,fill(i)===expected,fill(i))
 if(!right){
  const d=ask('draft',s).items[0]
  check('chat',s,fill(d)===expected,fill(d))
 }
}
for(const [s,want] of repair){
 const r=ask('selection',s).items.filter(x=>x.source==='语法')
 check('selection',s,(r[0]?.text||s)===want,r.map(x=>x.text))
 if(want===s)continue
 const d=ask('draft',s).items[0]
 check('draftRepair',s,d?.text===want,d?.text)
 const p=ask('inspect',s,'').items[0]
 check('pausePreview',s,p?.text===want&&p.delayed&&!p.space,p?.text)
}
for(const s of keep){
 const items=ask('selection',s).items.filter(x=>x.source==='语法')
 const preview=ask('inspect',s,'').items
 check('leaveAlone',s,!items.length&&!preview.length,[items.map(x=>x.text),preview.map(x=>x.text)])
}
for(const cue of ['mit huo','mit huoc','mit huoch','mit huoche','mit huochez','mit huochezh']){
 const x=ask('draft',cue).items[0]
 check('prefix',cue,x?.text===(cue.includes('huochez')?'dem Bahnhof':'dem Zug')&&(!x.space||cue==='mit huoche'),x?.text)
}
for(const s of ['Ich brauche word','Heute beginnt','Ich nehme teil','Ich finde','Die Idee ist gut','Ich möchte eine Frage stellen','Ich mag Musik','Ich habe Hunger']){
 const row=ask('inspect',s,'').items[0]
 check('quietTyping',s,!row||row.delayed,row?.text)
}
console.log(JSON.stringify({version:ask('about').version,counts,bad}))
if(!report)assert.equal(bad,0)
