// Replays public corpus fragments only. Never read user documents or the system wordbook.
// The counts are opportunities to show a panel. They cannot predict a particular person's keystroke cadence.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto')
const checks={
  'gsd-train':'6cb1b600029292fb7bf60531a1d6d7824544791d732c0f7abae8102a2ac337bf',
  'gsd-dev':'01e8e674973592747ffe9a8c77fcf9d2f5936a8484e731ad4f76254318a8952c',
  'gsd-test':'595070aa50b706a91dc66f17c296f7a9a25cbc75269f177c27680fb1c21528ab',
  'pud-test':'ddb5869a9ea750fffcc1f8f4ce1fbddc4ab51d5c200443b7be066b984db43338'
}
const probe=process.argv[2]||'gsd-dev'
const source=process.argv.find(x=>x.endsWith('.js'))||'build/native.js'
require(path.resolve(source))
if(process.argv.includes('--with-reference')){
 const result=wortspurHost('nouns',fs.readFileSync('data/reference.json','utf8'))
 assert.equal(JSON.parse(result).count,6085)
}
const raw=fs.readFileSync('build/dictionaries/de_'+probe.replace('-','-ud-')+'.conllu')
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),checks[probe])
const sentences=raw.toString().split('\n').filter(s=>s.startsWith('# text = ')).map(s=>s.slice(9).trim())
const stat={probe,version:wortspurCommand('about').version,sentences:sentences.length,words:0,letters:0,immediate:0,atEnd:0,paused:0,grammar:0,short:0,selected:0,space:0}
const triggers=new Map()
stat.orderPreviews=0
stat.otherPreviews=0
stat.gapPrompts=0
stat.gapPositions=0
stat.drafts=0
stat.changedDrafts=0
function add(t,k){
  const key=[k,t.query,t.source,t.text].join('|')
  triggers.set(key,(triggers.get(key)||0)+1)
}
for(const s of sentences) {
 if(s.length<=96&&/^[-A-Za-zÄÖÜäöüß .,!?]+[.?!]$/.test(s)){
   for(const q of [s,s.slice(0,-1)]){
     const first=wortspurCommand('draft',q).items[0]
     stat.drafts++
     if(first&&first.text!==first.query)stat.changedDrafts++
   }
 }
 for(const m of s.matchAll(/ /g)){
   stat.gapPositions++
   const p=wortspurCommand('inspect',s.slice(Math.max(0,m.index+1-96),m.index+1),'').items[0]
   if(p){stat.gapPrompts++;assert.ok(p.delayed&&!p.space&&p.source==='接写')}
 }
 for(const m of s.matchAll(/[.!?](?=\s|$)/gu)){
   const candidate=wortspurCommand('inspect',s.slice(Math.max(0,m.index+1-96),m.index+1),'').items[0]
   if(candidate?.label==='语序建议'){
     stat.orderPreviews++
     if(process.argv.includes('--details'))console.log('order review',candidate.query,'=>',candidate.text)
   }else if(candidate?.source==='语法'){
     stat.otherPreviews++
     if(process.argv.includes('--details'))console.log('other review',candidate.query,'=>',candidate.text)
   }
 }
 if(s.length<=72){
   stat.short++
   const fix=wortspurCommand('selection',s).items.find(x=>x.source==='语法'&&x.text!==s)
   if(fix){stat.selected++;if(process.argv.includes('--details'))console.log('selection review',s,'=>',fix.text)}
 }
 for(const match of s.matchAll(/[\p{Script=Latin}]+(?:-[\p{Script=Latin}]+)*/gu)){
   const word=match[0]
   stat.words++
   stat.letters+=word.length
   let immediate=false
   for(let i=process.argv.includes('--boundaries')?Math.max(word.length,2):2;i<=word.length;i++){
      const end=match.index+i
      const left=s.slice(Math.max(0,end-96),end)
      const t=wortspurCommand('inspect',left,'','auto').items[0]
      if(!t)continue
      const delayed=t.source==='德语'||t.source==='语法'||(t.query.length<=3&&t.source!=='中文')||t.delayed
      if(!delayed&&!immediate){stat.immediate++;immediate=true;add(t,'fast')}
      if(i===word.length){
        stat.atEnd++;stat.paused+=Number(!!delayed)
        if(t.space)stat.space++
        if(t.source==='语法'){stat.grammar++;add(t,'grammar')}
        else if(delayed)add(t,'held')
      }
   }
 }
}
if(process.argv.includes('--boundaries')){delete stat.immediate;stat.boundariesOnly=true}
console.log(JSON.stringify(stat))
assert.equal(stat.space,0,'Unexpected space conversion on ordinary German prose')
if(process.argv.includes('--details'))for(const type of ['fast','held','grammar']){
 const items=[...triggers].filter(([k])=>k.startsWith(type+'|')).sort((a,b)=>b[1]-a[1])
 console.log(type,items.length,items.slice(0,24).map(([k,n])=>[n,k.split('|').slice(1).join(':')].join(' ')).join(' · '))
}
