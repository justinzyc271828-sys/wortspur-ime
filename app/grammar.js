// Ranked suggestions, never automatic corrections. Only the selected span changes.
;((W) => {
const articles = {
  m:['der','den','dem','ein','einen','einem'],
  f:['die','die','der','eine','eine','einer'],
  n:['das','das','dem','ein','ein','einem']
}
const cases = ['一格','四格','三格']
const weakNouns=new Set('Bär Hase Mensch Patient Junge Student Kollege Kunde Nachbar Gedanke Buchstabe Name Vorname Nachname Geldautomat Fahrkartenautomat Benutzername'.split(' '))
const bareMass=new Set('Kaffee Tee Schwarztee Grüntee Pfefferminztee Wasser Milch Hafermilch Bier Saft Wein Reis Brot Gemüse Obst Zucker Salz Geld Fleisch Musik Fußball Sport Butter Käse Öl'.split(' '))
const auxiliarySein=new Set('fahren gehen kommen bleiben fliegen reisen laufen rennen schwimmen wandern fallen steigen starten landen folgen wachsen passieren werden sein aufstehen umsteigen einsteigen aussteigen ankommen zurückkommen mitkommen umziehen einziehen begegnen losfahren abfahren einschlafen aufwachen'.split(' '))
const modal=/^(kann|kannst|könnt|können|will|willst|wollen|wollt|muss|musst|müssen|müsst|dürfen|darf|darfst|dürft|soll|sollst|sollen|sollt|möchte|möchtest|möchten|möchtet|werde|wirst|wird|werden|werdet)$/
const recipient=/^(schreib(?:e|st|t|en)|geb(?:e|t|en)|gib(?:st|t)|sag(?:e|st|t|en)|zeig(?:e|st|t|en)|schick(?:e|st|t|en)|erzähl(?:e|st|t|en)|bring(?:e|st|t|en)|schenk(?:e|st|t|en)|erklär(?:e|st|t|en))$/
const oblique=(e,c)=>c && weakNouns.has(e.word)?e.plural:c===2&&e.word==='Herz'?'Herzen':e.word
const people = ['ich','du','er / sie / es','wir','ihr','sie / Sie']
const labels = {n:'名词',v:'动词',a:'形容词 / 副词',p:'人称代词',x:'常用表达'}
const nominative = e => e.gender ? articles[e.gender][0]+' '+e.word : e.word
const datPlural = e => e.plural + (/[nsa]$/.test(e.plural) ? '' : 'n')
const cap = s => s.charAt(0).toUpperCase()+s.slice(1)
const contractions = {'in dem':'im','in das':'ins','an dem':'am','an das':'ans','zu dem':'zum','zu der':'zur','bei dem':'beim','von dem':'vom'}
const choice = (text,label,why='',back=0) => ({text,label,why,back})
function nominal(e,c,kind=0) {
  const a = kind === 2 ? (c === 2 ? 'den' : 'die') : articles[e.gender][c+3*kind]
  return a+' '+(kind !== 2 ? oblique(e,c) : c === 2 ? datPlural(e) : e.plural)
}
const datPrep=/^(mit|bei|aus|zu|von|nach|seit|gegenüber)$/
const objects=new Map()
// Polite requests can stand on their own. Other modals need a visible
// transitive infinitive before assigning a direct object.
const requestVerb=/^(?:möchte|hätte|moechte|haette)(?:st|t|n)?$/
function requestsObject(role,after,e){
  if(!role.subject||!role.word)return false
  const next=after.match(/^[ \t]+(\p{Ll}+)/u)?.[1]
  if(next&&infinitives.has(next))return modalClue(role.word)&&(accVerbs.includes(next)||
    chunksByNoun.get(e.word.toLowerCase())?.some(x=>x.chunk.verb===next))
  // An adjunct can intervene between the predicate noun and the infinitive.
  // "ein guter Freund für dich sein" keeps the nominative.
  if(next==='zu'||next==='als'||/^[^.!?,;:\n]*[ \t](?:bleiben|werden|sein)(?=[ \t,.!?;:]|$)/.test(after))return false
  return requestVerb.test(role.word)
}
const adjStems=new Set(['nächst','erst','letzt','zweit','dritt','ander','eigen','gleich','ganz','einzig'])
const colors=new Set('rot blau grün gelb weiß schwarz grau braun'.split(' '))
const modifies=e=>e.pos==='a'&&e.word!=='gern'||e.pos==='x'&&colors.has(e.word)
function adjectiveStem(e){
  return ({teuer:'teur',dunkel:'dunkl',hoch:'hoh',sauer:'saur'})[e.word]||e.word
}
const accVerbs=('kaufen brauchen trinken bestellen lesen suchen nehmen essen sehen haben mögen lieben treffen kennen verstehen besuchen finden fragen hören '+
  'benötigen buchen reservieren mieten bezahlen benutzen wechseln öffnen schließen tragen kochen verpassen schreiben bringen zeigen geben schicken senden schenken verkaufen bekommen erhalten reparieren vergessen verlieren lernen üben vorbereiten beantragen überprüfen organisieren planen').split(' ')
const persons=/^(ich|du|er|sie|es|wir|ihr)$/
const adverb=/^(?:heute|gestern|morgen|übermorgen|bald|endlich|schon|mal|noch|nur|gar|nicht|auch|doch|bitte|hier|dort|gleich|gerne?|immer|oft|selten|jetzt|später|zuerst|wieder|selbst|manchmal|dringend|kurz|zusammen|unbedingt|wirklich|gerade|täglich|abends|morgens|meistens|normalerweise|leider|dann|danach|sofort|direkt|besser|vielleicht|schnell|lieber|einmal|meist|wohl|weiter|erst|genug|eben|bereits|wahrscheinlich|bestimmt|nochmal|niemals|bisher|regelmäßig|jedenfalls)$/
const dativePronoun=/^(mir|dir|ihm|ihnen|uns|euch)$/
const functionWord=/^(der|die|das|den|dem|ein|eine|einen|einem|einer|mein|meine|sein|seine|dein|deine|ihr|ihre|unsere|unser|dieser|diese|dieses)$/
const placePrep=/^(in|an|auf|unter|über|vor|hinter|neben|zwischen)$/
const eventTime=/^(tag|morgen|abend|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|woche|monat|jahr|wochenende|nachmittag|vormittag|nacht)$/
const finite=new Map(), verbsByName=new Map(), chunksByCue=new Map(), chunksByNoun=new Map(), heads=new Map()
const infinitives=new Set()
function registerForms(e,forms,past=false){
  for(const form of new Set(forms)){
    const key=form.split(' ')[0]
    const group=finite.get(key)||[]
    if(!group.some(v=>v.e===e))group.push({e,forms,past})
    finite.set(key,group)
  }
}
const pastBases=new Map(('sein:war haben:hatte werden:wurde können:konnte dürfen:durfte müssen:musste sollen:sollte wollen:wollte mögen:mochte '+
  'kommen:kam gehen:ging fahren:fuhr bleiben:blieb schlafen:schlief sprechen:sprach schreiben:schrieb finden:fand lesen:las trinken:trank '+
  'sehen:sah geben:gab essen:aß wissen:wusste denken:dachte nehmen:nahm treffen:traf helfen:half sitzen:saß stehen:stand laufen:lief '+
  'bringen:brachte verlieren:verlor verstehen:verstand erhalten:erhielt lassen:ließ tragen:trug beginnen:begann').split(' ').map(x=>x.split(':')))
function preterite(e){
  const word=e.word
  const base=pastBases.get(word)
  const stem=word.replace(/en$/,'')
  const first=base||(!e.forms[0].includes(' ')&&word.endsWith('en')&&[stem+'t',stem+'et','ge'+stem+'t','ge'+stem+'et'].includes(e.forms[4])?e.forms[4].slice(-2)==='et'&&/[dt]$/.test(stem)?stem+'ete':stem+'te':'')
  if(!first)return
  const pl=first+(/e$/.test(first)?'n':'en')
  return [first,first+(/[stßdz]$/.test(first)?'est':'st'),first,pl,first+(/[dt]$/.test(first)?'et':'t'),pl]
}
for(const e of W.entries) {
  if(e.chunk)for(const cue of e.chunk.cues){
    if(!chunksByCue.has(cue))chunksByCue.set(cue,[])
    chunksByCue.get(cue).push(e)
  }
  if(e.chunk){
    const k=e.chunk.noun.toLowerCase()
    if(!chunksByNoun.has(k))chunksByNoun.set(k,[])
    chunksByNoun.get(k).push(e)
  }
  if(e.gender||e.pos==='a'||e.pos==='x')heads.set(e.word,e)
  if(modifies(e))adjStems.add(adjectiveStem(e))
  if(e.pos!=='v') continue
  verbsByName.set(e.word,e)
  const present=conjugate(e),past=preterite(e)
  infinitives.add(e.word)
  registerForms(e,present)
  const subjunctive=({mögen:'möchte',haben:'hätte',sein:'wäre',werden:'würde',können:'könnte',müssen:'müsste',dürfen:'dürfte'})[e.word]
  if(subjunctive)registerForms(e,['','st','','n','t','n'].map(s=>subjunctive+s))
  if(past)registerForms(e,past,true)
  const c=['helfen','antworten','danken','gehören','gefallen','folgen','vertrauen','fehlen','zuhören','gratulieren','begegnen','widersprechen','zustimmen'].includes(e.word)?2:accVerbs.includes(e.word)?1:0
  if(c) for(const v of [e.word,...present,...(past||[])]) objects.set(v,c)
}
// A case cue must belong to this clause. Skip an inverted subject, particles,
// time phrases and complete prepositional adjuncts, never an unfinished noun phrase.
function predicate(words,original){
  for(let i=words.length-1;i>=0;i--){
    const w=words[i]
    if(adverb.test(w)||dativePronoun.test(w))continue
    if(eventTime.test(w)&&/^(jeden|jede|jedes|letzten|dieses|diese|diesen|nächsten|nächste)$/.test(words[i-1])){i--;continue}
    if(i>0&&/^(im|am|beim|vom|nach|seit|zur|zum|in|aus|bei|vor)$/.test(words[i-1])){i--;continue}
    if(i>1&&functionWord.test(words[i-1])&&/^(?:auf|nach|an|in|aus|bei|vor|seit|mit|von|zu|für)$/.test(words[i-2])){i-=2;continue}
    if(i>0&&functionWord.test(words[i-1])&&/^(?:frau|mann|kind|mutter|vater|bruder|schwester|sohn|tochter|freund|freundin|eltern|kinder)$/.test(w)&&finite.has(words[i-2])){i--;continue}
    if(i>=2&&/^(meiner|meinem|deiner|deinem|seiner|seinem|ihrer|ihrem|dem|der)$/.test(words[i-1])&&recipient.test(words[i-2])){i--;continue}
    if((persons.test(w)||original&&/^\p{Lu}\p{Ll}+$/u.test(original[i]))&&(finite.has(words[i-1])||requestVerb.test(words[i-1])))continue
    if(finite.has(w)||modal.test(w)||requestVerb.test(w))return {word:w,subject:persons.test(words[i-1])||persons.test(words[i+1])}
    break
  }
  return {}
}
function nounSlot(words){
  const prev=words.at(-1)
  if(functionWord.test(prev)||/^(zum|zur|im|am|ins|ans|vom|beim|für|ohne|durch|gegen)$/.test(prev)||
     datPrep.test(prev)||placePrep.test(prev))return true
  if(functionWord.test(words.at(-2))&&/e[nmrs]?$/.test(prev))return true
  const {word}=predicate(words)
  return objects.has(word)&&!modal.test(word)
}
// A governed object and a location can use the same preposition. For a
// physical place allow both cases, including after a verb such as warten.
const locations=new Set('Bahnsteig Gleis Platz Straße Brücke Bank Markt Parkplatz Spielplatz Weg Boden Tisch Stuhl Sofa Terrasse Insel Berg Autobahn Hof Haltestelle Flur Balkon Campus Toilette Bahnhof Treppe'.split(' '))
const placeReading=(e,tail)=>locations.has(e.word)&&placePrep.test(tail.split(' ').at(-1))
const statePairs=new Map([['Hunger','hungrig'],['Durst','durstig'],['Erkältung','erkältet'],['Verspätung','zu spät']])
const have=/^(?:habe|hast|hat|haben|habt|hatte(?:st|n|t)?)$/
const be=/^(?:bin|bist|ist|sind|seid|war|warst|wart|waren)$/
const clitic=/^(?:mich|dich|sich|uns|euch)$/
const modalClue=w=>modal.test(w)||/^(?:würde|könnte|sollte|möchte|müsste|wuerde|koennte|moechte|muesste)(?:st|n|t)?$/.test(w)
function continuation(left){
  if(!left.endsWith(' ')||left.endsWith('  '))return []
  const clause=left.slice(-96,-1)
  const key=clause.slice(clause.lastIndexOf(' ')+1).toLowerCase()
  const group=chunksByNoun.get(key)
  if(!group)return []
  const words=clause.split(/[.!?,;:\n【】、，。；：！？]/).at(-1).trim().toLowerCase().split(' ')
  const at=words.findIndex(modalClue)
  if(at<0||at>3||words.length-at>9||!persons.test(words[at-1])&&!persons.test(words[at+1]))return []
  // A noun after a preposition may be an adjunct, not the object.
  if(words.slice(at+1,-1).some(w=>/^(?:an|am|um|für|mit|zum|zur|über|im|in|nach|aus|auf|wegen|vor|bei|von|ohne|durch|und|oder|aber|zu|nicht|wenn|ob|dass)$/.test(w)||modalClue(w)))return []
  const det=words.at(-2), e=group[0], noun=heads.get(e.chunk.noun)
  if(e.word.split(' ').length===3&&(!noun?.gender||![articles[noun.gender][1],articles[noun.gender][4]].includes(det)&&
     !/^(?:mein|dein|sein|ihr|unser|eur)(?:e|en)?$/.test(det)))return []
  return group.map(e=>({...choice(' '+e.chunk.verb,'常用搭配',e.word),form:e.chunk.verb,e,source:'接写'}))
}
// Return one completion only within the current clause. This is a separate
// candidate, never an automatic edit of a word the writer already supplied.
function usage(query,prefix,right,exact) {
  const chunks=chunksByCue.get(query)
  if(!prefix||!chunks&&!exact.some(x=>statePairs.has(x.e.word)||x.e.forms[0]?.includes(' '))&&
    !/^(报名|注册|登记|baoming|zhuce|dengji|register)$/.test(query))return
  if(exact.some(x=>x.source==='德语'&&x.alias===query))return
  const original=prefix.trimEnd().split(/[.!?,;:\n]/).at(-1).trim().split(/\s+/).slice(-11)
  const words=original.map(w=>w.toLowerCase())
  if(!words.length)return
  let j=words.findLastIndex(w=>/^(?:aber|und|oder|sondern|denn|weil|dass|wenn|ob)$/.test(w))
  if(j>=0){words.splice(0,j+1);original.splice(0,j+1)}
  const at=words.findIndex((w,i)=>(i===0||/^\p{Ll}/u.test(original[i]))&&(finite.has(w)||modalClue(w)))
  if(at<0)return
  const v=words[at],last=words.at(-1)
  const suggest=(e,text,why,label='常用搭配')=>({...choice(text,label,why),e,source:'搭配'})
  if(chunks&&(modalClue(v)||have.test(v))){
    const item=chunks.find(e=>{
      const {noun}=e.chunk,n=heads.get(noun)
      return last===noun.toLowerCase()||last===n?.plural?.toLowerCase()
    })
    if(item){
      const {verb}=item.chunk
      const result=have.test(v)?verbsByName.get(verb).forms[4]:verb
      return suggest(item,result,item.word+' · '+(result===verb?'这里用动词原形':'完成时用 '+result))
    }
  }
  if((be.test(v)||have.test(v))&&words.slice(at+1).every(w=>adverb.test(w)||persons.test(w)||/^(?:sehr|etwas|ziemlich|total)$/.test(w))){
    for(const {e} of exact){
      const adj=statePairs.get(e.word)
      if(!adj)continue
      const why=e.word==='Verspätung'?'zu spät sein · Verspätung haben':
        (e.word==='Erkältung'?'eine ':'')+e.word+' haben · '+adj+' sein'
      if(be.test(v))return suggest(heads.get(adj),adj,why)
      if(e.word==='Erkältung')return suggest(e,'eine Erkältung',why)
      return suggest(e,e.word,why)
    }
  }
  if(modalClue(v)&&clitic.test(last)&&/^(报名|注册|登记|baoming|zhuce|dengji|register)$/.test(query))
    return suggest(verbsByName.get('anmelden'),'anmelden','sich anmelden · 已有 '+last+'，只需填动词。')
  for(const {e} of exact){
    if(e.pos!=='v'||!e.forms[0].includes(' '))continue
    const particle=e.forms[0].split(' ')[1]
    if(finite.get(v)?.some(x=>x.e===e)&&last!==particle&&!words.slice(at+1).includes(particle)&&
       !words.slice(at+1).some((w,i)=>finite.has(w)&&!adverb.test(w)&&/^\p{Ll}/u.test(original[at+i+1])))
      return suggest(e,particle,e.word+' · '+v+' … '+particle+'，句末补上前缀。','可分动词')
  }
}
// Preserve an existing particle after the caret. A visible person object also
// distinguishes jemanden anrufen from mit jemandem telefonieren.
function splitVerb(exact,prefix,right){
  if(!right||!/^ +\p{L}/u.test(right))return
  const prev=prefix.trimEnd().split(/\s+/).at(-1)?.toLowerCase()
  if(!persons.test(prev)||prev==='sie')return
  for(const {e} of exact){
    if(e.pos!=='v'||!e.forms[0].includes(' '))continue
    const [stem,particle]=conjugate(e)[personId[prev]].split(' ')
    if(right.trim().replace(/[.!?,]$/,'').split(/\s+/).at(-1)===particle||
        e.word==='anrufen'&&/^ (?:dich|ihn|sie|euch|meine[nr]? \p{Lu}\p{Ll}+)/u.test(right))
      return {...choice(stem,'可分动词',e.word+' · '+stem+' … '+particle+'，前缀放在句末。'),e,source:'搭配'}
  }
}
// Preserve an alternative finite reading before offering to change a word
// that is also a participle, e.g. "gehört" (gehören / hören).
function agreesWith(word,subject){
  const ids=subject==='sie'?[2,5]:[personId[subject]]
  return finite.get(word)?.some(v=>ids.some(i=>v.forms[i]===word))
}
function fixedPrep(tail) {
  const words=tail.split(' '),prep=words.pop()
  if(!placePrep.test(prep))return
  const patterns={auf:/^(wart(?:e|est|et|en|ete|eten)|hoff(?:e|st|t|en))$/,an:/^denk(?:e|st|t|en)$/,über:/^(sprech(?:e|t|en)|sprich(?:st|t)|red(?:e|est|et|en))$/}
  const v=patterns[prep]&&words.slice(-8).findLast(w=>patterns[prep].test(w))
  if(v)return finite.get(v)?.[0].e.word+' '+prep
}
function governed(tail,personal=false,original) {
  const prev=tail.split(' ').at(-1)
  if(datPrep.test(prev)) return [2,prev+' 接三格。']
  if(/^(für|ohne|durch|um|gegen)$/.test(prev)) return [1,prev+' 接四格。']
  if(placePrep.test(prev)){
    const pair=fixedPrep(tail)
    return pair?[1,pair+' 这里接四格。']:[0,'位置用三格，目标用四格。']
  }
  const role=predicate(tail.split(' '),original)
  const v=role.word||prev
  // With experiencer verbs, the missing thing can itself be the subject:
  // "Mir fehlen drei Eier" vs "Die Eier fehlen meinem Bruder".
  if(!role.subject&&/^(?:fehl|gehör|gefall)(?:t|en|te|ten)$|^gefällt$/.test(v)&&
      !/^(?:der|die|das|ein|eine|meine?) \S+ \S+/.test(tail))return [0,'如果这里是主语，用一格。']
  if(personal && recipient.test(v))return [2,'如果是动作的接收人，用三格。']
  if(objects.get(v)===2) return [2,v+' 的对象用三格。']
  if(objects.get(v)===1 || recipient.test(v) || requestVerb.test(v) || /^würde(?:n|st|t)?$/.test(v))
    return [1,'直接宾语用四格。',true]
  return [0,'默认给出一格，可展开其他格。']
}
function nouns(e,prefix) {
  const determinant=/^(der|den|dem|das|die|ein|eine|einen|einem|einer|im|ins|am|ans|zum|zur|vom|beim|(?:mein|dein|sein|ihr|unser|euer|eur|kein|jed)(?:e|en|em|er|es)?)$/
  const original=prefix.trimEnd().split(/[.!?,;:\n]/).at(-1).trim().split(/\s+/).slice(-14)
  const words=original.map(x=>x.toLowerCase())
  if(words.length>1 && determinant.test(words.at(-2)) && /e[nmrs]?$/.test(words.at(-1)) && adjStems.has(words.at(-1).replace(/e[nmrs]?$/,'')))words.pop()
  const tail=words.join(' '), prev=words.at(-1)
  const base = nominative(e)
  const noArt = choice(e.word,'只填名词',base + (e.plural ? '　·　复数 die '+e.plural : '　·　这里仅列单数'))
  const invertedIhr=prev==='ihr'&&finite.get(words.at(-2))?.some(v=>v.forms[4].split(' ')[0]===words.at(-2))&&
    !persons.test(words.at(-3))
  if(determinant.test(prev)&&!invertedIhr) {
    const [prior]=governed(tail.slice(0,-prev.length).trimEnd())
    const pl = e.plural && /en$/.test(prev) && prior===2
    const single=oblique(e,prior||(/^(dem|den|einem|einen|im|am|beim|vom|zum)$/.test(prev)?2:0))
    const opts = [single===e.word?noArt:choice(single,'只填名词',base+' → '+single+'，冠词已经写好。')]
    if (e.plural) opts.push(choice(pl ? datPlural(e) : e.plural,pl?'复数三格':'复数','前文已有冠词，注意数和格。'))
    return pl || prev==='die' && (e.word==='Hausaufgabe'||e.gender!=='f') ? opts.reverse() : opts
  }
  if(e.plural && (/^(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|viele|einige|mehrere|\d{2,}|[2-9])$/.test(prev)
     || (e.word==='Nudel' && /\b(koch\w*|ess\w*|isst|bestell\w*)\b/.test(tail)))){
    const dative=governed(words.slice(0,-1).join(' '))[0]===2
    return [choice(dative?datPlural(e):e.plural,dative?'复数三格':'复数',base+' · die '+e.plural),noArt]
  }
  if(/^(?:glas|gläser|tasse|tassen|flasche|flaschen|liter|kilo|kilogramm|gramm|stück|scheibe|scheiben|packung|packungen|portion|portionen|dose|dosen|becher|schüssel|schüsseln|kanne|kannen)$/.test(prev)&&bareMass.has(e.word))return [noArt]
  const [c,why,object]=placeReading(e,tail)?[0]:governed(tail,false,original)
  const two = !c && /^(in|an|auf|unter|über|vor|hinter|neben|zwischen)$/.test(prev)
  function make(c,k,tag,rule) {
    const form = nominal(e,c,k)
    const pair = prev+' '+form.split(' ')[0]
    const short = contractions[pair]
    const back = short ? prefix.match(/\S+\s*$/)[0] : ''
    const head = /^[A-Z]/.test(back) ? cap(short) : short
    const text = short ? head+' '+form.split(' ')[1] : form
    const why = rule+' '+base+' → '+form+(short ? '，'+pair+' 缩写为 '+short : '')+'。'
    return choice(text,tag,why,back.length)
  }
  if (two) {
    const place=make(2,0,'位置 · 三格','表示所在位置时用三格。')
    const destination=make(1,0,'目标 · 四格','表示到达的目标时用四格。')
    // Rank a visit to a venue differently from walking within an area.
    // Both readings remain available. Never treat motion as a correction.
    if(/\b(?:geh(?:e|st|t|en)|fahr(?:e|en|t)|fähr(?:st|t)) (?:jetzt |heute |morgen )?in$/.test(tail)&&
       /^(Bibliothek|Kino|Schule|Büro|Theater|Restaurant|Café|Apotheke|Supermarkt|Museum|Krankenhaus|Praxis|Bäckerei|Bank)$/.test(e.word))
      return [destination,place,noArt]
    // Motion can describe either a destination or an activity inside a place.
    return [place,destination,noArt]
  }
  const definite = make(c,0,'特指 · '+cases[c],why)
  const indefinite = make(c,1,'泛指 · '+cases[c],why)
  const options = object ? [indefinite,definite] : [definite,indefinite]
  if(invertedIhr)options.splice(1,0,noArt)
  if (e.plural) options.push(make(c,2,'复数 · '+cases[c],why))
  const mass=bareMass.has(e.word) && !two && (object||/^(?:ist|war|gibt)$/.test(predicate(words).word))
  const bare = (mass && (/\b(?:jeden|jede|jedes|täglich|morgens|abends|gewöhnlich|gerne?|meistens|oft)\b/.test(tail) ||
    /^(?:Milch|Reis|Brot|Obst|Gemüse|Zucker|Salz|Geld|Musik|Fleisch|Butter|Käse)$/.test(e.word)&&/^(?:kauf|brauch|gibt|ist|war)/.test(predicate(words).word))) ||
    (e.word==='Karte' && prev==='mit') || (e.word==='Mitternacht' && /^(ab|bis|um|vor|nach|seit|gegen)$/.test(prev)) ||
    (prev==='bis' && /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)$/.test(e.word)) ||
    (['Zeit','Geld','Hunger','Durst','Angst','Glück','Spaß','Geduld','Interesse','Recht','Fieber'].includes(e.word)
       && /\b(hab(?:e|en|t)|hast|hat|brauch(?:e|st|t|en))(?: (?:ich|du|er|sie|es|ihr|wir))?$/.test(tail)) ||
    (e.word==='Verspätung' && /(?:minuten?|stunden?|hat|haben)$/.test(tail)) ||
    (bareMass.has(e.word) && /\b(trink(?:e|st|en|t)|ess(?:e|en|t)|isst|hör(?:e|st|en|t)|spiel(?:e|st|en|t)|koch(?:e|st|en|t))(?: (?:ich|du|er|sie|es|wir|ihr))? (?:morgens|abends|gern[e]?|oft|täglich|immer|jeden tag|nur)$/.test(tail))
  if(/^(?:hat|hab(?:e|t|en)|hast|hatte(?:st|n|t)?)$/.test(predicate(words).word)){
    if(e.plural&&e.word.endsWith('schmerz'))return [choice(e.plural,'常用搭配','说哪里疼，常用 haben + '+e.plural+'。'),...options]
    if(['Hunger','Durst','Angst','Zeit','Glück','Fieber','Husten','Spaß','Geduld','Geld','Interesse','Recht'].includes(e.word))
      return [choice(e.word,'常用搭配',e.word+' haben · 这里不用冠词。'),...options]
  }
  if(bare) return [choice(e.word,'常用搭配','这里常省略冠词。词典形式是 '+base+'。'),...options]
  if(weakNouns.has(e.word)&&c)return options.concat(choice(oblique(e,c),'不加冠词',base+' → '+oblique(e,c)))
  return invertedIhr?options:options.concat(noArt)
}
function conjugate(e) {
  const [ich,du,er,ihr]=e.forms, particle=ich.split(' ')[1]
  const plural=particle?e.word.slice(particle.length)+' '+particle:e.word==='sein'?'sind':e.word
  return [ich,du,er,plural,ihr,plural]
}
function verbs(e,prefix,afterSubject) {
  const words=prefix.trimEnd().split(/[.!?,\n]/).at(-1).trim().split(/\s+/)
  if(afterSubject)words.push(afterSubject)
  const subject=words.at(-1), prev=subject.toLowerCase()
  const verb=/^(ich|du|er|sie|es|wir|ihr)$/.test(prev)?words.at(-2)?.toLowerCase():prev
  const forms = conjugate(e)
  const inf = choice(e.word,'原形','动词原形是 '+e.word+'。')
  const recent=words.slice(-7).map(w=>w.toLowerCase())
  const helper=modal.test(verb)?verb:recent.find(w=>modal.test(w))
  if(e.word==='einkaufen' && recent.some(w=>/^(geh(e|st|t|en)|ging|gingen)$/.test(w)))return [inf]
  if (helper) return [choice(e.word,'原形',helper+' 搭配另一个动词时，通常用原形。')]
  const auxiliary=recent.find(w=>/^(hab(?:e|en|t)|hast|hat|bin|bist|ist|sind|seid)$/.test(w))
  const sein=auxiliary && /^(bin|bist|ist|sind|seid)$/.test(auxiliary)
  if(auxiliary && (sein===auxiliarySein.has(e.word) || !sein && ['fahren','fliegen','schwimmen','starten'].includes(e.word))){
    return [choice(e.forms[4],'第二分词','如果表达完成时，'+auxiliary+' 搭配 '+e.forms[4]+'。'),inf]
  }
  const formal=subject==='Sie' && words.length>1 && !/[?!.]$/.test(words.at(-2))
  const targets = formal?[5]:{ich:[0],du:[1],er:[2],sie:[2,5],es:[2],wir:[3],ihr:[4]}[prev] || []
  const selected = targets.map(i=>{
    const [stem,particle]=forms[i].split(' ')
    const bound=particle && recent.some(w=>/^(wenn|weil|ob|dass|obwohl)$/.test(w))
    const text=bound?particle+stem:forms[i]
    return choice(text,i===5?(formal?'您 / 诸位':'他们 / 您'):prev==='sie'?'她':people[i],particle?
      e.word+' · '+(bound?'从句中合写':'可分动词，'+particle+' 放句尾'):people[i]+' → '+text+'，原形是 '+e.word+'。')
  })
  if (targets.length) return selected.concat(inf)
  return [inf].concat(...[0,1,2].map(i=>choice(forms[i],people[i],people[i]+' → '+forms[i]+'。')))
}
function full(e) {
  if(e.pos==='p') return [e.word,...e.forms].map((v,i)=>choice(v,cases[i],e.zh[0]+' · '+cases[i]))
  if(e.pos==='v') return [choice(e.word,'动词原形'),...conjugate(e).map((v,i)=>choice(v,people[i])),choice(e.forms[4],'第二分词',e.word+' → '+e.forms[4]+'，用于完成时等结构。')]
  if(e.pos==='n') return cases.flatMap((label,i)=>['定冠词','不定冠词','复数'].slice(0,e.plural?3:2)
    .map((name,k)=>choice(nominal(e,i,k),label+' · '+name))).concat(choice(e.word,'只填名词'))
  if(e.pos==='a') return [e.word,...e.forms].map((v,i)=>choice(v,['原级','比较级','最高级'][i],'修饰名词时还要根据冠词、性、数和格调整词尾。'))
  return [choice(e.word,'常用表达',e.zh[0]+'　·　'+e.en[0])]
}
// Use a following noun only if the written article, gender and number agree.
// A weak or mixed ending then has a unique local reading.
function ending(det,e,noun){
  const plural=e.plural&&noun===e.plural&&(noun!==e.word||det==='die'&&e.gender!=='f')
  if(plural)return /^(die|den|der|(?:mein|dein|sein|ihr|unser|eur|kein)e[nr]?)$/.test(det)?'en':''
  if(noun!==e.word)return ''
  if(/^(ein|mein|dein|sein|ihr|unser|euer|kein)$/.test(det))return e.gender==='m'?'er':e.gender==='n'?'es':''
  if(/^(die|(?:ein|mein|dein|sein|ihr|unser|eur|kein)e)$/.test(det))return e.gender==='f'?'e':''
  if(det==='der')return e.gender==='m'?'e':e.gender==='f'?'en':''
  if(/^(das|ins|ans|aufs)$/.test(det))return e.gender==='n'?'e':''
  if(/^(den|dem|im|am|zum|zur|beim|vom|(?:ein|mein|dein|sein|ihr|unser|eur|kein)e[nmr])$/.test(det))return 'en'
  return ''
}
function adjective(e,prefix,after) {
  const article=prefix.trimEnd().split(/\s+/).at(-1).toLowerCase()
  if(e.word==='gern')return full(e)
  const stem=adjectiveStem(e)
  const agree=after&&ending(article,after.e,after.noun)
  const endings=agree?[agree]:/^(einen|einem|einer|dem|den|im|am|zum|zur|beim|vom)$/.test(article)?['en']:
    /^(der|die|das|eine|ins|ans)$/.test(article)?['e','en']:
    /^(ein|mein|dein|sein|ihr|unser|euer|kein)$/.test(article)?['er','es']:[]
  const collocate=endings.map(s=>choice(stem+s,'形容词 · -'+s,article+' '+stem+s+' …   词尾取决于后面名词的性、数和格。'))
  return collocate.concat(full(e))
}
const articleEnd=/\b(der|den|dem|die|das|ein(?:en|em|e|er)?|(?:mein|dein|sein|ihr|unser|euer|eur|kein)(?:en|em|e|er)?)[ \t]+$/i
// A reader often selects an inflected adjective or possessive. Recognize it
// without making every such ending another automatic typing cue.
let readings
function inflected(raw){
  if(!readings){
    readings=new Map()
    function add(key,e,label){
      const group=readings.get(key)||[]
      if(!group.some(x=>x.e===e))group.push({e,alias:key,label})
      readings.set(key,group)
    }
    for(const e of W.entries){
      if(modifies(e)){
        for(const end of ['e','en','er','es','em']){
          add(adjectiveStem(e)+end,e,'形容词 · -'+end)
          if(e.pos==='a'){
            add(e.forms[0]+end,e,'比较级 · -'+end)
            add(e.forms[1].replace(/^am /,'').replace(/en$/,'')+end,e,'最高级 · -'+end)
          }
        }
      }else if(e.pos==='x'&&/^(mein|dein|sein|ihr|unser|euer|kein|dieser)$/.test(e.word)){
        for(const end of ['e','en','er','es','em'])
          add(e.word.replace(/^euer$/,'eur').replace(/^dieser$/,'dies')+end,e,
            (e.word==='kein'?'否定冠词':e.word==='dieser'?'指示词':'物主词')+' · -'+end)
      }else if(e.pos==='v'&&e.forms[0].includes(' ')){
        for(const s of conjugate(e)){
          const [stem,particle]=s.split(' ')
          add(particle+stem,e,'可分动词 · 从句合写')
        }
      }
    }
  }
  return readings.get(raw.toLowerCase())||[]
}
// A full table changes a whole determiner only in the owned edit range. A
// selected noun inside a phrase must never insert an additional article.
function expanded(e,prefix,bounded=false) {
  const det=e.gender&&prefix.match(articleEnd)
  const locked=e.gender&&(bounded&&det || /\b(?:im|ins|am|ans|beim|zum|zur|vom|aufs)\s+$/i.test(prefix) ||
    /\b(?:der|die|das|ein(?:e[nrm]?)?|dem|den)\s+\p{L}+e[nmrs]?\s+$/iu.test(prefix))
  if(locked){
    const variants=[e.word,oblique(e,2),e.plural,e.plural&&datPlural(e)].filter(Boolean)
    return [...new Set(variants)].map((s,i)=>({...choice(s,i?'词形':'名词',nominative(e)+' · 已保留前面的冠词'),e}))
  }
  if(modifies(e)){
    const table=full(e)
    for(const end of ['e','en','er','es','em']){
      const form=adjectiveStem(e)+end
      if(!table.some(x=>x.text===form))table.push(choice(form,'词尾 -'+end,'词尾由前面的限定词和名词的性、数、格决定。'))
    }
    return table.map(x=>({...x,e,why:x.why||e.word+' · '+x.label}))
  }
  return options(e,det?prefix.slice(0,-det[0].length):prefix,true).map(x=>({...x,back:det?det[0].length:0}))
}
// Edit only where a local governor is strong enough. With an inverted clause the
// next noun may be its subject. Two-way prepositions keep both readings.
function correction(e,prefix,query,right='') {
  const article=e.gender && prefix.match(articleEnd)
  const before=article?prefix.slice(0,-article[0].length):prefix
  const clause=before.trimEnd().split(/[.!?,;:\n]/).at(-1).trim()
  let tail=clause.toLowerCase().split(/\s+/).slice(-7)
  const fix=(text,why,back=0)=>({...choice(text,'语法建议',why,back),e,source:'语法'})
  if(e.gender&&!article){
    const m=prefix.match(/(\p{L}+)[ \t]+(\p{Ll}+?)(e[nmrs]?)([ \t]+)$/u)||
      prefix.match(/\b(der|die|das|den|dem|ein|eine|einem|einer|einen)[ \t]+(\p{Ll}+)()([ \t]+)$/u)
    if(m&&adjStems.has(m[2])&&m[2]+m[3]!=='weiter'){
      // Re-evaluate a single familiar adjective together with its determiner.
      // Never suggest "ein neuer Laptop" as the object of "ich kaufe".
      const det=m[1].toLowerCase(), singular=query===e.word||e.py.includes(query)||e.zh.includes(query)||e.en.includes(query)
      if(singular&&/^(?:der|die|das|den|dem|ein|eine|einem|einer|einen)$/.test(det)){
        const adjusted=correction(e,prefix.slice(0,m.index)+m[1]+' ',query,right)
        if(adjusted?.back){
          const [article,noun]=adjusted.text.split(' ')
          const end=ending(article.toLowerCase(),e,noun)
          if(end)return fix(article+' '+m[2]+end+m[4]+noun,adjusted.why+' 形容词用 -'+end+'。',m[0].length)
        }
      }
      const end=ending(det,e,singular?e.word:query)
      if(end&&end!==m[3])return fix(m[2]+end+m[4]+(singular?e.word:query),
          m[1]+' … '+query+'，形容词词尾用 -'+end+'。',m[2].length+m[3].length+m[4].length)
    }
  }
  if(article&&/^(und|oder)$/.test(tail.at(-1))){
    // In a simple order, a second noun can share the first object's verb.
    // Require a complete, correctly marked first object and no new predicate.
    const pair=clause.match(/^(.*) (den|die|das|ein|eine|einen) (?:(\p{Ll}+) )?(\p{Lu}[\p{L}-]*)(?: (?:mit|ohne) (\p{Lu}\p{L}*))? (?:und|oder)$/u)
    const first=pair&&heads.get(pair[4])
    const rest=right.match(/^(?:[ \t]+(?:mit|ohne) (\p{Lu}\p{L}*))?[ \t]*(?:[,!?.]|$)/u)
    if(first?.gender&&rest&&(!rest[1]||bareMass.has(rest[1]))&&(!pair[5]||bareMass.has(pair[5]))&&
       nominal(first,1,Number(pair[2].startsWith('ein')))===pair[2]+' '+pair[4]&&
       (!pair[3]||adjStems.has(pair[3].replace(/e[nrs]?$/,''))&&pair[3].endsWith(ending(pair[2],first,pair[4])))){
      const earlier=pair[1].toLowerCase().split(/\s+/).slice(-7)
      const role=predicate(earlier)
      if(role.subject&&(requestVerb.test(role.word)||objects.get(role.word)===1))tail=earlier
    }
  }
  const personal=persons
  let prev=tail.at(-1)
  // "um ... zu" may introduce a clause, and "seit" can be a conjunction.
  // Wait rather than assigning a prepositional case across this boundary.
  if(prev==='um'&&(!article||/^(dem|der|den|einem|einer)$/i.test(article[1])))return
  if(prev==='seit'&&persons.test(query))return
  if(article&&((article[1].toLowerCase()==='ein'&&/^(?:paar|bisschen|Uhr)$/.test(query))||
      (article[1].toLowerCase()==='dem'&&((e.gender!=='f'&&query===e.word+'e')||
        (/en$/.test(query)&&infinitives.has(query.toLowerCase()))))))return
  if(datPrep.test(prev)&&/^die (?:Schweiz|Türkei|Ukraine|Niederlande|USA)$/.test(e.word)&&query===e.word){
    const form=/USA|Niederlande/.test(query)?'den '+(query.endsWith('USA')?'USA':'Niederlanden'):'der '+query.slice(4)
    return fix(form,prev+' 接三格。'+query+' → '+form)
  }
  if(e.pos==='v'&&!modal.test(e.word)&&query!==e.word&&e.forms.slice(0,4).includes(query)&&
     !/^(?:meine|meinen|meint|bitte|liebe|lieber|lernen)$/.test(query)){
    const i=tail.findLastIndex(w=>modal.test(w))
    if(query===e.forms[4]&&/^(?:werde|wirst|wird|werden|werdet)$/.test(tail[i]))return
    if(i>0&&personal.test(tail[i-1])&&tail.slice(i+1).every(w=>/^(hier|dort|heute|morgen|noch|immer|jetzt|endlich|auch|nicht|kostenlos|gern|gut|schnell|besser|selbst|wieder)$/.test(w)))
      return fix(e.word,tail[i]+' 后搭配动词原形。'+query+' → '+e.word)
  }
  if(!article && e.pos!=='p')return
  if(placeReading(e,tail.join(' ')))return
  const pair=fixedPrep(tail.join(' '))
  const prep=datPrep.test(prev)||/^(für|ohne|durch|um|gegen)$/.test(prev)||pair
  const subject=tail.at(-2)
  const copula=article && /^(bin|bist|ist|sind|seid)$/.test(prev) && /^(das|dies|es|er|sie|ich|du|wir|ihr)$/.test(subject) &&
    /^(ein|eine|kein|keine|mein|meine|dein|deine|das|die)$/i.test(article[1])
  let request=false
  if(!prep && !copula){
    const role=predicate(tail)
    request=!!article&&requestsObject(role,right,e)
    if(!role.subject||(!objects.has(role.word)&&!request)||recipient.test(role.word))return
    prev=role.word
  }
  const c=copula?0:request?1:governed(tail.join(' '))[0]
  if(!c&&!copula)return
  // A dative can be the recipient or beneficiary even next to an accusative
  // verb. 'haben' may be a perfect auxiliary with another verb still to come.
  const clearAccusative=/^(?:lieb|kenn|besuch)(?:e|st|t|en)$/.test(prev)
  const marker=article?.[1]?.toLowerCase()||''
  const singularOnly=e.gender&&e.gender!=='m'&&e.plural!==e.word&&
    (query===e.word||e.py.includes(query)||e.zh.includes(query)||e.en.includes(query))
  const possibleRecipient=marker==='den'&&!singularOnly||marker.endsWith('em')||
    (marker.endsWith('er') && (marker!=='der'||e.gender==='f'))
  if(!prep&&c===1 && (e.pos==='p'?!clearAccusative:possibleRecipient&&(e.gender==='m'||!marker.endsWith('en')||marker==='den')))return
  const why=copula?'说明身份或类别时用一格。':request?'这里的直接宾语用四格。':(pair||prev)+' 接'+cases[c]+'。'
  if(e.pos==='p'){
    // Do not reinterpret a possible subject or possessive determiner.
    if(![e.word,...e.forms].includes(query) || (query===e.word && !/^(ich|du|er)$/.test(query)) ||
       query==='ihr' || query===e.forms[c-1])return
    return fix(e.forms[c-1],why+query+' → '+e.forms[c-1])
  }
  const det=article[1].toLowerCase()
  const own=det.match(/^(mein|dein|sein|ihr|unser|euer|eur|kein)(?:en|em|e|er)?$/)
  if(own){
    if(c===2 && det.endsWith('en') && e.plural && query!==e.word)return
    if(e.plural===e.word && /e$/.test(det) && c!==2)return
    if(e.plural && (query===e.plural||query===datPlural(e)) && query!==e.word)return
    const ending=articles[e.gender][c+3].slice(3)
    const stem=/^eu/.test(own[1])?(ending?'eur':'euer'):own[1]
    const proper=stem+ending
    const form=oblique(e,c)
    if(proper===det&&form===query)return
    if(!(query===e.word || query===form||e.py.includes(query)||e.zh.includes(query)||e.en.includes(query)))return
    const replacement=/^\p{Lu}/u.test(article[1])?cap(proper):proper
    return fix(replacement+' '+form,why+det+' → '+proper+' · '+nominative(e),article[0].length)
  }
  const indefinite=det.startsWith('ein')
  // Test both readings before proposing an edit. 'den Studenten' can be
  // accusative singular or dative plural.
  const phrase=det+' '+query
  if(phrase===nominal(e,c,Number(indefinite)) || (e.plural && phrase===nominal(e,c,2)))return
  const plural=e.plural && !indefinite && (query===e.plural || query===datPlural(e))
  const kind=plural && (det==='den'||det==='die'||(query!==e.word && !weakNouns.has(e.word)))?2:Number(indefinite)
  const expected=nominal(e,c,kind), [adj,word]=expected.split(' ')
  if(det===adj){
    if(plural && word!==query)return fix(word,why+nominative(e)+' → '+expected)
    return
  }
  // Leave these compatible plural readings and abbreviations alone.
  if(det==='den'&&c===2&&e.plural&&!plural&&query!==e.word)return
  return fix(expected,why+det+' → '+adj+' · '+nominative(e),article[0].length)
}
function options(e,prefix,expand=false,afterSubject='',after) {
  const list = expand ? full(e) : e.pos==='n' ? nouns(e,prefix) : e.pos==='v' ? verbs(e,prefix,afterSubject) : modifies(e) ? adjective(e,prefix,after) : full(e)
  if(e.pos==='p' && !expand) {
    const [c,reason]=governed(prefix.trimEnd().toLowerCase(),true)
    list[c].why=reason+' '+e.word+' → '+list[c].text
    list.unshift(...list.splice(c,1))
  }
  return list.map(item=>{
    const initial = /(?:^|[.!?]\s*)$/.test(prefix.slice(0,prefix.length-item.back).trimEnd())
    return {...item,e,text:initial ? cap(item.text) : item.text,why:item.why||nominative(e)+'　·　'+e.zh[0]+'　·　'+item.label}
  })
}
function readingLabel(e,alias) {
  if(e.pos==='a'&&alias===e.forms[0])return '比较级'
  if(e.pos==='a'&&alias===e.forms[1])return '最高级'
  if(e.pos==='p')return [e.word,...e.forms].flatMap((v,i)=>v===alias?[cases[i]]:[]).join(' / ')||labels.p
  if(e.pos==='v'){
    if(alias==='habe'&&e.word==='haben')return 'ich / 间接引语'
    if(alias===e.forms[4])return '第二分词'
    if(alias===e.word)return '动词原形'
    return conjugate(e).flatMap((v,i)=>v===alias?[people[i]]:[]).join(' / ')||labels.v
  }
  if(e.pos==='n' && e.plural && alias!==e.word)
    return weakNouns.has(e.word)?'弱变化或复数':alias===e.plural?'复数':'复数三格'
  if(e.pos==='x'){
    if(/^(der|die|den|dem|des)$/.test(alias) || alias==='das'&&e.zh[0].includes('中性'))return '定冠词'
    if(/^(ein|eine|einen|einem|einer|eines)$/.test(alias))return '不定冠词'
    if(/^(im|ins|am|ans|zum|zur|beim|vom|aufs)$/.test(alias))return '介词 + 冠词'
    if(datPrep.test(alias))return '作介词时接三格'
    if(/^(durch|für|gegen|ohne|um)$/.test(alias))return '作介词时接四格'
    if(/^(in|an|auf|unter|über|vor|hinter|neben|zwischen)$/.test(alias))return '位置三格，目标四格'
    if(/^(weil|obwohl|dass|wenn|ob)$/.test(alias))return '从句中变位动词通常放末尾'
  }
  return labels[e.pos]
}
// Word order is a whole-selection operation. Preserve the writer's punctuation,
// keep every edit inside one clause, and make no inference from a truncated edge.
const lead=/^(heute|gestern|vorgestern|morgen|übermorgen|dann|danach|später|manchmal|bald|jetzt|zuerst|anschließend|deshalb|deswegen|trotzdem|lange|immer|oft|hier|dort|nun|endlich|natürlich|leider|vielleicht|normalerweise|zuhause|morgens|mittags|abends|nachts|montags|dienstags|mittwochs|donnerstags|freitags|samstags|sonntags)$/
const question=/^(wann|wo|wie|warum|wieso|wohin|woher|weshalb|womit|woran|worauf|wovon|wen|was|wem)$/
const binding=/^(wenn|obwohl|falls|dass|ob|weil|sobald|während|nachdem|bevor|damit|sodass|solange|bis|seitdem|als)$/
const personId={ich:0,du:1,er:2,es:2,wir:3,ihr:4}
function subjectSpan(t,i) {
  if(!t[i])return
  const s=t[i].toLowerCase()
  if(persons.test(s))return {end:i+1,who:personId[s],s}
  const noun=t[i+1]
  if(functionWord.test(s)&&noun&&/^\p{Lu}/u.test(noun)){
    const e=W.dictionary.get(W.directMatch(noun))
    if(e?.gender&&noun===e.word&&noun!==e.plural)return {end:i+2,who:2,s:noun}
    if(e?.gender&&noun===e.plural&&noun!==e.word)return {end:i+2,who:5,s:noun}
  }
  if(/^\p{Lu}\p{Ll}+$/u.test(t[i])&&!functionWord.test(s)&&!lead.test(s)&&!binding.test(s))return {end:i+1,who:2,s:t[i]}
}
function frontSpan(t,asking){
  const first=t[0].toLowerCase(),next=t[1]?.toLowerCase()
  if(asking&&question.test(first))return first==='wie'&&/^(oft|lange|weit|viel|spät)$/.test(next)?2:1
  if(lead.test(first))return /^(früh|abend|morgen|nacht|nachmittag|mittag|vormittag)$/.test(next)?2:1
  if((/^(?:nächste|letzte|diese|jede|vorige|kommende)[snmr]?$/.test(first))&&eventTime.test(next))return 2
  if(/^(?:am|im|zum|zur|beim|vom|in|nach|vor|auf|aus|mit|seit|bei|an|für|von|ohne|während|durch|gegen)$/.test(first)){
    let i=functionWord.test(next)?2:1
    if(/^\p{Ll}+e[nmrs]?$/u.test(t[i])&&/^\p{Lu}/u.test(t[i+1]))i++
    if(/^\p{Lu}/u.test(t[i]))return i+1
  }
  return 0
}
// Only a single, finite main clause with an explicit personal subject is
// eligible. Do not infer a passive or a change of location from a suffix.
const perfect=new Map()
for(const word of ('gehen kommen bleiben aufstehen aufwachen einschlafen ankommen zurückkommen umsteigen aussteigen einsteigen mitkommen begegnen '+
                  'essen frühstücken schlafen warten arbeiten lachen spielen lernen telefonieren studieren wohnen').split(' ')){
  const e=verbsByName.get(word)
  if(e)perfect.set(e.forms[4],e)
}
const transit=/^(?:den|einen|meinen|deinen|unseren) (?:Bus|Zug|Flug|Anschluss|ICE|Flieger)$|^(?:die|eine|meine|deine|unsere) (?:Bahn|U-Bahn|Straßenbahn|S-Bahn|Linie)$|^(?:das|ein|mein|unser) (?:Taxi|Flugzeug)$/
const topics=/^(?:(?:den|dem|der|die|das|einen|einem|einer|ein|eine) )?(?:Musik|Sport|Deutsch|Kunst|Geschichte|Politik|Literatur|Mathematik|Fußball|Reisen|Kurs|Film|Sprache|Kultur|Thema|Buch|Angebot|Wohnung|Stelle|Beruf|Projekt)$/
// Accept only a complete local clock expression, never an arbitrary
// digit string, identifier or URL in a sentence-level correction.
const clockTime=/\bum (?:[01]?\d|2[0-3])(?::[0-5]\d)? Uhr\b/
const clockShape=s=>/[\d:]/.test(s)?s.replace(clockTime,'um acht Uhr'):s
function usageFix(t,w,initial) {
  const pos=persons.test(w[0])?1:initial
  const si=pos===1&&!initial?0:pos+1
  if(!persons.test(w[si])||w[si]==='es'||pos>=t.length-1)return
  const v=w[pos]
  // An early separable particle followed by an unmistakable time phrase,
  // destination or personal object. Keep ordinary prepositions untouched.
  const pivot=Math.max(pos,si)+1
  if(pivot+1<t.length){
    const form=v+' '+w[pivot]
    const sep=finite.get(v)?.find(x=>!x.past&&x.forms.includes(form)&&
      (w[si]==='sie'?[2,5]:[personId[w[si]]]).some(i=>x.forms[i]===form))
    if(sep){
      const rest=t.slice(pivot+1), tail=rest.join(' ')
      const time=/^(?:heute|morgen|später|jetzt|gleich|früh|bald|abends|morgens|(?:heute |morgen )?um (?:ein(?:s)?|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)(?: Uhr)?)$/.test(clockShape(tail))
      const person=sep.e.word==='anrufen'&&/^(?:(?:mich|dich|ihn|sie|uns|euch)|(?:den|die|meine[n]?|deine[n]?) (?:Mutter|Vater|Eltern|Freund|Freundin|Arzt|Chef|Schwester|Bruder))$/.test(tail)
      const stop=/^(?:einsteigen|aussteigen|umsteigen)$/.test(sep.e.word)&&/^(?:an der (?:nächsten |letzten )?Haltestelle|am (?:Haupt)?[Bb]ahnhof|in \p{Lu}\p{Ll}+)$/.test(tail)
      if(time||person||stop)return {e:sep.e,text:[...t.slice(0,pivot),...rest,t[pivot]].join(' '),form:tail+' '+t[pivot],
        why:sep.e.word+' · '+t[pivot]+' 通常放在句末。',source:'语法',label:'语序建议',order:true}
    }
  }
  const verb=finite.get(v)?.find(x=>x.forms.includes(v))
  if(!verb||!agreesWith(v,w[si])||verb.past)return
  const start=Math.max(pos,si)+1, tail=t.slice(start), last=t.at(-1)
  if(!tail.length||tail.some(x=>binding.test(x)||modal.test(x)))return
  function edit(e,i,n,replacement,why,label='搭配建议'){
    const copy=t.slice()
    if(!i)replacement=cap(replacement)
    copy.splice(i,n,replacement)
    return {e,text:copy.join(' '),source:'语法',label,form:replacement,why,order:!e.chunk}
  }
  if(have.test(v)||be.test(v)){
    let e=perfect.get(last)
    // Personal subjects still allow result states (e.g. ich bin eingeladen).
    // Limit haben repairs to a narrow set of unambiguous actions.
    const target=have.test(v)?'sein':'haben'
    if(!e||auxiliarySein.has(e.word)!==have.test(v))e=null
    if(e&&tail.slice(0,-1).some(x=>infinitives.has(x)||perfect.has(x)))return
    if(!e&&((be.test(v)&&/^(?:Hunger|Durst)$/.test(last)&&tail.slice(0,-1).every(x=>/^(?:großen|viel|keinen|etwas)$/.test(x)||adverb.test(x)))||
       (have.test(v)&&/^(?:hungrig|durstig|erkältet)$/.test(last)&&tail.slice(0,-1).every(x=>x==='sehr'||adverb.test(x))))){
      e=verbsByName.get(target)
    }
    if(e){
      const aux=conjugate(verbsByName.get(target))[verb.forms.indexOf(v)]
      if(!aux)return
      const why=e.word===target?last+' '+target+' · '+v+' → '+aux:
        e.word+' 的完成时用 '+target+' · '+aux+' … '+last
      return edit(e,pos,1,aux,why,e.word===target?'搭配建议':'助动词建议')
    }
  }
  if(verb.e.word==='warten'){
    const i=tail.indexOf('für')
    if(i>=0&&tail.slice(0,i).every(x=>adverb.test(x))&&transit.test(tail.slice(i+1).join(' ')))
      return edit(verb.e,start+i,1,'auf','等车用 warten auf + 四格。')
  }
  if(verb.e.word==='interessieren'&&clitic.test(tail[0])&&tail[1]==='an'){
    const topic=tail.slice(2).join(' ')
    if(topics.test(topic)){
      const noun=heads.get(last)
      if(topic===last||noun?.gender){
        const obj=topic===last?last:nominal(noun,1,Number(topic.startsWith('ein')))
        return edit(verb.e,start+1,tail.length-1,'für '+obj,'对某事感兴趣 · sich für etwas interessieren，für 接四格。')
      }
    }
  }
  if(!have.test(v)&&!modal.test(v))return
  const noun=t.at(-2)
  const cues=noun==='Frage'?['问','fragen','gefragt']:noun==='Entscheidung'?['做','machen','gemacht']:null
  if(cues&&last===cues[have.test(v)?2:1]){
    const e=chunksByCue.get(cues[0]).find(a=>a.chunk.noun===noun)
    return edit(e,t.length-1,1,have.test(v)?verbsByName.get(e.chunk.verb).forms[4]:e.chunk.verb,
        e.zh[0]+' · '+e.word)
  }
  if(modal.test(v)&&last==='teilnehmen'&&noun==='Kurs'&&/^(den|einen)$/.test(t.at(-3))&&
     start<=t.length-3&&tail.slice(0,-3).every(x=>adverb.test(x))){
    const result=t.at(-3)==='den'?'am Kurs':'an einem Kurs'
    return edit(verbsByName.get('teilnehmen'),t.length-3,2,result,'参加课程 · an + 三格 + teilnehmen。')
  }
}
function syntax(text,left,right,mark=''){
  if(!/^[\p{Script=Latin} -]+(?:, *[\p{Script=Latin} -]+)*$/u.test(clockShape(text))||
     (left.trim()&&!/[.!?。！？【「『（《“\n]\s*$/.test(left))||
     (right.trim()&&!/^\s*[.?!。！？】」』）》”\n]/.test(right)))return
  const parts=text.split(',')
  if(parts.length>3)return
  let prevBound=false
  const out=[]
  for(let k=0;k<parts.length;k++){
    const clause=parts[k].trim(),t=clause.split(' '),n=t.length
    if(!clause||t.includes(''))return
    const word=t.map(s=>s.toLowerCase())
    const sub=binding.test(word[0]) && (k>0||!/^(?:bis|seitdem|während|als)$/.test(word[0]))
    const initial=k===0?frontSpan(t,mark.includes('?')):0
    const dependent=prevBound
    prevBound=!!sub
    if(n<3||n>17||word.some(w=>/^(?:und|oder|sondern|denn|als|bzw|sowie)$/.test(w)))continue
    if(!sub&&parts.length===1){
      const fix=usageFix(t,word,initial)
      if(fix){out.push(fix);continue}
    }
    if(!initial&&!sub&&!dependent)continue
    // Indirect questions and reported speech must not be rewritten as main clauses.
    if(k>0&&question.test(word[0])||k>0&&!sub&&!dependent)continue
    function suggest(v,words,focus,reason) {
      const result=parts.slice()
      result[k]=parts[k].replace(clause,words.join(' '))
      if(result.join(',')!==text)out.push({e:v.e,source:'语法',label:'语序建议',order:true,
        why:reason,form:focus,text:result.join(',')})
    }
    const at=sub?1:initial
    const subj=subjectSpan(t,at)
    const agrees=(v,i)=>subj.who===undefined?[2,5].some(p=>v.forms[p].split(' ')[0]===word[i]):
      v.forms[subj.who].split(' ')[0]===word[i]
    if(subj&&subj.end<n){
      const j=subj.end
      // After a location or time phrase a bare capitalized token can be
      // part of a multi-word name. Only move a marked subject there.
      if(!sub&&at>1&&j===at+1&&!persons.test(word[at]))continue
      const reading=finite.get(word[j])?.find(v=>agrees(v,j))
      if(reading&&/^\p{Ll}/u.test(t[j])){
        if(sub){
          if(j===n-1||word.slice(j+1).some(w=>/^(?:dass|ob|weil|wenn|um|als|denn|sowie)$/.test(w)))continue
          const rest=t.slice(j+1)
          // Infinitive clusters can legitimately start with a finite auxiliary.
          if(rest.filter(x=>infinitives.has(x)).length>1)continue
          const tail=word[n-1]
          const joined=finite.get(word[j]).find(v=>agrees(v,j)&&v.forms.some(f=>f===word[j]+' '+tail))
          if(joined)rest.pop()
          const modalInf=modal.test(word[j])&&infinitives.has(tail)
          if(!joined&&!modalInf&&finite.has(t[n-1])&&!/^(?:haben|sein|werden)$/.test(reading.e.word))continue
          if(!joined&&!modalInf&&/^(?:haben|sein|werden)$/.test(reading.e.word)&&infinitives.has(tail))continue
          if(!joined&&/^(ab|an|auf|aus|ein|mit|vor|zurück|weiter|los|um|nach|zu|weg)$/.test(tail))continue
          const last=joined?tail+t[j]:t[j]
          suggest(joined||reading,[...t.slice(0,j),...rest,last], [...rest.slice(-1),last].join(' '),
                  word[0]+' 引导的从句，书面语通常把变位动词放到句末。')
        }else{
          const moved=[t[j],...t.slice(at,j)]
          suggest(reading,[...t.slice(0,at),...moved,...t.slice(j+1)],moved.join(' '),
            dependent?'从句占据首位，主句的变位动词紧随其后。':'前面的成分占第一位，变位动词放第二位。')
        }
        continue
      }
    }
    if(sub||!initial||!persons.test(word[at+1])||word[at+1]==='sie'||word[at+1]==='ihr'||word[at+1]==='es')continue
    const choices=finite.get(word[at])
    if(!choices||word[at]==='habe'||word[at]==='sei'||word[at]==='wäre')continue
    const forms=new Set(choices.map(v=>v.forms[personId[word[at+1]]].split(' ')[0]))
    if(forms.size!==1||forms.has(word[at]))continue
    const correct=[...forms][0]
    const copy=t.slice();copy[at]=correct
    suggest(choices[0],copy,correct+' '+t[at+1],t[at+1]+' 作主语，动词用 '+correct+'。')
  }
  return out
}
Object.assign(W,{labels,nominative,nominal,conjugate,options,expanded,inflected,cap,modal,modifies,oblique,auxiliarySein,correction,readingLabel,syntax,nounSlot,agreesWith,usage,splitVerb,verbsByName,continuation,infinitives,clockShape})
})(globalThis.Wortspur)
