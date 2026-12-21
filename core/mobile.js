// Native hosts draw real keys and own their current composing span. The reducer never sees
// a whole document. Practice and explicit lookup buffers are private to the keyboard.
;((call)=>{
let mode,layer,caps,lastShift,returnKey,word,prefix,tail,picked,query,answer,question,feedback,
    suggestions,formId,offset,notice,options,hidden,book,index,confirmId,secure,globe,dirty,ops
let compact=false, layoutKey, gap
const accents={a:'ä',o:'ö',u:'ü',s:'ß',A:'Ä',O:'Ö',U:'Ü',S:'ẞ','[':'【',']':'】'}
const layouts={qwerty:['qwertyuiop','asdfghjkl','zxcvbnm'],qwertz:['qwertzuiop','asdfghjkl','yxcvbnm']}
const symbols=[['1234567890','-/:;()€&@','.,?!\'"'],['[]{}#%^*+=','_\\|~<>$£¥','…·§°„“']]
const label=(code,text,weight=1,alt='')=>[code,text,weight,alt]
const op=(name,text='')=>ops.push([name,text])
function note(...args){
  const r=call(...args)
  if(r.dirty) dirty=true
  return r
}
function resetSpan(){
  word=prefix=tail=query=formId=notice=''
  offset=0
  picked=null
  suggestions=[]
  hidden=false
}
function reset(){
  gap=null
  resetSpan()
  mode='type'
  layer=0;caps=lastShift=0
  question=feedback=null
  book=[];index=0;confirmId=answer=''
  call('cancel')
}
function finish(count=false){
  if(word){
    op('finish')
    if(count && !picked && !secure && options.learn)note('typed',word,prefix)
  }
  resetSpan()
}
function startQuiz(id,session='start'){
  finish()
  question=call('review',id||'',session)
  if(question.complete){reset();return}
  answer='';feedback=null;mode='quiz';caps=layer=0
}
function showBook(){
  finish()
  mode='book';book=call('list').items;index=0;confirmId=''
}
function browse(){
  const raw=mode==='lookup'||mode==='selection'?query:word
  offset=0
  if(!raw){suggestions=[];hidden=false;return}
  const reply=mode==='selection'?call('selection',query,prefix,tail,formId):
    call('suggest',raw,prefix,mode==='lookup'?'explicit':'compose',formId)
  suggestions=reply.items
  hidden=!!(mode==='type' && !formId && options.blind && suggestions.length)
}
function acceptsSpace(){
  return mode==='type'&&!secure&&!hidden&&!options.blind&&!formId&&!tail&&suggestions[0]?.space===true
}
function accept(i,separate=false){
  const x=suggestions[i]
  const selected=mode==='selection'
  if(!x || hidden || (!selected && mode!=='lookup' && !word))return
  const old=selected?query:word, saved=options.learn && old!==x.text
  if(selected && old===x.text)return
  word=x.text+(separate?' ':'')
  op('marked',word)
  if(saved)note('help',x.id,x.form)
  picked={old,id:x.id,saved}
  query=formId='';suggestions=[];mode='type'
  notice=x.why||x.tip+'  ·  '+x.label
  caps=layer=0
}
function undo(){
  if(!picked)return
  const old=picked.old
  if(picked.saved)note('undo',picked.id)
  picked=null;word=old;formId=notice=''
  op('marked',word)
  if(!word)op('finish')
  browse()
}
function letter(ch,before,after){
  if(caps===1)caps=0
  if(mode==='quiz'){
    if(!feedback && !question.empty && answer.length<64)answer+=ch
    return
  }
  if(mode==='lookup'){
    if(query.length<48){query+=ch;formId='';browse()}
    return
  }
  const composing=/^[a-zA-ZäöüßÄÖÜẞ]$/.test(ch)
  if(secure||options.literal){
    op('insert',ch)
    return
  }
  const resume=gap && before.slice(-40)===gap.left && after.slice(0,2)===gap.right
  gap=null
  if(picked || resume){
    finish()
    if(composing && !/\s$/.test(before)){op('insert',' ');before+=' '}
  }
  if(!composing){
    finish(/^[\s,!?;]$/.test(ch))
    op('insert',ch)
    if(ch===' ')layer=0
    return
  }
  if(!word){
    // Avoid autocompletion in the middle of a word or a URL. Keep cursor edits literal.
    if(/[\p{L}\p{M}\d_@\/]$/u.test(before)||globalThis.Wortspur.unsafe(before+ch,after)){
      op('insert',ch);return
    }
    prefix=before.slice(-40);tail=after.slice(0,2)
  }
  if(word.length>=48){finish();op('insert',ch);return}
  word+=ch;formId=''
  op('marked',word)
  browse()
}
function erase(){
  if(mode==='quiz'){if(!feedback)answer=answer.slice(0,-1);return}
  if(mode==='lookup'){query=query.slice(0,-1);formId='';browse();return}
  if(picked){undo();return}
  if(!word){op('backspace');return}
  word=word.slice(0,-1);formId=''
  op('marked',word)
  if(!word)op('finish')
  browse()
}
function event(key,before,after){
  if(key==='exit'){
    const pending=(mode==='quiz'||picked)?gap:null
    finish();reset();gap=pending;return
  }
  if(key==='switch'){finish();reset();op('switch');return}
  if(mode==='selection'&&key==='remember'){
    const x=suggestions[offset]
    if(!x||!options.learn||x.text!==query||secure)return
    const saved=note('help',x.id,x.form)
    resetSpan();mode='type'
    if(saved.dirty)notice='已记下 · '+x.tip
    return
  }
  if(mode==='selection'&&/^(enter|space|back|ch:|symbols|shift)/.test(key)){
    reset()
    if(key.startsWith('ch:'))op('insert',key.slice(3))
    if(key==='space')op('insert',' ')
    if(key==='back')op('backspace')
    if(key==='symbols')layer=1
    if(key==='shift')caps=1
    return
  }
  if(mode==='type'&&!picked)notice=''
  if((mode==='menu'||mode==='book') && /^(ch:|back|enter|space|symbols|shift)/.test(key))return
  if(key==='back'){erase();return}
  if(key==='shift'){
    if(layer){layer=layer===1?2:1;return}
    const now=Date.now()
    caps=caps===1 && now-lastShift<340?2:caps?0:1
    lastShift=now
    return
  }
  if(key==='symbols'){layer=layer?0:1;return}
  if(key==='space'){
    if(acceptsSpace()&&!after)accept(0,true)
    else letter(' ',before,after)
    return
  }
  if(key==='enter'){
    if(mode==='quiz'){
      if(question.empty)return
      if(feedback){
        if(feedback.remaining)startQuiz(null,'more')
        else event('exit',before,after)
      }
      else if(answer)feedback=note('answer',answer,'check')
    }else if(mode==='lookup'){
      if(suggestions.length)accept(offset)
    }else{finish(true);op('return')}
    return
  }
  if(key.startsWith('ch:')){letter(key.slice(3),before,after);return}
  if(secure)return
  if(key==='lookup'){
    // Keep the original visibly marked until a choice is confirmed. Cancel never erases it.
    if(word&&!picked)query=word
    else {finish();prefix=before.slice(-40);tail=after.slice(0,2)}
    mode='lookup';layer=caps=0;formId='';browse();return
  }
  if(key==='quiz'){if(!picked||picked.saved)startQuiz(picked?.id);return}
  if(key==='menu'){finish();mode='menu';return}
  if(key==='book'){showBook();return}
  if(key==='reveal'){hidden=false;return}
  if(key==='peek'){feedback=note('answer','','reveal');return}
  if(key==='undo'){undo();return}
  if(key==='next'){offset=offset+3>=suggestions.length?0:offset+3;return}
  if(key.startsWith('pick:')){accept(+key.slice(5));return}
  if(key.startsWith('forms:')){
    const x=suggestions[+key.slice(6)]
    if(x){formId=formId?'':x.id;browse()}
    return
  }
  if(key==='learn'||key==='blind'||key==='layout'){
    if(key==='layout')options.layout=options.layout==='qwertz'?'qwerty':'qwertz'
    else options[key]=!options[key]
    op('options',JSON.stringify(options));return
  }
  if(mode==='book'&&book.length){
    const ix=+key.split(':')[1]
    const id=book[Number.isInteger(ix)?ix:index]?.id
    if(!id)return
    if(key.startsWith('this:')){startQuiz(id);return}
    if(key.startsWith('remove:')){
      if(confirmId===id){note('forget',id);showBook()}else confirmId=id
      return
    }
    if(key==='prevWord'||key==='nextWord'){
      index=key==='nextWord'?(index+3>=book.length?0:index+3):(index?index-3:Math.floor((book.length-1)/3)*3)
      confirmId=''
    }
  }
}
function strip(){
  let keys=[], hint='', detail=''
  const add=(...a)=>keys.push(label(...a))
  if(secure){
    hint='仅输入 · 不查询，不记词'
    for(const c of 'äöüß')add('ch:'+c,c)
  }else if(mode==='menu'){
    hint='本机设置 · 不上传正文或词本'
    add('book','单词本');add('quiz','回想');add('exit','完成')
  }else if(mode==='book'){
    hint=book.length?'点一个词回想 · 选用 / 手打 / 间隔答对':'在写作时选一个候选，就会出现在这里'
    if(book.length>3)add('prevWord','‹',0.6)
    add('menu','词本  '+(book.length?Math.floor(index/3)+1+' / '+Math.ceil(book.length/3):'暂无记录'),2)
    if(book.length>3)add('nextWord','›',0.6)
    add('exit','完成')
  }else if(mode==='quiz'){
    if(question.empty){hint=question.tip;add('exit','继续写作')}
    else if(feedback){
      hint=(feedback.verdict||'')+'  '+(feedback.answer||'')+'   '+(feedback.why||feedback.tip||'')
      if(feedback.remaining)add('enter','下一题')
      add('exit','继续写作')
    }else{
      hint=question.prompt+'   '+question.task
      add('buffer',answer||'在此作答',2.6)
      add('peek','答案');add('exit','退出')
      detail='answer'
    }
  }else if(mode==='selection'){
    const x=suggestions[offset]
    if(!x)hint='暂未收录或选区不支持 · 保留原文'
    else{
      const reading=x.text===query
      hint=reading?x.tip+' · '+x.label:x.why
      if(!reading)add('pick:'+offset,x.text.length>26?x.form:x.text,2.6)
      if(reading&&options.learn)add('remember','记下')
      if(!x.id.startsWith('x:') && (reading||formId||query.trim().split(/\s+/).length===1))add('forms:'+offset,formId?'返回':'词形')
      if(suggestions.length>1)add('next',(offset+1)+' / '+suggestions.length)
    }
    add('exit','关闭')
  }else if(picked){
    hint=notice;add('undo','撤销');if(picked.saved)add('quiz','回想');add('exit','完成')
  }else if(hidden){
    hint='先自己拼 · 空格保留原文'
    add('reveal','查看候选');add('menu','设置')
  }else if(suggestions.length){
    const top=suggestions[offset]
    hint=mode==='lookup'?'查  '+query+'  ·  '+top.tip:top.tip+'  ·  '+top.label
    for(let i=offset;i<Math.min(offset+3,suggestions.length);i++){
      const x=suggestions[i]
      add('pick:'+i,x.text,1,'forms:'+i)
    }
    if(suggestions.length>3)add('next','›',0.36)
    if(mode==='lookup')add('exit','×',0.42)
    detail='candidates'
  }else if(mode==='lookup'){
    hint=query?'查  '+query+'   · 暂未收录':'输入拼音或英语，只把选中的德语写入正文'
    add('exit','取消查询')
  }else{
    hint=notice||(word?'继续输入':'选中查词 · 滑动空格移光标')
    add('lookup','查')
    for(const ch of caps?'ÄÖÜẞ':'äöüß')add('ch:'+ch,ch)
    if(!word){add('quiz','练');add('menu','•••')}
  }
  return {keys,hint,detail}
}
function rows(){
  if(mode==='menu'||mode==='book'){
    const end=globe?[label('switch','◎',0.35)]:[]
    end.push(label('exit','继续输入'))
    if(mode==='menu')return [
      [label('blind','先自己拼  ·  '+(options.blind?'已开启':'已关闭'))],
      [label('learn','自动记词  ·  '+(options.learn?'已开启':'已关闭'))],
      [label('layout','键盘布局  ·  '+options.layout.toUpperCase())], end]
    const lines=[0,1,2].map(i=>{
      const e=book[index+i]
      if(!e)return [label('noop','')]
      const name=e.dueNow?e.meaning+' · 待回想':e.lemma+'  '+e.meaning
      return [label('this:'+(index+i),name+'     '+[e.help,e.typed,e.late].join(' / '),4),
              label('remove:'+(index+i),confirmId===e.id?'确认移除':'移除')]
    })
    return [...lines,end]
  }
  const [a,b,c]=layer?symbols[layer-1]:layouts[options.layout]
  const chars=s=>Array.from(caps&&!layer?s.toUpperCase():s).map(ch=>label('ch:'+ch,ch,1,accents[ch]?'ch:'+accents[ch]:''))
  const bottom=[label('symbols',layer?'ABC':'123',1.45)]
  if(globe)bottom.push(label('switch','◎',1.13))
  bottom.push(label('ch:,',',',1,'ch:、'),label('space',mode==='quiz'?'回想':mode==='lookup'?'查词':acceptsSpace()?'空格选':'Deutsch',globe?3.9:5.03),
    label('ch:.','.'),label('enter',mode==='quiz'?feedback?(feedback.remaining?'下一题':'完成'):'核对':mode==='lookup'?'选词':returnKey,1.55))
  return [chars(a),chars(b),[
    label('shift',layer?layer===1?'#+=':'123':caps===2?'⇪':caps?'⬆':'⇧',1.48),
    ...chars(c),label('back','⌫',1.48)],bottom]
}
function mobile(opName,key='',before='',after='',selected=''){
  ops=[];dirty=false
  if(opName==='start'){
    const settings=JSON.parse(key||'{}')
    secure=!!settings.secure;globe=!!settings.globe
    compact=!!settings.compact;layoutKey=''
    returnKey=settings.returnKey||'↵'
    options={layout:settings.layout==='qwertz'?'qwertz':'qwerty',blind:!!settings.blind,learn:settings.learn!==false,literal:!!settings.literal}
    reset()
    if(settings.digits)layer=1
  }else if(opName==='reset'){
    reset()
  }else if(opName==='move'){
    gap=null
    if(mode==='type'){finish();op('move',key)}
  }else if(opName==='lost'){
    gap=null;resetSpan();mode='type'
  }else if(opName==='select'){
    // This is a host notification, never a request to change its document.
    if(!secure&&!options.literal&&!word&&(mode==='type'||mode==='selection')){
      resetSpan();mode='type';gap=null
      if(selected&&selected.length<=72){
        query=selected;prefix=before.slice(-40);tail=after.slice(0,2)
        mode='selection';browse()
        if(!suggestions.length){resetSpan();mode='type'}
      }
    }
  }else if(opName==='press'){
    if(picked && (key==='quiz'||key==='exit'))gap={left:(prefix+word).slice(-40),right:tail}
    if(mode==='type' && !secure && !word && key==='lookup' && selected){
      gap=null;mode='selection';query=selected.length<=72?selected:''
      prefix=before.slice(-40);tail=after.slice(0,2);formId='';offset=0;browse();key=''
    }else if(mode==='selection'){
      if(!selected || selected!==query || before.slice(-40)!==prefix || after.slice(0,2)!==tail){reset();key=''}
      else if(key==='next'){offset=(offset+1)%Math.max(suggestions.length,1);key=''}
    }
    const stale=word && (!before.endsWith(word) || before.slice(0,-word.length).slice(-40)!==prefix || after.slice(0,2)!==tail)
    const moved=mode==='lookup' && (before.slice(-40)!==(prefix+word).slice(-40) || after.slice(0,2)!==tail)
    if(stale||moved){
      // Release old preedit before any literal keystroke can replace it.
      if(word)op('finish')
      const privateInput=mode==='lookup'
      gap=null;resetSpan();mode='type'
      if(privateInput||/^(pick:|forms:|undo|enter|back)/.test(key))key=''
    }
    event(key,before,after)
  }
  // Android can keep the existing key rows when only the candidate strip changes.
  const current=mode+caps+layer+options.layout+!!feedback+acceptsSpace()
  const unchanged=compact && mode!=='menu' && mode!=='book' && current===layoutKey
  layoutKey=current
  return {mode,marked:word,rows:unchanged?undefined:rows(),...strip(),ops,dirty,private:secure,caps}
}
globalThis.wortspurMobile=(...args)=>JSON.stringify(mobile(...args))
// The signed applications supply a sorted JSON index. Only a returned
// record is split into fields. No runtime dictionary build or code loading.
function nouns(raw){
  let rows,keys,ordinals
  try{[rows,keys,ordinals]=JSON.parse(raw)}catch{return {error:'invalid'}}
  if(![rows,keys,ordinals].every(Array.isArray)||keys.length!==ordinals.length||!rows.length)return {error:'invalid'}
  globalThis.wortspurReference=key=>{
    let a=0,b=keys.length
    while(a<b){
      const m=(a+b)>>1
      if(keys[m]<key)a=m+1
      else b=m
    }
    if(keys[a]!==key)return []
    const group=ordinals[a]
    return (Array.isArray(group)?group:[group]).map(i=>rows[i].split('\t'))
  }
  return {count:rows.length}
}
globalThis.wortspurHost=(op,...args)=>op==='keyboard'?wortspurMobile(...args):
    op==='nouns'?JSON.stringify(nouns(args[0])):wortspurJSON(op,...args)
})(globalThis.wortspurCommand)
