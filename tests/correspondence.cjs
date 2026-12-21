// Independently specified blind set. Keep the original strings and alternatives.
const path=require('node:path')
require(path.resolve(process.argv.find(x=>x.endsWith('.js'))||'build/native.js'))
const ask=globalThis.wortspurCommand
const cases={"cues":[["Die Butter steht im 冰箱"," neben der Milch.","Kühlschrank"],["Im Bad liegt ein 干净的"," Handtuch für dich.","sauberes"],["Ich muss noch die Wäsche 晾起来",".","aufhängen"],["Der nächste freie Termin ist am 星期四"," um halb zehn.","Donnerstag"],["Die Praxis bleibt im 二月"," eine Woche geschlossen.","Februar"],["Können wir unser Treffen auf 后天"," verschieben?","übermorgen"],["Im 附件"," findest du die Rechnung.","Anhang"],["Ich schicke dir gleich meine 电子邮箱地址",".","E-Mail-Adresse"],["Kannst du mir den 链接"," zur Anmeldung schicken?",["Link","Hyperlink"]],["Der 打印机"," im zweiten Stock hat kein Papier mehr.","Drucker"],["Wir brauchen noch drei 椅子"," für den Besprechungsraum.","Stühle"],["Meine Schicht beginnt um 午夜"," und endet um sechs Uhr.","Mitternacht"]],
"repairs":[["Meine Schwester wohnen seit März in Köln.","Meine Schwester wohnt seit März in Köln."],["Wir fährt jeden Morgen mit dem Bus zur Schule.","Wir fahren jeden Morgen mit dem Bus zur Schule."],["Wann seid ihr gestern nach Hause gekommt?","Wann seid ihr gestern nach Hause gekommen?"],["Ihr könnt hier kostenlos parkt.","Ihr könnt hier kostenlos parken."],["Der Hund läuft mit einen Ball im Maul durch den Garten.","Der Hund läuft mit einem Ball im Maul durch den Garten."],["Das Geschenk ist für meinem Vater.","Das Geschenk ist für meinen Vater."],["Seit einem Woche bin ich erkältet.","Seit einer Woche bin ich erkältet."],["Am Samstag helfe ich meinen Bruder beim Umzug.","Am Samstag helfe ich meinem Bruder beim Umzug."],["Das ist ein schöne Kleid.","Das ist ein schönes Kleid."],["Die roten Jacke kostet vierzig Euro.","Die rote Jacke kostet vierzig Euro."],["Unser Nachbarn haben ein neues Auto.","Unsere Nachbarn haben ein neues Auto."],["Ich nehme den gelbe Regenschirm mit.","Ich nehme den gelben Regenschirm mit."]],
"quiet":[["Die Bäckerei öffnet jeden Morgen"," um sieben Uhr."],["Auf dem Spielplatz"," ist heute viel los."],["Mein Fahrrad steht"," hinter der Garage."],["Der Film hat mir"," sehr gut gefallen."],["Am liebsten trinke ich"," Tee mit Zitrone."],["Die Kinder sammeln am Strand"," bunte Muscheln."],["Hast du schon"," die Fahrkarten gekauft?"],["Wir gehen nach dem Essen"," noch eine Runde spazieren."],["Die Bibliothek ist"," gleich neben dem Rathaus."],["Ich hätte gern"," ein Kilo Äpfel."],["Abends höre ich oft"," Musik im Radio."],["Die Blumen auf dem Balkon"," brauchen Wasser."],["Meine Eltern kommen im Sommer"," zu Besuch."],["Für den Kuchen brauchen wir"," noch etwas Mehl."],["Der Schlüssel liegt"," in meiner Jackentasche."],["Wenn es morgen regnet",", bleiben wir zu Hause."]]}
let misses=0
for(const [group,items] of Object.entries(cases)){
 const fail=[]
 for(const [left,right,target] of items){
   const x=(group==='repairs'?ask('selection',left,'',''):ask('inspect',left,right,'auto')).items[0]
   const pass=group==='repairs'?x?.text===right:group==='quiet'?!x:
      x&&[target].flat().includes(x.text)&&!x.back&&x.query===left.match(/\p{Script=Han}+$/u)[0]
   if(!pass)fail.push([left,x?.text,x?.query])
 }
 console.log(group,(items.length-fail.length)+'/'+items.length,JSON.stringify(fail));misses+=fail.length
}
if(misses&&process.argv.includes('--strict'))process.exitCode=1
