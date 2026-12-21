;((W) => {
function fold(s){
  if(/^[a-z]+$/.test(s))return s
  if(!/^[\x00-\x7f]+$/.test(s))s=s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g,'').normalize('NFC')
  return s.toLowerCase().replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue').replaceAll('ß','ss').replace(/[\s'-]/g,'')
}
const dictionary=new Map(W.entries.map(e=>[e.id,e]))
// Hand-checked extra aliases use the existing noun IDs and inflections.
const englishHeads=new Map(('toothbrush:Zahnbürste toothpaste:Zahnpasta battery:Batterie refund:Rückerstattung '+
  'mailbox:Briefkasten blackout:Stromausfall insurance:Versicherung wardrobe:Kleiderschrank brush:Bürste '+
  'tap:Wasserhahn faucet:Wasserhahn scissors:Schere drawer:Schublade carpet:Teppich elevator:Fahrstuhl '+
  'department:Abteilung analysis:Analyse enquiry:Anfrage farm:Bauernhof cotton:Baumwolle description:Beschreibung '+
  'vehicle:Fahrzeug wallet:Geldbeutel voucher:Gutschein helicopter:Hubschrauber carrot:Karotte '+
  'headache:Kopfschmerz speaker:Lautsprecher coin:Münze pan:Pfanne quarter:Quartal tire:Reifen '+
  'snowflake:Schneeflocke stadium:Stadion dust:Staub sunglasses:Sonnenbrille vacuum:Staubsauger '+
  'lecture:Vorlesung warning:Warnung tool:Werkzeug probability:Wahrscheinlichkeit responsibility:Verantwortung '+
  'payment:Zahlung fence:Zaun sink:Waschbecken petrolstation:Tankstelle harddrive:Festplatte '+
  'harddisk:Festplatte languagecourse:Sprachkurs drivinglicence:Führerschein driverslicense:Führerschein').split(' ').map(x=>x.split(':')))
const singulars=q=>q.endsWith('s')&&!q.endsWith('ss')?
  [q.slice(0,-1),...(/(?:ch|sh|ss|x|z)es$/.test(q)?[q.slice(0,-2)]:q.endsWith('ies')?[q.slice(0,-3)+'y']:[])]:[]
// The optional Windows reference is separate from the ranked core. An
// explicit request can access up to six matching heads without a full scan.
function reference(key){
  return (globalThis.wortspurReference?.(key)||[]).map(([word,gender,plural,zh,py])=>({
    id:'r:'+word,pos:'n',word,gender,plural,zh:[zh],py:[py],forms:[],en:[''],reference:true
  }))
}
function resolve(id){
  return typeof id==='string'&&id.startsWith('r:')?reference('='+id.slice(2))[0]:dictionary.get(id)
}
function referenceChoices(query,prefix,selected=false,id=''){
  if(!globalThis.wortspurReference || !query || query.length>60 || unsafe(prefix+query))return []
  const raw=query.trim().replace(/[.,!?]+$/,'')
  const word=raw.replace(/^(?:der|die|das|den|dem|ein|eine|einen|einem|einer)\s+/i,'')
  if(!/^(?:\p{Script=Han}{2,8}|[\p{Script=Latin}-]{3,40})$/u.test(word))return []
  const key=fold(word)
  const alias=englishHeads.get(key)||singulars(key).map(x=>englishHeads.get(x)).find(Boolean)
  const hits=reference(alias?'='+alias:key)
  const items=[]
  for(const e of hits){
    if(id&&e.id!==id)continue
    const surface=word===e.word||word===e.plural
    const gloss=W.nominative(e)+' · '+e.zh[0]+(e.plural?' · die '+e.plural:'')
    let forms
    if(id)forms=W.expanded(e,prefix,selected)
    else if(surface)forms=[{e,source:'查词',label:word===e.word?'名词':'复数',text:query,why:gloss,back:0}]
    else if(word===raw){
      const fix=W.correction(e,prefix,word)
      forms=fix&&!selected?[fix]:W.options(e,prefix)
      if(alias&&e.plural&&!englishHeads.has(key)){
        const pl=forms.findIndex(x=>x.label.startsWith('复数'))
        if(pl>0)forms.unshift(...forms.splice(pl,1))
      }
    }
    else continue
    for(const item of forms){
      if(selected&&item.back)continue
      const text=item.source==='查词'?query:query.replace(raw,item.text)
      items.push({...item,text,source:item.source||'参考',label:'参考 · '+item.label,why:'参考词库 · '+item.why})
      if(!id&&hits.length>1)break
    }
  }
  return items
}
const bucket=key=>key.charCodeAt(0)>255?key[0]:key.slice(0,2)
// One indexing algorithm for live JS and the packed native dictionary. Use numeric
// references so the packed data holds each sense only once.
function buildIndex(){
  const groups=Object.create(null),direct=Object.create(null),multiKeys=new Set()
  for(const [i,e] of W.entries.entries()){
    const de=new Set([e.word,...e.forms,e.plural].filter(Boolean))
    if(e.pos==='n' && e.plural)de.add(W.nominal(e,2,2).slice(4))
    if(e.pos==='v')de.add(W.conjugate(e)[3])
    for(const v of de)(direct[v]??=[]).push(i)
    function add(alias,source){
      const key=fold(alias)
      if(source==='拼音'||/\s/.test(alias))multiKeys.add(key)
      ;(groups[bucket(key)]??=[]).push([key,alias,i,source])
    }
    for(const [source,terms] of Object.entries({拼音:e.py,中文:e.zh,英语:e.en,德语:de})){
      for(const alias of terms){
        add(alias,source)
        if(source==='拼音'&&alias.includes('v'))add(alias.replaceAll('v','ü'),source)
      }
    }
  }
  // A one-edit match keeps either the first or the last two letters.
  // Only a central transposition in a four-letter query can touch both.
  const tails=Object.create(null)
  for(const [i,id] of Object.keys(groups).entries()){
    for(const [key] of groups[id]){
      if(key.length<3||key.length>29||!/^[a-z]{2}$/.test(key.slice(-2)))continue
      const ids=tails[key.length+key.slice(-2)]??=[]
      if(ids.at(-1)!==i)ids.push(i)
    }
  }
  return {groups,direct,tails,multiKeys:[...multiKeys]}
}
const {groups,direct,tails,multiKeys}=W.tables||buildIndex()
const joins=new Set(multiKeys)
Object.setPrototypeOf(direct,null)
Object.setPrototypeOf(groups,null)
const groupIds=Object.keys(groups)
const rank=new Map(groupIds.map((id,i)=>[id,i]))
const recognizedAs=(word,e)=>direct[word]?.some(i=>W.entries[i]===e)
// A Chinese delimiter ends grammatical context, never the editable span.
// Compute indices in the original text, trim only the hint sent to the ranker.
const clausePrefix=s=>s.split(/[【】、，。；：！？「」『』（）《》“”]/u).at(-1)
function group(id){
  let rows=groups[id]
  if(!rows)return []
  if(typeof rows==='string')rows=JSON.parse(rows)
  if(Array.isArray(rows[0]))groups[id]=rows=rows.map(([key,alias,i,source])=>({key,alias,e:W.entries[i],source}))
  return rows
}
// Bound prefix search to a single initial pair, keeping editorial tie order.
function find(query,exactOnly=false,shortAuto=false) {
  const key=fold(query)
  if(!key)return []
  const multi=/\s/.test(query)
  // Most preceding words cannot be part of the cue. Reject an impossible
  // exact join without decoding its initial bucket. Keep spaced pinyin.
  if(multi&&exactOnly&&!joins.has(key))return []
  if(key.length===1 && !/\p{Script=Han}/u.test(key))exactOnly=true
  const rows=group(bucket(key))
  // Exact hits still use the original tie ordering. Non-matching short
  // automatic prefixes cannot survive filtered(), so avoid building their rows.
  if(shortAuto&&!rows.some(x=>x.key===key))return []
  const hits=new Map()
  for(const x of rows){
    const exact=x.key===key
    if(!exact && (exactOnly || !x.key.startsWith(key)))continue
    if(multi&&x.source!=='拼音'&&!/\s/.test(x.alias))continue
    const score=(exact?0:10+x.key.length-key.length)+(x.alias===query?0:0.3)
    if(!(hits.get(x.e.id)?.score<=score)) hits.set(x.e.id,{...x,score,exact})
  }
  return [...hits.values()].sort((a,b)=>a.score-b.score)
}
// Bound work to the caret, leave the right-hand text intact. Multiword cues must match fully.
function unsafe(left,right='') {
  return /(?:^|\s)\S*[@/\\_=:\d]\S*$|[\p{L}\d]\.[^\s.]+$/u.test(left) ||
         /^(?:[\p{L}\p{M}\d_@/\\=]|\.[\p{L}\d])/u.test(right)
}
function lookup(value,end,span=0,automatic=false) {
  const left=value.slice(Math.max(0,end-96),end)
  // Use the rest of an already supplied selection for agreement. No
  // additional characters are requested from a live host.
  const right=value.slice(end,end+72)
  const following=right.match(/^[ \t]+(du|ich|er|es|wir|ihr|sie)\b/i)?.[1]
  if(unsafe(left,value.slice(end,end+2))) return
  const tokens=left.match(/(?:[\p{Script=Latin}\p{M}'-]+[ \t]+){0,3}[\p{Script=Latin}\p{M}'-]+$|[\p{Script=Han}]{1,10}$/u)?.[0]
  if(!tokens) return
  let query=span?left.slice(-span):tokens
  while(query) {
    const next=/^\p{Script=Han}/u.test(query)?query.slice(1):query.replace(/^\S+\s*/,'')
    let hits=find(query,!span && !!next,automatic&&!next&&query.length<4&&/^[a-zA-ZäöüßÄÖÜ]+$/.test(query))
    if(!hits[0]?.exact&&/^[a-z]{3,28}s$/.test(query)){
      const more=singulars(query).flatMap(s=>find(s,true).filter(x=>x.source==='英语'&&x.e.plural&&s===x.alias)
        .map(x=>({...x,plural:true,alias:query})))
      if(more.length)hits=more
    }
    if(!hits.length&&query.endsWith('的'))hits=find(query.slice(0,-1),true).filter(x=>W.modifies(x.e))
    if(!hits.length&&next&&!/^\p{Script=Han}/u.test(query)&&!span){query=next;continue}
    const start=end-query.length
    const prefix=clausePrefix(value.slice(Math.max(0,start-96),start))
    if(!next||/^\p{Script=Han}/u.test(query)){
      const exact=hits.filter(x=>x.exact)
      const pair=(exact.length&&W.splitVerb(exact,prefix,right))||W.usage(query,prefix,right,exact)
      if(pair)return {query,start,end,prefix,exact,items:[pair],multi:false,delayed:false}
      // A short pinyin connective in an object slot may be the beginning of
      // a longer noun. Retain the literal cue and never grant Space to a prefix.
      if(query.length>=3&&query.length<=4&&exact.length&&exact.every(x=>x.source==='拼音'&&x.e.pos==='x')&&
         /(?:^|\s)(?:mit|aus|bei|ohne|für|vom|zum|im|am|einen?|einem|einer|der|die|das|den|dem)\s+$/i.test(prefix)){
        const nouns=hits.filter(x=>!x.exact&&x.source==='拼音'&&x.e.gender)
        if(nouns.length)hits=nouns
      }
    }
    if(hits.length) {
      // A literal adjective or function word has no standalone correction.
      // Preserve the exact match so a homographic reference cannot surface.
      if(automatic&&!next&&direct[query]?.every(i=>/^(?:x|a)$/.test(W.entries[i].pos)))
        return {query,start,end,prefix,exact:hits.filter(x=>x.exact),items:[]}
      // An exact cue keeps its alternatives. Prefix results are browsable by sense.
      const best=hits[0].exact?hits.filter(x=>x.exact):hits
      const prev=prefix.trimEnd().split(/\s+/).at(-1).toLowerCase()
      const clause=prefix.trimEnd().toLowerCase().split(/[.!?,\n]/).at(-1).trim().split(/\s+/).slice(-7)
      const subject=(!prefix.trim()||/^(wer|wie|wann|warum|wo|woher|wohin|wieso|was|weshalb|dann|morgen|heute|jetzt|danach)$/.test(prev))?following:''
      const wantsVerb=subject||clause.some(w=>W.modal.test(w))
      const nounSlot=best.length>1&&best[0].exact&&W.nounSlot(clause)
      function fit({e}) {
        const compatible=!!e.gender && W.options(e,'x ',true).some(x=>x.text.startsWith(prev+' '))
        const stem=prefix.trimEnd().toLowerCase().split(/\s+/).slice(-2)
        const common=stem.some(v=>({lese:'Buch',liest:'Buch',lesen:'Buch',trinke:'Wasser',trinkt:'Wasser',trinken:'Wasser'})[v]===e.word) ||
          (['ich','du','wir','ihr','er','sie'].includes(prev) && e.pos==='v')
        return Number(compatible)+Number(common)+(wantsVerb && e.pos==='v'?2:0)+(nounSlot&&e.pos==='n'?4:0)
      }
      if(best.length>1 && best[0].exact) best.sort((a,b)=>fit(b)-fit(a))
      const lists=best.slice(0,6).map(({e,source,exact,alias,plural})=>{
        const noun=W.modifies(e)&&right.match(/^[ \t]+(\p{Lu}[\p{L}-]*)/u)?.[1]
        const neighbor=noun&&direct[noun]?.length===1&&W.entries[direct[noun][0]]
        const list=W.options(e,prefix,false,subject,neighbor?.gender?{e:neighbor,noun}:null)
        if(source==='英语'&&exact&&e.pos==='n'&&e.plural&&(plural||/^(children|men|women|teeth|feet|mice|people|kids|books|friends|dogs|trains|shoes|teachers|houses|doctors|words|cars|noodles|cities|tickets|apples|potatoes|days|hours|years|minutes|photos)$/.test(alias))){
          const pl=list.findIndex(x=>x.label.startsWith('复数'))
          if(pl>0)list.unshift(...list.splice(pl,1))
        }
        if(source==='德语' && exact && e.pos==='n' && alias!==e.word && list[0].label!=='复数三格')
          list.unshift({e,text:alias,label:'复数',why:W.nominative(e)+'　·　复数 die '+e.plural,back:0})
        if(source==='德语' && exact && (e.pos==='a'||e.pos==='v')) {
          const i=list.findIndex(x=>x.text.toLowerCase()===alias.toLowerCase())
          if(i>0 && alias!==e.word) list.unshift(...list.splice(i,1))
        }
        return list.map(item=>({...item,source}))
      })
      const items=[]
      for(let i=0;i<5;i++) for(const list of lists) {
        const item=list[i]
        if(item && !items.some(x=>x.e===item.e && x.text===item.text) && items.length<6) items.push(item)
      }
      const exact=best[0].exact?best:[]
      const original=exact.find(x=>recognizedAs(query,x.e)) || exact[0]
      // Capitalized loans (Song, Computer) can be literal German nouns.
      const ambiguous=original&&((original.source==='英语'||original.source==='拼音')&&
        (/^\p{Lu}/u.test(query)||/^(?:man|paar|mobile|mobile[nmrs]|neue|alte)$/.test(query)))
      const fix=original && !ambiguous && W.correction(original.e,prefix,query,right)
      // A correction and a regular form can produce the very same edit. Offer
      // only the repair here. Explicit form browsing still shows the full table.
      // Keep German prefixes quiet even if an English cue for the same
      // entry won deduplication (find / finden). Explicit lookup stays immediate.
      const key=fold(query)
      const delayed=!original || original.plural || (original.source==='英语'||original.source==='拼音')&&
        (/^\p{Lu}|\s/u.test(query)||germanStarts.has(key)||group(bucket(key)).some(x=>x.source==='德语'&&x.key.startsWith(key)))
      return {query,start,end,prefix,exact,delayed,items:fix?[fix]:items.slice(0,Math.max(4,lists.length)),multi:!fix&&lists.length>1}
    }
    if(span || /^\p{Script=Han}/u.test(query)&&/[a-zA-ZäöüÄÖÜß]\s*$/.test(left.slice(0,-query.length)))return
    query=next
  }
}
// Resist false prompts on fluent German. The explicit lookup route always remains available.
const closed=new Set(('der die das den dem des ein eine einer eines einem einen kein keine keiner keinen keinem '+
  'meinen meinem meiner meines deine deinen deinem deiner euer eure ihrer ihren bei im ins am ans zum zur vom beim aufs '+
  'als an ab bis da darin dass denn doch durch für habe hat hatte hätte hast kann mit muss nach noch oder soll um vor '+
  'war waren wenn werde wird zu möchte möchtest möchten zuhause hause ohne damit diesem dieser diese jeder alle '+
  'mal eben bloß los sich etwas gern gerne gute guten guter gutes schöne schönes neuer neue nächsten nächste man wegen mitten ganz all paar '+
  'fand fandest fanden findet worden wurde wurden würden würde wäre wären hätte hätten kannte konnten ging gingen blieb kam kamen sah sahen stand standen zunächst '+
  'einmal zuletzt vielen dank halt noch ok usw bzw ja nein na nun bisschen viel immer erst gerade bitte weg hin her fort still tut tue tun').split(' '))
const germanStarts=new Set()
for(const word of closed)for(let i=4;i<word.length;i++)germanStarts.add(word.slice(0,i))
const particles=new Set(W.entries.filter(e=>e.pos==='v'&&e.forms[0].includes(' ')).map(e=>e.forms[0].split(' ')[1]))
function filtered(match) {
  if(!match)return
  const {query,prefix,items}=match
  if(items[0]?.source==='语法'||items[0]?.source==='搭配')return {...match,items:items.slice(0,1),multi:false}
  if(particles.has(query)&&prefix.trim())return
  if((closed.has(query.toLowerCase()) && !match.exact.some(x=>x.e.pos==='v'&&recognizedAs(query,x.e))) || query==='meinen' || query==='weg' || query==='USA')return
  const exact=match.exact
  // Capitalized German compounds, names and acronyms frequently collide
  // with foreign abbreviations. Keep deliberate lookup and ASCII spellings.
  if(/^\p{Lu}/u.test(query)&&!exact.some(x=>x.source==='德语'||x.alias===query||x.alias.toLowerCase()===query.toLowerCase()&&x.e.word===query))return
  const recognized=exact.find(x=>recognizedAs(query,x.e) || x.source==='德语' &&
      (x.alias===query || (x.e.pos!=='n' && W.cap(x.alias)===query) ||
       (x.e.pos==='x' && query.includes(' ') && x.alias.toLowerCase()===query.toLowerCase())))
  if(recognized){
    const e=recognized.e
    if(!e.gender&&e.pos!=='v')return
    const prev=prefix.trimEnd().toLowerCase().split(/\s+/).at(-1)
    const directSubject=/^(du|ich|wir|ihr|er|es|sie)$/.test(prev) &&
      !/\b(?:und|oder|sowie|als auch)\s+\S+\s*$/i.test(prefix)
    const choices=W.options(e,prefix)
    const form=choices[0]
    if(prev==='den'&&e.plural&&W.nominal(e,2,2)==='den '+query)return
    if(e.pos==='v'&&directSubject){
      if(W.agreesWith(query,prev))return
      if(prev==='es'&&(query===W.conjugate(e)[5]||query===e.forms[0]))return
      if(query==='sein'&&/^(?:er|es)$/.test(prev)&&prefix.trim().split(/\s+/).length>1)return
      if(prev==='ihr'&&/\b(?:zu|für|mit|nach|aus|gegen|von|bei|neben|unter|vor|hinter|über|an|auf|ohne|wegen|zwischen)\s+ihr\s*$/i.test(prefix))return
      if(prev==='wir'&&/\b(?:das|ein)\s+\p{Ll}+e[s]?\s+wir\s*$/iu.test(prefix))return
      // In subordinate clauses, an infinitive or participle can come before
      // the finite auxiliary. Waiting for it avoids rewriting a valid cluster.
      if((query===e.word||query===e.forms[4])&&
        /(?:^|[\s,])(?:weil|obwohl|ob|dass|wenn|bevor|damit|als|sobald|falls|nachdem|während|bis|seitdem|wann|warum|wo|wie|was|wer|den|dem|die|der|das|wieso|worauf)\s+(?:ich|du|er|sie|es|wir|ihr)\s*$/iu.test(prefix))return
      // Reported speech and past auxiliaries are common in non-teaching text.
      if(/^(er|sie|es)$/.test(prev)&&(query==='habe'||query==='werde'||
         (query===e.forms[0]&&/,\s*(?:er|sie|es)\s*$/i.test(prefix))))return
      if(query===e.forms[4]&&/\b(hatt(?:e|est|en|et)|hätt(?:e|est|en|et)|war(?:st|en|t)?|wär(?:e|est|en|et)|sei(?:en|t)?)\b/iu.test(prefix.split(/[.,!?\n]/).at(-1)))return
    }
    const nounEnding=e.gender && /^(dem|den|einem|einen|im|am|zum|vom)$/.test(prev) && form.text!==query
    if(nounEnding || (e.pos==='v' && directSubject && !choices.some(x=>
        x.label!=='原形'&&x.text===query) && form.text!==query))
        return {...match,items:[{...form,source:'德语'}],multi:false}
    return
  }
  if(!exact.length && (query.length<4 || !items.some(x=>x.source==='拼音'||x.source==='英语')))return
  if(!items.some(x=>x.text!==query||x.back))return
  return match
}
// Explicit lookups only. A missing, extra, swapped or mistaken letter is one edit.
function nearby(query) {
  const a=fold(query)
  if(a.length<4||a.length>28||!/^[a-z]+$/.test(a))return []
  function one(b){
    if(Math.abs(a.length-b.length)>1)return false
    let i=0
    while(i<a.length && a[i]===b[i])i++
    if(a.length!==b.length)return a.slice(i+(a.length>b.length?1:0))===b.slice(i+(b.length>a.length?1:0))
    return a.slice(i+1)===b.slice(i+1) ||
        (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
  }
  const seen=new Set(), hits=[]
  const first=a.slice(0,3)
  const viable=new Set()
  for(const len of [a.length-1,a.length,a.length+1])
    for(const i of tails[len+a.slice(-2)]||[])viable.add(i)
  viable.add(rank.get(a.slice(0,2)))
  if(a.length===4)viable.add(rank.get(a[0]+a[2]))
  viable.delete(undefined)
  for(const i of [...viable].sort((x,y)=>x-y)){
    const id=groupIds[i]
    // If the first letter differs, a single edit can only put one of
    // the first three typed letters in the second position.
    if(id[0]!==a[0] && (!id[1] || !first.includes(id[1])))continue
    for(const x of group(id)){
      if(!seen.has(x.e.id)&&one(x.key)){
        seen.add(x.e.id)
        hits.push(x)
        if(hits.length===4)return hits
      }
    }
  }
  return hits
}
function directMatch(word) {
  const ids=direct[word]
  if(ids?.length===1)return W.entries[ids[0]].id
  if(!ids&&globalThis.wortspurReference&&/^\p{Lu}[\p{Ll}-]{2,34}$/u.test(word)){
    const hits=reference(fold(word)).filter(e=>e.word===word||e.plural===word)
    if(hits.length===1)return hits[0].id
  }
}
// Use broader syntax only on request. These checks need the full opening
// phrase or an auxiliary. Never treat every initial noun as the subject.
function clauseFix(text,left){
  const fix=(e,from,to,why)=>({e,text:text.replace(from,to),form:to,source:'语法',label:'语法建议',why})
  const head=!left.trimEnd().split(/[.!?]/).at(-1).trim() &&
    text.match(/^(Der|Die|Das|Ein|Eine|(?:Mein|Dein|Sein|Ihr|Unser|Euer|Kein)e?) +(\p{Lu}[\p{L}-]+) +(\p{Ll}+)(?: +(\p{L}+))?/u)
  if(head){
    const [,det,word,verb,next]=head
    const noun=dictionary.get(directMatch(word)),v=dictionary.get(directMatch(verb))
    if(noun?.gender && v?.pos==='v' && !/^(ich|du|wir|ihr|er|sie|es|Sie)$/.test(next)){
      const forms=W.conjugate(v)
      const own=/^(Mein|Dein|Sein|Ihr|Unser|Euer|Kein)$/.test(det)
      if(own&&word===noun.plural&&word!==noun.word&&verb===forms[5]){
        const plural=det==='Euer'?'Eure':det+'e'
        return fix(noun,det,plural,word+' 是复数，'+det+' → '+plural+'。')
      }
      const singular=det.toLowerCase()===W.nominative(noun).split(' ')[0]||
        (noun.gender==='f'?/^(?:Eine|Meine|Deine|Seine|Ihre|Unsere|Keine)$/.test(det):own||det==='Ein')
      if(singular&&word===noun.word&&word!==noun.plural&&verb===forms[5]&&verb!==forms[2]&&
         /^(wohnen|arbeiten|schlafen|reisen|bleiben|kommen|gehen|wandern|lachen|warten|sitzen|weinen|fehlen|spielen|leben|tanzen|schwimmen|kosten|laufen)$/.test(v.word))
        return fix(v,verb,forms[2],word+' 是单数主语，'+v.word+' → '+forms[2]+'。')
    }
  }
  const ending=text.match(/(?:^|[ \t])(ge\p{Ll}+t)$/u)?.[1]
  if(!ending||direct[ending])return
  const aux=(left+text).split(/[.!?,\n]/).at(-1).match(/\b(bin|bist|ist|sind|seid|haben|hast|hat|habe|habt)\b/i)?.[1]
  if(!aux)return
  const sein=/^(bin|bist|ist|sind|seid)$/i.test(aux)
  const v=W.entries.find(e=>e.pos==='v'&&W.auxiliarySein.has(e.word)===sein&&
    /^ge.+en$/.test(e.forms[4])&&'ge'+e.word.replace(/en$/,'')+'t'===ending)
  if(v)return fix(v,ending,v.forms[4],v.word+' 的第二分词是 '+v.forms[4]+'。')
}
// An explicit selection is also the maximum edit range. German readings precede
// pinyin homographs. Showing a meaning must never require replacing a word.
function selection(query,left='',right='',id='') {
  left=left.slice(-96)
  if(!query||query.length>72)return
  const wrap=query.match(/^([ \t]*([【「『（《“]))([^【】「」『』（）《》“”\n]+)(([】」』）》”])[、，。！？]*[ \t]*)$/u)
  if(wrap&&'【「『（《“'.indexOf(wrap[2])==='】」』）》”'.indexOf(wrap[5])){
    const inner=selection(wrap[3],left+wrap[1],wrap[4]+right,id)
    if(inner)return {...inner,query,items:inner.items.map(x=>({...x,text:wrap[1]+x.text+wrap[4],form:x.form||x.text}))}
    return
  }
  if(unsafe(left+query,right)||!/^[\p{Script=Latin}\p{Script=Han}\p{M} \t'.,?!-]+$/u.test(W.clockShape(query))||
     /[\p{L}\d_@/\\]$/u.test(left)&&/^\p{L}/u.test(query))return
  left=clausePrefix(left)
  const raw=query.trim(), text=raw.replace(/[.,?!]+$/,'')
  if(!text)return
  const at=query.indexOf(raw), head=query.slice(0,at), suffix=query.slice(at+text.length)
  const exact=q=>find(q,true).filter(x=>x.alias.toLowerCase()===q.toLowerCase() &&
      (x.source==='德语'||recognizedAs(x.alias,x.e)))
  const phrase=exact(raw)
  const article=text.match(/^(?:der|den|dem|die|das|ein|einen|einem|eine|einer)\s+(\S+)$/i)
  const german=phrase.length?phrase:exact(article?article[1]:text)
  if(!article){
    for(const x of W.inflected(text))if(!german.some(a=>a.e===x.e))german.push(x)
  }
  const contextText=left+head+text+suffix+right.slice(0,14)
  const match=lookup(contextText,left.length+at+text.length)
  const named=/^\p{Lu}/u.test(article?article[1]:text)
  const extra=(id.startsWith('r:')||!id&&(named||!german.length&&!match?.exact.length))?
    referenceChoices(query,left,true,id):[]
  if(extra.length&&(id||!german.length&&(!match?.exact.length||extra[0].source==='查词')))
    return {query,prefix:left,items:extra,selected:true}
  const items=[]
  const put=(item,result)=>items.push({...item,text:result,back:0})
  const inflect=id&&dictionary.get(id)
  if(inflect){
    if(!german.length && match?.query!==text)return
    const context=/^\p{Ll}/u.test(text)&&!(left+head).trim()?'x ':left+head
    for(const x of W.expanded(inflect,context,true))put(x,head+x.text+suffix)
  } else {
    // Resolve clause order before local edits. A reordered sentence is never
    // evidence that the user had to look up a particular word.
    if(!german.length)for(const x of W.syntax(text,left,right,suffix)||[])put(x,head+x.text+suffix)
    // Check each word ending. Each choice makes one reviewable change.
    // The rest of the selection (including punctuation) must remain byte-for-byte intact.
    for(const token of text.matchAll(/[\p{Script=Latin}\p{Script=Han}\p{M}'-]+/gu)){
      const end=token.index+token[0].length
      const m=end===text.length?match:lookup(contextText,left.length+at+end)
      const fix=filtered(m)?.items[0]
      if(!fix || (fix.source!=='语法' && (fix.source!=='德语' ||
          !m.exact.some(x=>x.e===fix.e&&x.alias===m.query))))continue
      const start=end-m.query.length-fix.back
      if(start<0)continue
      const result=head+text.slice(0,start)+fix.text+text.slice(end)+suffix
      if(!items.some(x=>x.text===result))put({...fix,source:'语法',form:fix.text},result)
    }
    if(!german.length){
      const x=clauseFix(text,left)
      if(x&&!items.some(a=>a.text===head+x.text+suffix))put(x,head+x.text+suffix)
    }
    for(const {e,alias,label} of german) {
      const base=W.nominative(e)
      const tag=label||W.readingLabel(e,alias)
      const plural=e.plural?' · die '+e.plural:''
      put({e,label:tag,source:'查词',why:base+' · '+e.zh[0]+plural},query)
    }
    if(named)items.push(...extra.filter(x=>x.source==='查词'))
    if(!items.length){
      const choices=match?.query===text?match.items:/\s/.test(text)?[]:
        nearby(text).map(x=>({...W.options(x.e,left)[0],source:'近似 '+x.alias}))
      for(const x of choices)if(!x.back)put(x,head+x.text+suffix)
    }
  }
  if(items.length)return {query,prefix:left,items,multi:items.length>1,selected:true}
}
Object.assign(W,{buildIndex,lookup,find,dictionary,directMatch,fold,filtered,nearby,unsafe,selection,reference,resolve,referenceChoices,clausePrefix,englishHeads,singulars,closed,particles})
})(globalThis.Wortspur)
