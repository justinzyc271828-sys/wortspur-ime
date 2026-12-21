;((W) => {
const day=86400000, retry=600000
const blank={help:0,typed:0,hits:0,late:0,miss:0,step:0,skip:0,due:0,updated:0}
function clean(id,data) {
  if (!W.resolve(id) || !data || !Number.isSafeInteger(data.help) || data.help<1) return
  const entry={...blank}
  for(const k in entry) if(Number.isSafeInteger(data[k]) && data[k]>=0 && data[k]<1e14) entry[k]=data[k]
  entry.step=Math.min(entry.step,3)
  return entry
}
// Seeing an answer restarts the delay clock. Direct spelling is descriptive only.
function change(old,event,now=Date.now()) {
  if(!old && event!=='help') return
  const r={...blank,...old,updated:Math.max(now,(old?.updated||0)+1)}
  if(event==='typed') r.typed++
  else if(event==='hit') {
    r.hits++
    if(old.updated && now-old.updated>=day && now>=old.due) {
      r.late++
      r.step=Math.min(3,r.step+1)
    }
    r.due=Math.max(old.due, now+day*[1,3,7,14][r.step])
  } else {
    if(event==='help') r.help++
    else r.miss++
    r.step=0
    r.due=now+retry
  }
  return r
}
function promptFor(e,r) {
  const n=r.hits+(r.skip||0)
  if(e.chunk){
    const {verb,example}=e.chunk
    const prompt=example.replace(verb,'…')
    const part=W.verbsByName.get(verb).forms[4]
    const object=e.word.slice(0,-verb.length-1)
    if(n%3===1){
      const article=/^ein/.test(object)?'含不定冠词':/^die /.test(object)?'含定冠词':'不加冠词'
      const rule=object.startsWith('einen ')?e.chunk.noun+' 是阳性名词，作直接宾语用 einen。':e.word+' · '+e.zh[0]
      return ['Wir möchten … '+verb+'.','补全学过的搭配 · '+article,object,rule]
    }
    if(n%3===2)return ['Wir haben '+object+' …','补全学过的搭配 · 第二分词',part,e.word+' → '+part]
    return [prompt,'补全学过的搭配 · 动词原形',verb,e.word+' · '+e.zh[0]]
  }
  if(e.pos==='n') {
    const forms=[
      ['mit …','单数 · 带定冠词，填介词后面的部分',W.nominal(e,2),'mit 接三格'],
      ['…','单数 · 带定冠词，写词典形式',W.nominative(e),'名词连同定冠词一起记'],
      ['für …','单数 · 带定冠词，填介词后面的部分',W.nominal(e,1),'für 接四格']
    ]
    if(e.plural) forms.push(
      ['…','复数 · 一格，带定冠词',W.nominal(e,0,2),'一格复数用 die'],
      ['mit …','复数 · 带定冠词，填介词后面的部分',W.nominal(e,2,2),'复数三格用 den，注意名词词尾']
    )
    return forms[n%forms.length]
  }
  if(e.pos==='p') {
    const i=[2,1,0][n%3]
    return [['…','für …','mit …'][i],['一格','四格','三格'][i]+'，只填代词',[e.word,...e.forms][i],'人称代词 '+e.word]
  }
  if(e.pos==='v') {
    if(n%6===5)return ['…','完成时 · 只写第二分词',e.forms[4],e.word+' 的第二分词']
    const i=[1,2,0,4,3][n%6], who=['ich','du','er','wir','ihr'][i]
    return [who+' …','现在时，只写变位后的动词',W.conjugate(e)[i],who+' 对应的现在时']
  }
  if(e.pos==='a') return ['…',['写原级','写比较级','写最高级，包含 am'][n%3],[e.word,...e.forms][n%3],'注意词干变化']
  const hint=W.fold(e.en[0])===W.fold(e.word)?'注意德语大小写':e.en[0]
  return ['…',hint+' · 写出收录的表达',e.word,'本题核对词库里的写法']
}
const normalize=s=>s.normalize('NFC').trim().replace(/\s+/g,' ')
// Two valid translations can share every visible prompt. Give the sense
// first, and do not penalize a correctly inflected sibling translation.
const families=new Map()
const group=e=>e.pos+'|'+e.zh[0]
for(const e of W.entries){
  const k=group(e)
  if(!families.has(k))families.set(k,[])
  families.get(k).push(e)
}
function familyOf(e){
  const core=families.get(group(e))
  return e.reference?(core||[]).concat(W.reference(e.zh[0]).filter(x=>x.zh[0]===e.zh[0])):core
}
function studyMeaning(e){
  const family=familyOf(e)
  if(!family||family.length===1)return e.zh[0]
  const distinct=(value,others)=>value && others.every(other=>other!==value)
  const others=family.filter(x=>x.id!==e.id)
  const extra=e.zh.slice(1).find(z=>others.every(x=>!x.zh.includes(z)))
  if(extra)return e.zh[0]+' · '+extra
  const en=e.en[0]
  if(en&&W.fold(en)!==W.fold(e.word)&&distinct(en,others.map(x=>x.en[0])))return e.zh[0]+' · '+en
  let n=1
  while(n<e.word.length && others.some(x=>x.word.startsWith(e.word.slice(0,n))))n++
  return e.zh[0]+' · '+e.word.slice(0,n)+'…'
}
function alternative(e,record,submitted){
  if(e.chunk){
    const stage=(record.hits+(record.skip||0))%3
    return stage!==1&&e.chunk.also.some(v=>(stage?W.verbsByName.get(v)?.forms[4]:v)===normalize(submitted))
  }
  const family=familyOf(e)
  if(!family||family.length<2)return false
  const [context,task]=promptFor(e,record)
  return family.some(other=>{
    if(e.id===other.id)return false
    const [c,t,a]=promptFor(other,record)
    return c===context&&t===task&&normalize(a)===normalize(submitted)
  })
}
// The host may still show the word. Change the requested inflection without storing any sentence.
function vary(e,r,surface) {
  if(!surface || !e || e.pos==='x'&&!e.chunk)return r
  for(let n=0;n<5;n++) {
    if(normalize(promptFor(e,r)[2]).toLowerCase()!==normalize(surface).toLowerCase())break
    r.skip=(r.skip||0)+1
  }
  return r
}
function assess(given,answer) {
  const a=normalize(given), b=normalize(answer)
  if(a===b) return ''
  if(a.toLowerCase()===b.toLowerCase()) return '留意大小写'
  if(a.split(' ').at(-1)===b.split(' ').at(-1)){
    const article=/^(der|die|das|dem|den|ein|eine|einem|einen|einer) /i
    if(article.test(b) && article.test(a))return '检查冠词 '+a.split(' ')[0]+' → '+b.split(' ')[0]
    if(article.test(b))return '补上冠词 '+b.split(' ')[0]
    return '检查前面的词'
  }
  if(/[äöüß]/i.test(b)) return '检查拼写和特殊字母'
  return '和收录的写法不同'
}
const key='wortspur.1.'
const ext=globalThis.chrome?.storage?.local
const book={}
let volatile=false
function receive(k,s,callback) {
  if(!k?.startsWith(key)) return
  const id=k.slice(key.length)
  try {
    const item=s && clean(id,JSON.parse(s))
    if(item?.updated===book[id]?.updated) return
    if(item) book[id]=item
    else delete book[id]
    callback?.()
  } catch {}
}
async function load() {
  try {
    const data=ext ? await ext.get(null) : localStorage
    for(const k of Object.keys(data)) if(k.startsWith(key)) receive(k,data[k])
  } catch {volatile=true}
}
function save(id,r) {
  if(!W.dictionary.has(id)) return
  if(r) book[id]=r
  else delete book[id]
  try {
    const k=key+id
    if(ext) {
      const write=r ? ext.set({[k]:JSON.stringify(r)}) : ext.remove(k)
      return write.catch(()=>{volatile=true})
    }
    if(r) localStorage.setItem(k,JSON.stringify(r))
    else localStorage.removeItem(k)
  } catch {volatile=true}
}
function record(id,event,surface) {
  const r=vary(W.dictionary.get(id),change(book[id],event),surface)
  if(r) save(id,r)
  return r
}
function sync(callback) {
  if(ext) ext.onChanged.addListener(changes=>Object.entries(changes).forEach(([k,v])=>receive(k,v.newValue,callback)))
  else window.addEventListener('storage',ev=>receive(ev.key,ev.newValue,callback))
}
Object.assign(W,{day,change,promptFor,studyMeaning,alternative,vary,assess,clean,book,save,record,load,sync,isVolatile:()=>volatile})
})(globalThis.Wortspur)
