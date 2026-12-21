// Shared private API. Inputs are values, never source code. The host owns the edit and its durability.
;((W)=>{
const book=W.book, entry=W.resolve, ids=()=>Object.keys(book)
let undo=null, quiz=null, pendingQuiz=null, round=[]
const words=/^[\p{Script=Latin}\p{Script=Han}\p{M}][\p{Script=Latin}\p{Script=Han}\p{M} '-]{0,47}$/u
function description(e) {
  const plural=e.plural?' · die '+e.plural:''
  return W.nominative(e)+' · '+e.zh[0]+plural
}
function restore(payload) {
  let data
  try { data=JSON.parse(payload) } catch {return {error:'invalid'}}
  if(data?.format!==1 || !data.book || typeof data.book!=='object') return {error:'invalid'}
  const entries=[]
  for (const [id,r] of Object.entries(data.book)) {
    const clean=W.clean(id,r)
    if(clean) entries.push([id,clean])
  }
  for(const id of ids()) delete book[id]
  for(const [id,r] of entries) book[id]=r
  return {count:entries.length}
}
function note(id,event,surface) {
  const e=entry(id)
  if(!e) return {}
  const old=book[id], r=W.change(old,event)
  if(!r) return {}
  if(event==='help') {W.vary(e,r,surface);undo={id,old,stamp:r.updated}}
  book[id]=r
  return {dirty:true,id,lemma:W.nominative(e),tip:description(e),count:ids().length}
}
function unlearn(id) {
  if(!undo || id!==undo.id || book[id]?.updated!==undo.stamp) return {}
  if(undo.old) book[id]=undo.old
  else delete book[id]
  undo=null
  return {dirty:true,count:ids().length}
}
function row(x,query,keepPrefix) {
  let {e,text,label,why,back,source}=x
  // Mobile composition owns the current word only. Keep an existing preposition literal.
  if(keepPrefix && back) {
    const c=label.includes('四格')?1:2
    text=W.nominal(e,c)
    back=0
  }
  if(source?.startsWith('近似'))why=source+' · '+why
  return {id:x.order?'':e.id,text,form:x.form||text,label,why,back,source:source||'',lemma:W.nominative(e),head:e.chunk?.verb||e.word,
    meaning:x.order?'':e.zh[0],tip:(source?.startsWith('近似')?source+' · ':'')+description(e),known:!!book[e.id],query}
}
// A bare preposition can introduce a person's name. Require a click in
// that slot unless the cue is a conventional means of travel after mit.
const conveyance=new Set('Zug Bahn U-Bahn S-Bahn Straßenbahn Bus Auto Fahrrad Taxi Schiff Flugzeug Motorrad Roller Fernbus Rad'.split(' '))
function possibleName(prefix,q,e){
  if(!e?.gender||!/^[a-z]{4,}$/i.test(q.replaceAll(' ','')))return false
  const prep=prefix.trimEnd().toLowerCase().split(/\s+/).at(-1)
  return /^(mit|bei|von|zu|für|ohne|gegen)$/.test(prep)&&!(prep==='mit'&&conveyance.has(e.word))
}
// A visible space confirmation is available only at a German anchor. Do
// not guess between senses, locations and destinations, or consume a typo.
function spaceCue(match,term,top){
  if(!top||match?.delayed||!/^[a-z]{5,}$/.test(term))return false
  if(top.source==='搭配'){
    const chunk=entry(top.id)?.chunk
    return !!chunk&&chunk.cues.includes(term)&&match.exact.length>0&&match.exact.every(x=>x.source==='拼音')&&!top.back&&top.text!==term
  }
  if(top.source!=='拼音'||match?.exact?.length!==1)return false
  const {alias,e}=match.exact[0]
  if(alias!==term||top.id!==e.id||top.back||top.text===term||term==='queren'||term==='fujian')return false
  const prev=match.prefix?.trimEnd().split(/\s+/).at(-1)?.toLowerCase()
  if(e.pos==='n')return !possibleName(match.prefix,term,e)&&/^(mit|seit|durch|aus|der|die|das|den|dem|ein|eine|einem|einer|einen|im|am|vom|zum|zur|beim|ins|ans)$/.test(prev)
  if(e.pos==='v')return /^(ich|du|er|wir|es)$/.test(prev)&&top.label!=='原形'
  return false
}
// Windows can replace a validated range. A mobile marked span cannot include earlier words.
function candidates(query,left,mode='compose',expandId='',match) {
  left=(left||'').slice(-96)
  const phrase=mode==='explicit' && /[\s.,?!]/.test(query) && query.length<=48
  if(phrase && words.test(query))match=W.lookup(left+query,left.length+query.length,query.length)
  if(phrase && !match?.exact.length){
    const selected=W.selection(query,left,'',expandId)
    if(selected)return {items:selected.items.map(x=>row(x,query,false))}
    const tail=inspect(query,'','full',expandId)
    return {items:tail.items.map(x=>({...x,text:query.slice(0,-x.query.length-x.back)+x.text,query,back:0}))}
  }
  if(!query || !words.test(query) || W.unsafe(left+query)) return {items:[]}
  let lookup=match||W.lookup(left+query,left.length+query.length,query.length)
  const explicit=mode==='explicit'||mode==='full'
  const data=entry(expandId)
  if(mode==='explicit'&&(data?.reference||!data&&!lookup?.exact.length)){
    const extra=W.referenceChoices(query,W.clausePrefix(left),true,expandId)
    if(extra.length)return {items:extra.map(x=>row(x,query,true))}
  }
  let close=''
  if(!lookup && (explicit||data)) {
    const guesses=W.nearby(query)
    if(guesses.length){
      close=guesses[0].alias
      lookup={items:guesses.map(x=>({...W.options(x.e,left)[0],source:'近似 '+x.alias}))}
    }
  }
  if(!lookup) return {items:[]}
  if(!explicit && !data) {
    if(query.length===1 && !/\p{Script=Han}/u.test(query)&&lookup.items[0]?.source!=='搭配')return {items:[]}
    lookup=W.filtered(lookup)
    if(!lookup)return {items:[]}
  }
  let list=data?W.expanded(data,left,mode!=='auto'&&mode!=='full'):lookup.items
  if(explicit && !data && lookup.exact?.some(x=>x.source==='德语' && x.e.pos!=='n' && x.alias===query)){
    // In a deliberate German lookup, show the word as written before cross-language
    // homographs. Keep a real correction ahead of every reading.
    const fix=W.filtered(lookup)?.items[0]
    if(fix && (fix.source==='语法'||fix.source==='德语'))list=[fix]
    else {
      const readings=W.selection(query,left)?.items.filter(x=>x.source==='查词')
      if(readings?.length)list=readings.concat(list.filter(x=>!readings.some(r=>r.e===x.e)))
    }
  }
  const mobile=mode!=='auto'&&mode!=='full'
  const items=list.filter(x=>!mobile||!x.back||x.source!=='语法')
    .map(x=>row(x,query,mobile)).filter(x=>data||explicit||x.text!==query||x.back)
  if(mode==='auto'&&!data&&items.length&&items[0].source==='拼音'){
    const hint=stemHint(left,query,lookup.exact)
    if(hint&&!items.some(x=>x.text===hint.text))items.unshift({...hint,delayed:true})
  }
  if(mode==='auto'&&lookup.delayed&&items.length)items[0].delayed=true
  if(!data&&spaceCue(lookup,query,items[0]))items[0].space=true
  return {items,query,close,more:!!data || items.some(x=>entry(x.id).pos!=='x')}
}
function inspect(left,right,mode='auto',id='') {
  if(!left || W.unsafe(left,right)) return {items:[]}
  if(!id&&!right&&left.endsWith(' '))return {items:W.continuation(left).map(x=>({...row(x,' ',false),delayed:true}))}
  // At a natural pause, preview only a single, complete clause-order repair.
  // Keep all preceding sentences outside both the suggestion and the undo range.
  if(mode==='auto'&&!id&&!right&&/[.!?]$/.test(left)){
    const match=left.match(/(?:^|[.!?\n]\s+)(\p{Lu}[\p{Script=Latin} \d:,\-]{4,70})([.!?])$/u)
    if(!match||match.index===0&&left.length>=96)return {items:[]}
    const [,body,mark]=match
    const edits=W.syntax(body,'','',mark)
    if(!edits||edits.length>1)return {items:[]}
    let x=edits[0]
    if(!x&&/^(?:(?:Ich|Er|Du|Sie|Wir|Ihr) |.*\b(?:mit|für|ohne|bei|aus) |(?:Möchte|Hätte|Kann|Darf|Könn)\p{Ll}* )/u.test(body)){
      const end=body.lastIndexOf(' ')
      const skip=end>0&&W.infinitives.has(body.slice(end+1))&&/\p{Lu}\p{Ll}+$/u.test(body.slice(0,end))
      const m=W.lookup(body,skip?end:body.length)
      const fix=m?.items[0]
      if(fix?.source==='语法'&&m.exact.some(a=>a.source==='德语'&&a.alias===m.query))
        x={...fix,text:body.slice(0,m.start-fix.back)+fix.text+body.slice(m.end),form:fix.text}
    }
    if(!x&&/\b(?:möchte|hätte|moechte|haette)(?:n|st|t)?\b/i.test(body)&&/\b(?:ein|eine|den|das|die|der)\b/i.test(body)){
      const local=W.selection(body+mark)?.items.filter(t=>t.source==='语法')
      if(local?.length===1)return {items:[{...row(local[0],body+mark,false),delayed:true}]}
    }
    if(!x)return {items:[]}
    return {items:[{...row({...x,text:x.text+mark,back:0},body+mark,false),delayed:true}]}
  }
  let match=W.lookup(left+right,left.length,0,mode==='auto'&&!id)
  // Expand the reference inventory only for complete learner clues. An exact
  // known spelling or a live core match always wins. No new space conversions.
  if(mode==='auto'&&!id&&globalThis.wortspurReference&&!match?.exact.length&&match?.items[0]?.source!=='搭配'){
    const key=left.match(/(?:^|[\s(【（「，、])([a-z]{3,36}|[\p{Script=Han}]{2,8})$/u)?.[1]
    if(key&&!/^(chengdu|timing|linse|beijing|waren|shanghai|damen)$/.test(key)&&
       (key.length>=5||W.englishHeads.has(key)||/^\p{Script=Han}/u.test(key))){
      const prefix=W.clausePrefix(left.slice(0,-key.length))
      const hits=W.referenceChoices(key,prefix)
        .filter(x=>x.e.py.includes(key)||x.e.zh.includes(key)||W.englishHeads.get(key)===x.e.word||
          W.singulars(key).some(s=>W.englishHeads.get(s)===x.e.word))
      if(hits.length){
        const items=hits.map(x=>({...row(x,key,false),delayed:true}))
        return {items,query:key}
      }
    }
  }
  if(globalThis.wortspurReference&&(id.startsWith('r:')||mode==='full'&&!id&&match?.items[0]?.source!=='搭配')){
    const q=left.match(/(?:^|[ \t(\n])([\p{L}-]{2,40})$/u)?.[1]
    if(q){
      const extra=W.referenceChoices(q,W.clausePrefix(left.slice(0,-q.length)),false,id)
      if(extra.length&&(id||!match?.exact.length||extra[0].source==='查词'&&q===match.query)){
        const items=extra.map(x=>row(x,q,false))
        if(!id&&match?.exact.length){
          const main=candidates(q,match.prefix,mode,id,match).items
          if(main[0]?.source==='语法'||main[0]?.source==='查词')return {items:main.concat(items)}
          return {items:items.concat(main)}
        }
        return {items}
      }
    }
  }
  // A memorized phrase can end in an editable noun. Inspect the noun at the
  // caret without consuming the preposition when its forms are expanded.
  if((mode==='full'||id) && match?.query.includes(' ')){
    const tail=left.match(/\b(?:der|die|das|dem|den|ein|eine|einem|einer|einen)\s+([\p{L}-]+)$/iu)
    if(tail && W.find(tail[1],true).some(x=>x.e.gender && (id?x.e.id===id:x.alias===tail[1])))
      match=W.lookup(left+right,left.length,tail[1].length)
  }
  if(!match){
    // Never fuzzy-match a suffix of a longer Unicode word (e.g. Häusern)
    // or the last fragment of a hyphenated name.
    const raw=left.match(/(?:^|[\s(【（「，、])([a-zA-Z]{4,28})$/u)?.[1]
    return (mode==='full'||id)&&raw?candidates(raw,left.slice(0,-raw.length),mode,id):{items:[]}
  }
  const {prefix,query}=match
  if(/[\p{L}\d_]/u.test(prefix.slice(-1)) && !/\p{Script=Han}/u.test(query))return {items:[]}
  return candidates(query,prefix,mode,id,match)
}
// A two- or three-letter fragment after a subject is often the beginning
// of a German verb. Avoid opening a new strip just for a prefix.
const chatStems=new Map()
for(const name of ['sein','haben','werden','kommen','gehen','können','müssen','wollen','brauchen','lernen','leben','arbeiten','sprechen','schreiben','warten']){
  const e=W.verbsByName.get(name)
  if(!e)continue
  const forms=W.conjugate(e)
  for(const [i,who] of ['ich','du','er','wir','ihr','sie','es'].entries()){
    const text=forms[i===6?2:i]
    for(let n=2;n<=3&&text.length>n;n++){
      const k=who+' '+text.slice(0,n)
      if(!chatStems.has(k))chatStems.set(k,{e,text,back:0,source:'德语',label:'动词 · '+who,why:who+' '+text+' · '+name})
    }
  }
}
function stemHint(prefix,q,hits){
  if(q.length<2||q.length>3||hits.some(x=>x.e.pos==='v'&&x.source!=='德语'))return
  const slot=prefix.match(/(?:^|[.!?,;，。！？])\s*(ich|du|er|wir|ihr|sie|es)\s+$/i)?.[1]?.toLowerCase()
  const best=slot&&chatStems.get(slot+' '+q)
  if(best)return row(best,q,true)
}
// An already correct German noun remains literal even when the forms
// table starts with an article. Only the chat panel owns this draft.
function chatTail(text,id){
  const data=inspect(text,'','full',id)
  const t=data.items[0]
  if(id||!t||t.text===t.query||t.source==='语法'||t.source==='搭配'||t.source==='接写')return data
  const q=t.query
  if(t.back&&t.source==='德语'&&W.cap(q)===t.head&&q!==t.head)return data
  const hits=W.find(q,true)
  const known=W.directMatch(q)||hits.some(x=>x.source==='德语'&&x.alias===q)
  const ascii=/[aou]e|ss/i.test(q)&&hits.some(x=>x.e.id===t.id&&/[äöüß]/i.test(x.alias))
  const ref=t.source==='参考'&&entry(t.id)
  const prefix=text.slice(0,-q.length)
  if(!prefix&&!hits.length&&/^[a-z]{2}$/i.test(q)){
    const first=data.items.find(x=>x.source==='德语'&&x.text.length===3&&W.fold(x.text).startsWith(W.fold(q))&&
      ['x','p'].includes(entry(x.id)?.pos))
    if(first)return {items:[first,...data.items.filter(x=>x!==first)]}
  }
  const best=!known&&t.source!=='中文'&&stemHint(prefix,q,hits)
  if(best)return {items:[best,...data.items.filter(x=>x.text!==best.text)]}
  const partial=!hits.length&&(t.source==='英语'||t.source==='拼音')&&prefix&&
    !W.nounSlot(prefix.trimEnd().toLowerCase().split(/\s+/).slice(-7))
  // A word in an English clause, or a possible loan adjective after a
  // German intensifier, can be intentional. Offer the translation second.
  const languageAmbiguous=t.source==='英语'&&(
    /\b(?:the|this|that|there|those|these|your|their|have|are|and|you|with|from|for|what|which|would|could)\s+(?:\S+\s+){0,3}$/i.test(prefix)||
    (entry(t.id)?.pos==='a'&&/\b(?:ganz|total|echt|ziemlich|richtig|einfach|wirklich|voll|super|extrem)\s+$/i.test(prefix)))
  const nameSlot=t.source==='拼音'&&hits.some(x=>x.source==='拼音')&&possibleName(prefix,q,entry(t.id))
  const uncertain=t.source.startsWith('近似')||partial||nameSlot||languageAmbiguous||W.closed.has(q.toLowerCase())||W.particles.has(q)||
    (t.source==='德语'&&(!ascii||/^([A-ZÄÖÜ]|\S+\s)/.test(q)&&prefix.trim()&&t.text.includes(' ')))||
    (ref&&!ref.py.includes(q)&&!ref.zh.includes(q)&&!W.englishHeads.has(q)&&
      !W.singulars(q).some(s=>W.englishHeads.has(s)))||(/^\p{Lu}/u.test(q)&&!known&&!ascii&&!/\s/.test(q))
  if(!known&&!uncertain)return data
  if(known&&t.source==='德语'&&W.filtered(W.lookup(text,text.length))?.items[0]?.text===t.text)return data
  const literal=known&&W.selection(q,prefix)?.items.find(x=>x.source==='查词')
  const keep=literal?row(literal,q,true):{id:'',text:q,form:q,query:q,back:0,label:'保留原文',why:'点其他候选才会改写',source:'原文'}
  return {items:[keep,...data.items.filter(x=>x.text!==q)]}
}
// Only the user's explicit panel draft is editable. Punctuation belongs to
// the draft, even when the final cue or an earlier article is replaced.
function draft(value,id){
  const suffix=value.match(/[.,!?]+$/)?.[0]||''
  if(!suffix){
    if(!id&&value.length<=72&&value.includes(' ')){
      const fix=W.syntax(value,'','')?.[0]
      if(fix)return {items:[row({...fix,back:0},value,false)]}
    }
    return chatTail(value,id)
  }
  const text=value.slice(0,-suffix.length)
  if(!id&&value.length<=72&&text.includes(' ')){
    const fixes=W.selection(value)?.items.filter(x=>x.source==='语法')
    if(fixes?.length)return {items:fixes.map(x=>row(x,value,false))}
  }
  const data=chatTail(text,id)
  return {items:data.items.filter(x=>!x.source.startsWith('近似')&&x.source!=='接写').map(x=>({...x,text:x.text.replace(/[.,!?]+$/,'')+suffix,query:x.query+suffix,space:false}))}
}
function next(id,session) {
  pendingQuiz=null
  if(id&&!book[id]){quiz=null;return {empty:true,stale:true,tip:'这个词已从词本移除'}}
  if(session==='start')round=[]
  round=id?[id]:round.filter(key=>book[key])
  if(!round.length&&session==='more'){quiz=null;return {empty:true,complete:true}}
  if(!round.length){
    round=ids().sort((a,b)=>book[a].due-book[b].due)
    if(session==='start'){
      const now=Date.now(),due=round.filter(key=>book[key].due<=now)
      round=(due.length?due:round).slice(0,5)
    }
  }
  const first=round.shift(), e=entry(first)
  if(!e || !book[first]) { quiz=null; return {empty:true,tip:'选过的词会出现在这里'} }
  const [context,task,answer,reason]=W.promptFor(e,book[first])
  quiz={id:first,answer,reason,stamp:book[first].updated}
  return {prompt:W.studyMeaning(e)+'  '+context,task,remaining:round.length,due:book[first].due<=Date.now()}
}
function check(text,reveal) {
  if(!quiz || book[quiz.id]?.updated!==quiz.stamp) return {stale:true,tip:'记录已更改，请换一题'}
  const {id,answer,reason}=quiz
  const diff=W.assess(text,answer)
  const ok=!diff && !reveal, prev=book[id]
  quiz=null
  if(diff && !reveal && W.alternative(entry(id),prev,text))
    return {ok:false,alternative:true,verdict:'另一种表达 · 不计错',why:'这次练习的是 '+W.nominative(entry(id))+'。',remaining:round.length}
  const saved=note(id,ok?'hit':'miss')
  const verdict=reveal?'看过答案':diff|| (book[id].late>prev.late?'间隔答对':'首次答对')
  const retry=ok?Math.round((book[id].due-book[id].updated)/W.day)+' 天后再试':'10 分钟后再试'
  return {...saved,ok,answer,verdict,why:reason,retry,remaining:round.length}
}
function command(op,a='',b='',c='',d='') {
  switch(op) {
    case 'about': return {count:W.entries.length,version:'0.4.1'}
    case 'load': return restore(a)
    case 'save': return {format:1,book}
    // The native store exchanges validated records only, never host text.
    case 'target':
      if(a==='help')undo=null
      pendingQuiz=a==='answer'?quiz:null
      return {id:a==='answer'?quiz?.id:a==='typed'?(!W.unsafe(c+b,d)&&W.directMatch(b)):(entry(b)?b:'')}
    case 'record': return book[a]?[a,book[a]]:null
    case 'records': return Object.entries(book)
    case 'reload': {
      try {
        const rows=JSON.parse(a), cleaned=rows.map(([id,r])=>[id,W.clean(id,r)])
        if(cleaned.some(([,r])=>!r))return {error:'record'}
        if(!b)for(const id of ids())delete book[id]
        else if(cleaned.some(([id])=>id!==b))return {error:'identity'}
        else if(!cleaned.length)delete book[b]
        for(const [id,r] of cleaned)book[id]=r
        return {count:cleaned.length}
      }catch{return {error:'record'}}
    }
    case 'busy':
      if(a==='answer')quiz=pendingQuiz
      if(a==='help')undo=null
      pendingQuiz=null
      return {busy:true,tip:'词本正忙 · 本次未保存'}
    case 'noop': return {}
    case 'list': return {items:ids().sort((x,y)=>book[y].updated-book[x].updated).map(id=>{
      const e=entry(id), r=book[id]
      return {id,...r,lemma:W.nominative(e),meaning:e.zh[0],tip:description(e),dueNow:r.due<=Date.now()}
    })}
    case 'forget': if(book[a]) { delete book[a];undo=quiz=null;round=[];return {dirty:true} } return {}
    case 'inspect': return inspect(a,b,c||'auto',d)
    case 'draft': return draft(a,b)
    case 'single': return {ok:a.endsWith(c)&&!W.unsafe(a,b)&&!/\p{L}$/u.test(a.slice(0,-c.length))}
    case 'selection': return {items:W.selection(a,b,c,d)?.items.map(x=>row(x,a,false))||[]}
    case 'suggest': return candidates(a,b,c||'compose',d)
    case 'help': return note(a,'help',b)
    case 'quizForm': {
      const e=entry(a)
      if(!e||e.pos==='x'&&!e.chunk)return ''
      const value=b.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()
      for(let hits=0;hits<6;hits++){
        const answer=W.promptFor(e,{hits})[2]
        if(answer.toLowerCase()===value)return answer
      }
      return ''
    }
    case 'observed': return entry(a)&&book[a]?note(a,'typed'):{}
    case 'direct': return {known:!W.unsafe(b+a,c)&&!!book[W.directMatch(a)]}
    case 'typed': return W.unsafe(b+a,c)?{}:note(W.directMatch(a),'typed')
    case 'undo': return unlearn(a)
    case 'review': return next(a,b)
    case 'size': return {count:ids().length}
    case 'answer': return check(a,b==='reveal')
    case 'cancel': quiz=undo=null;round=[];return {}
    default: throw Error('Unknown keyboard command')
  }
}
globalThis.wortspurCommand=command
globalThis.wortspurJSON=(...args)=>JSON.stringify(command(...args))
})(globalThis.Wortspur)
