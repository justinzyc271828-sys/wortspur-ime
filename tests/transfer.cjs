// Supplied after the first 25 cases. Save the first-run result separately from later regression runs.
require('../build/wortspur.js')
const corpus=[
 ['Wir sehen uns [mingtian].','morgen'],
 ['Wo ist mein [phone]?','Handy','Telefon'],
 ['Kann ich mit [card] bezahlen?','Karte'],
 ['Mir ist [leng].','kalt'],
 ['Ich bin noch im [office].','Büro'],
 ['Zum Frühstück esse ich gern [mianbao].','Brot'],
 ['Wo ist die [cesuo]?','Toilette'],
 ['Ich muss noch [study].','lernen'],
 ['Bis [zhouyi]!','Montag'],
 ['Das [wifi] funktioniert nicht.','WLAN'],
 ['Ich mache kurz eine [break].','Pause'],
 ['Ich bin schon sehr [lei].','müde','erschöpft'],
 ['Der Bus kommt um [eight].','acht'],
 ['Heute Abend koche ich [miantiao].','Nudeln'],
 ['Wo ist der nächste [supermarket]?','Supermarkt'],
 ['Hast du meine [yaoshi] gesehen?','Schlüssel'],
 ['Das ist meine [email address].','E-Mail-Adresse'],
 ['Ich wohne in [munihei].','München'],
 ['Ist das [free of charge]?','kostenlos','gratis','umsonst'],
 ['Ich hätte noch eine [wenti].','Frage'],
 ['Wir sprechen mit den [teachers].','Lehrern','Lehrerinnen','Lehrkräften'],
 ['Gestern habe ich ein Buch [read].','gelesen'],
 ['Ich hätte gern einen [hot] Tee.','heißen'],
 ['Was [chi] du am liebsten?','isst'],
 ['Warum [sleep] du so spät?','schläfst'],
 ['Ich bin schon [da].'],
 ['Wir haben genug [Zeit].'],
 ['Das war sehr [schön].'],
 ['Danke für deine [Hilfe].'],
 ['Morgen bleibe ich zu [Hause].']
]
let first=0, hit=0, quiet=0
for(const [s,...ans] of corpus){
  const [,a,q,b]=s.match(/^(.*)\[(.*?)\](.*)$/)
  const picks=wortspurCommand('inspect',a+q,b).items
  const targets=ans.map(x=>a+x+b)
  const rank=ans.length?picks.findIndex(x=>targets.includes((a+q).slice(0,-x.query.length-x.back)+x.text+b)):picks.length?-1:0
  if(rank>=0)hit++
  if(rank===0)first++
  if(rank===0&&!ans.length)quiet++
  console.log(String(rank+1).padStart(2),s,'=>',picks.map(x=>x.text).slice(0,4).join(' | '))
}
console.log({total:corpus.length,first,hit,quiet})
if(process.argv.includes('--strict') && (first<26||hit<29||quiet!==5))process.exitCode=1
