// The same probe can read an older, already sealed JS bundle. No user documents or persistent state.
const assert=require('node:assert/strict')
require(process.argv[2]||'../build/wortspur.js')
const cmd=globalThis.wortspurCommand
const edits=[
 ['Du kommt','Du kommst'],['Ich helfe dich','Ich helfe dir'],['Wir helfen ihn','Wir helfen ihm'],
 ['Ich fahre mit dich','Ich fahre mit dir'],['Ich warte auf dir','Ich warte auf dich'],['für mir','für mich'],
 ['Ich fahre mit der Zug','Ich fahre mit dem Zug'],['Ich fahre mit einen Freund','Ich fahre mit einem Freund'],
 ['Ich fahre mit ein Auto','Ich fahre mit einem Auto'],['Ich kaufe ein Apfel','Ich kaufe einen Apfel'],
 ['Ich sehe der Mann','Ich sehe den Mann'],['Ich helfe die Frau','Ich helfe der Frau'],
 ['mit die Kinder','mit den Kindern'],['mit den Züge','mit den Zügen'],
 ['Wir reisen mit dem Student','Wir reisen mit dem Studenten'],['Ich muss gehe','Ich muss gehen'],
 ['Du kannst liest','Du kannst lesen'],['Ich fahre mit der 火车','Ich fahre mit dem Zug'],
 ['Wir fahren mit der huoche','Wir fahren mit dem Zug'],['Ich bestelle ein coffee','Ich bestelle einen Kaffee']
]
const quiet=[
 'Peter und ich sind','Du und ich gehen','Meine Freundin und ich kommen','Ich helfe dir','Ich fahre mit ihm',
 'Sie fährt','Sie fahren','Ich gehe im Park','Ich gehe in den Park','Ich warte auf dich',
 'mit dem Zug','mit den Kindern','mit einer Frau','bei der Bank','Wir reisen mit einem Studenten',
 'Ich schreibe dem Mann','Ich schreibe den Brief','Ich gebe dem Kind','Ich sehe einen Mann',
 'Heute kommt der Zug','Jetzt kauft der Mann','Wir sind in den USA','Der Bus ist schon weg',
 'Ich muss gehen','Ich will lesen','Du bist','Wir können','Ich weiß, dass du kommst',
 'Wir fahren mit den Zügen','Ich sehe die Kinder','Wir warten auf den Bus',
 'Ich habe keine Zeit','Ich liebe dich','Ich fahre mit euch','Morgen fährt sie',
 'Die Frau, der ich helfe','Dann kommen sie','Es gibt einen Zug','Ich bin im Zug','Wir helfen den Kindern'
]
const privacy=[['www.huoche',''],['123huoche',''],['huoche','.com'],['huoche','/login'],['name@huoche',''],
 ['my_huoche',''],['https://example.org/huoche',''],['huoche','@host.test'],['test.huoche',''],['huoche','123']]
const select=[
 ['Ich fahre mit ','der Zug','.','dem Zug','der Zug'],['','Ich fahre mit der Zug.','','Ich fahre mit dem Zug.','der Zug'],
 ['','dem Zug','','dem Zug','der Zug'],['mit ','den Kindern','','den Kindern','das Kind'],
 ['','gefahren','','gefahren','fahren'],['','du','','du','du'],['','wo','','wo','wo'],
 ['','Wie geht es dir?','','Wie geht es dir?','Wie geht es dir?'],['','Noch einmal, bitte','','Noch einmal, bitte','Noch einmal, bitte'],
 ['Ich sehe ','ein Apfel',' und Brot','einen Apfel','der Apfel'],['','Ich helfe dich!','','Ich helfe dir!','du'],
 ['Ich fahre mit ','huoche','.','dem Zug','der Zug'],['Ich fahre mit ','hucohe','.','dem Zug','der Zug'],
 ['','Du kommt','','Du kommst','kommen'],['','mit der Zug','','mit dem Zug','der Zug'],
 ['','Ich muss gehe.','','Ich muss gehen.','gehen'],['',' Ich helfe dich!  ','',' Ich helfe dir!  ','du']
]
const lookup=(q,l='',r='',id='')=>{try{return cmd('selection',q,l,r,id).items}catch{return []}}
function verify(name,set,ok){
 const misses=set.filter(x=>!ok(x))
 console.log(name,(set.length-misses.length)+'/'+set.length,JSON.stringify(misses.map(x=>Array.isArray(x)?x[0]+(x[1]?'|'+x[1]:''):x)))
 if(misses.length)process.exitCode=1
}
verify('correction',edits,([a,b])=>{
 const x=cmd('inspect',a,'').items[0]
 return x&&a.slice(0,-x.query.length-x.back)+x.text===b&&x.why
})
verify('quiet',quiet,q=>!cmd('inspect',q,'').items.length)
verify('privacy',privacy,([a,b])=>!cmd('inspect',a,b).items.length)
verify('selection',select,([l,q,r,t,d])=>{const a=lookup(q,l,r)[0];return a&&a.text===t&&a.lemma===d&&a.query===q&&a.back===0})
if(!process.argv[2]){
 assert.equal(lookup('Bank').filter(i=>i.lemma==='die Bank').length,2)
 for(const word of 'der die das den dem des ein eine einen einem einer eines im ins am ans zum zur beim vom aufs'.split(' ')){
    assert.ok(lookup(word).some(x=>x.source==='查词'&&x.lemma===word&&x.label.includes('冠词')),word)
 }
 assert.match(lookup('dir')[0].label,/三格/)
 assert.match(lookup('gefahren')[0].label,/第二分词/)
 assert.match(lookup('mit')[0].label,/三格/)
 for(const s of ['Ich sehe den Studenten','Ich kenne den Kollegen','Ich treffe den Jungen','Ich fahre mit dem Studenten',
    'Ich reise mit den Studenten','Wir kennen die Studenten','Ich helfe einem Kunden','Die Frau, der ich helfe, ist hier.']){
    assert.deepEqual(cmd('inspect',s,'').items,[],s)
    assert.ok(lookup(s).every(x=>x.text===s),s)
 }
 assert.equal(lookup('Ich fahre mit der Zug nach Berlin.')[0].text,'Ich fahre mit dem Zug nach Berlin.')
 assert.equal(lookup('Ich helfe dich heute.')[0].text,'Ich helfe dir heute.')
 assert.deepEqual(lookup('Du kommt mit der Zug.').map(x=>x.text),['Du kommst mit der Zug.','Du kommt mit dem Zug.'])
 assert.equal(lookup('Zug','Ich fahre mit der ','.')[0].text,'Zug')
 for(const s of ['Sie haben mir sehr geholfen.','Sie hat mir das Buch gegeben.','Ich kaufe dir einen Kaffee.',
    'Wir bestellen dem Kind eine Pizza.','Ich lese dir vor.','Ich habe dem Kollegen schon geschrieben.']){
    assert.ok(lookup(s).every(x=>x.text===s),s)
 }
 let samples=0
 for(const e of Wortspur.entries.filter(e=>e.gender))for(const [c,prefix] of [[1,'Ich sehe '],[2,'mit ']]){
   for(let k=0;k<(e.plural?3:2);k++){
     const line=prefix+Wortspur.nominal(e,c,k)
     assert.deepEqual(cmd('inspect',line,'').items,[],line)
     samples++
   }
 }
 console.log('Unchanged generated noun cases',samples)
 assert.ok(lookup('gefahren','','','v:fahren:乘车').some(x=>x.text.toLowerCase()==='gefahren'))
 for(const s of ['huoche@example.org','huoche/abc','123456','http://huoche','Zug\nZug','x'.repeat(73)])assert.deepEqual(lookup(s),[],s)
 assert.deepEqual(lookup('huoche','me@'),[])
 assert.deepEqual(lookup('huoche','','.de'),[])
 assert.equal(cmd('inspect','Ich fahre mit huoche','. Morgen.').items[0].text,'dem Zug')
 assert.deepEqual(cmd('list').items,[])
 const phrases=Wortspur.entries.filter(e=>e.pos==='x'&&/[\s.,?!]/.test(e.word))
 verify('exact phrases',phrases,e=>lookup(e.word).some(x=>x.id===e.id))
}
