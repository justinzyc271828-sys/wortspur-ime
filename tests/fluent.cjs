require('../build/wortspur.js')
const texts=['Hallo, ich bin schon auf dem Weg.','Ich komme um acht Uhr an.',
  'Wir sehen uns morgen in der Schule.','Hast du heute Abend noch Zeit?',
  'Kannst du mir bitte Wasser geben?','Sie fährt mit dem Zug zum Bahnhof.',
  'Ich habe gestern ein Buch gelesen.','Willst du einen Kaffee trinken?',
  'Er hat sich ein neues Handy gekauft.','Gute Nacht und bis morgen!',
  'Kommst du auch mit?','Ich muss los, wir sehen uns später.',
  'Das ist eine gute Idee.','Wir gehen in der Stadt spazieren.']
if(process.argv[2]==='--cpp'){
  require('node:fs').writeFileSync('build/fluent.inc',texts.map(t=>'L'+JSON.stringify(t)).join(',\n'))
  process.exit(0)
}
let total=0, prompts=0
for(const s of texts) {
  for(const x of s.matchAll(/[\p{Script=Latin}]+/gu)){
    total++
    const end=x.index+x[0].length, items=wortspurCommand('inspect',s.slice(0,end),s.slice(end)).items
    if(items.length) { console.log(s,x[0],items[0].text);prompts++ }
  }
}
console.log({total,prompts})
if(prompts)process.exitCode=1
