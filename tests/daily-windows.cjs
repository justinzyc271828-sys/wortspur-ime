// Frozen A1–A2 scenarios from a read-only reviewer, drafted before reading the implementation.
const fs=require('node:fs')
const path=require('node:path')
const file=process.argv.find(x=>x.endsWith('.js'))||'build/native.js'
require(path.resolve(file))
const ask=globalThis.wortspurCommand
const cues=[
 ['Ich möchte einen 咖啡| bestellen.','Kaffee'],['Wo ist der 火车站|?','Bahnhof'],
 ['Ich habe morgen einen 预约| beim Zahnarzt.','Termin'],['Kannst du bitte das 窗户| öffnen?','Fenster'],
 ['Ich fahre mit dem 自行车| zur Uni.','Fahrrad','Rad'],['Gibt es hier eine 药店| in der Nähe?','Apotheke'],
 ['Ich muss heute länger 工作|.','arbeiten'],['Kann ich hier mit Karte 付款|?','bezahlen','zahlen'],
 ['Wir gehen am Samstag 买东西|.','einkaufen','shoppen'],['Meine Mutter ist heute 生病|.','krank'],
 ['Die Suppe ist zu 咸|.','salzig'],['Der Bus kommt erst 明天|.','morgen']
]
const repairs=[
 ['Ich wohnen in Bonn.','Ich wohne in Bonn.'],['Du hat heute frei.','Du hast heute frei.'],
 ['Er sein Lehrer.','Er ist Lehrer.'],['Wir fährt mit dem Bus.','Wir fahren mit dem Bus.'],
 ['Ihr bist zu spät.','Ihr seid zu spät.'],['Ich kaufe ein Apfel.','Ich kaufe einen Apfel.'],
 ['Ich habe eine Hund.','Ich habe einen Hund.'],['Ich fahre mit die Bahn.','Ich fahre mit der Bahn.'],
 ['Sie kommt aus die Schweiz.','Sie kommt aus der Schweiz.'],['Ich gehe ohne mein Bruder.','Ich gehe ohne meinen Bruder.'],
 ['Das ist ein Tasche.','Das ist eine Tasche.'],['Ich lese einen Buch.','Ich lese ein Buch.']
]
const quiet=['Ich bin| gleich da.','Du hast| doch Zeit, oder?','Wir fahren| morgen nach Köln.','Am Samstag| habe ich frei.',
 'Das ist eine| gute Idee.','Ich hätte gern einen| schwarzen Kaffee.','Ich möchte| bitte bezahlen.',
 'Ich habe| keinen Hunger.','Kann ich hier| mit Karte zahlen?','Wir treffen uns um| halb acht.',
 'Ich gehe mit dem| Hund raus.','Ich warte auf den| nächsten Bus.','Sie kommen aus der| Schweiz.',
 'Meine Schwester| arbeitet in Berlin.','Danke, das geht so|.','Bis morgen|!']
let misses=0
for(const [name,items,score] of [
 ['cues',cues,([s,...want])=>{const [l,r]=s.split('|'),x=ask('inspect',l,r,'auto').items[0];return want.includes(x?.text)&&x.query===l.match(/\p{Script=Han}+$/u)[0]}],
 ['corrections',repairs,([s,want])=>ask('selection',s,'','').items[0]?.text===want],
 ['quiet',quiet,s=>!ask('inspect',...s.split('|'),'auto').items.length]
]){
 const fail=items.filter(x=>!score(x));console.log(name,(items.length-fail.length)+'/'+items.length,JSON.stringify(fail));misses+=fail.length
}
if(misses && process.argv.includes('--strict'))process.exitCode=1
