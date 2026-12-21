// Independent scenario set from a checker who was asked to avoid reading the implementation.
// Use the frozen accepted strings before or after changing vocabulary.
require('../build/wortspur.js')
const cases=[
  ['[zaoshanghao]!', 'Guten Morgen'],
  ['[see you later]!', 'Bis später'],
  ['Ich bin [mashang] da.', 'gleich'],
  ['Hast du [time]?', 'Zeit'],
  ['Ich fahre [huijia].', 'nach Hause'],
  ['Ich lerne [deyu].', 'Deutsch'],
  ['Ich trinke morgens [coffee].', 'Kaffee'],
  ['Ich fahre mit [huoche].','dem Zug','einem Zug'],
  ['Ich fahre mit dem [train].','Zug'],
  ['Ich brauche [ticket] nach Berlin.','eine Fahrkarte','ein Ticket'],
  ['Ich kaufe [pingguo].','einen Apfel','Äpfel'],
  ['Du [read] sehr schnell.','liest'],
  ['Er [kaiche] nach Berlin.','fährt'],
  ['Kannst du mir [help]?','helfen'],
  ['Ich warte auf [ni].','dich'],
  ['Mein Zug hat zehn Minuten [delay].','Verspätung'],
  ['Ich habe die [zuoye] vergessen.','Hausaufgaben'],
  ['Ich bin mit meinen [children] unterwegs.','Kindern'],
  ['Wir treffen uns in [cafe].','im Café','in einem Café','in dem Café'],
  ['Ich gehe in [library].','in die Bibliothek'],
  ['Wo kann ich eine Fahrkarte [mai]?','kaufen'],
  ['Ich schreibe [您] morgen.','Ihnen'],
  ['Sie [drive] nach Berlin.','fährt','fahren'],
  ['https://example.org/[zug]'],
  ['Heute [fah]ren wir nach Berlin.']
]
let hit=0,first=0,missing=0,ambiguous=false
for(const [s,...answers] of cases){
  const [,left,q,after]=s.match(/^(.*)\[(.*)\](.*)$/)
  const actions=wortspurCommand('inspect',left+q,after).items
  const results=actions.map(a=>left.slice(0,left.length-a.back)+a.text)
  const targets=answers.map(answer=>(left.endsWith(' in ')?left.slice(0,-3):left)+answer)
  const rank=answers.length?results.findIndex(x=>targets.includes(x)):results.length?-1:0
  if(q==='drive')ambiguous=targets.every(x=>results.includes(x))
  if(rank===0)first++
  if(rank>=0)hit++
  if(rank<0)missing++
  console.log(rank===0?' 1':rank>0?' '+(rank+1):' -',s,'=>',actions.map(x=>x.text).slice(0,3).join(' | '))
}
console.log({total:cases.length,first,hit,missing,ambiguous})
if(process.argv.includes('--strict') && (missing || !ambiguous || first<22))process.exitCode=1
