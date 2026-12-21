// Same candidate and recall commands as the native keyboard. Preview state lives in memory.
;(()=>{
const by=id=>document.getElementById(id)
const field=by('write'), paper=field.closest('section'), ask=globalThis.wortspurCommand
const samples=[...document.querySelectorAll('nav button')]
let rows=[],page=0,undo=null,last='',snapshot='',composing=false,timer,afterChoice=false
const signature=()=>JSON.stringify([field.value,field.selectionStart,field.selectionEnd])
function hide(){
  clearTimeout(timer)
  rows=[]
  by('panel').hidden=by('reading').hidden=true
  by('idle').hidden=false
  by('review').hidden=!last
  by('undo').hidden=!undo
}
function selectSample(btn){
  for(const sample of samples)sample.setAttribute('aria-pressed',String(sample===btn))
  if(!btn)return
  closeQuiz()
  last=''
  field.value=btn.dataset.text
  const i=btn.dataset.select?field.value.indexOf(btn.dataset.select):field.value.length
  field.focus()
  field.setSelectionRange(i,i+(btn.dataset.select||'').length)
  undo=null
  afterChoice=false
  refresh(true)
}
function refresh(now=false){
  if(composing||paper.hidden)return
  if(!now&&(afterChoice||rows.length)&&snapshot===signature())return
  afterChoice=false
  if(snapshot!==signature())undo=null
  hide()
  by('info').textContent='选中单词看原形，选中短句检查语法。'
  const {value:s,selectionStart:a,selectionEnd:b}=field
  const left=s.slice(Math.max(0,a-96),a), right=s.slice(b,b+14)
  const list=(a===b?ask('inspect',left,right):ask('selection',s.slice(a,b),left,right)).items
  if(!list.length)return
  const current=signature()
  const draw=()=>{
    if(current!==signature()||composing||paper.hidden)return
    snapshot=current;rows=list;page=0;render()
  }
  if(!now&&list[0].delayed)timer=setTimeout(draw,list[0].source==='接写'?310:180)
  else draw()
}
function render(){
  const first=rows[page]
  by('choices').replaceChildren()
  by('panel').hidden=false
  by('reading').hidden=by('idle').hidden=true
  for(const x of rows.slice(page,page+3)){
    const b=document.createElement('button'),word=document.createElement('strong'),label=document.createElement('small')
    word.lang='de'
    const read=x.source==='查词'&&x.query===x.text
    word.textContent=read?x.lemma:x.source==='接写'?x.form:x.text
    label.textContent=read?x.meaning+' · 记下':x.source==='接写'?x.meaning:[x.meaning,x.label].filter(Boolean).join(' · ')
    b.append(word,label)
    b.onclick=()=>choose(x)
    by('choices').append(b)
  }
  by('more').hidden=rows.length<=3
  by('more').textContent='更多 '+(page/3+1)+'/'+Math.ceil(rows.length/3)
  by('why').textContent=first.source==='查词'?first.query+' → '+first.lemma+' · '+first.label:first.why+(first.space?'　空格选':'')
  const c=Wortspur.resolve(first.id)?.chunk
  const example=c?[first.lemma,c.example,c.zh]:globalThis.previewExamples?.[first.id]||globalThis.previewExamples?.[first.head]
  const button=by('detail')
  button.hidden=!example
  button.textContent='看例句'
  button.setAttribute('aria-expanded','false')
  button.onclick=()=>{
    const on=by('reading').hidden
    if(!example)return
    by('reading').hidden=!on
    button.setAttribute('aria-expanded',String(on))
    button.textContent=on?'收起':'看例句'
    by('head').textContent=first.lemma+' · '+first.meaning
    by('sense').textContent=c?'':example[0]
    by('example').textContent=example[1]
    by('zh').textContent=example[2]
  }
}
function choose(x,space=false){
  if(composing||snapshot!==signature())return refresh()
  const s=field.value,b=field.selectionEnd,a=b-x.query.length-x.back
  if(a<0||!s.slice(0,b).endsWith(x.query))return refresh()
  const read=x.source==='查词'&&x.text===x.query
  const before={s,a:field.selectionStart,b,id:x.id,last,space}
  if(!read)field.setRangeText(x.text+(space?' ':''),a,b,'end')
  last=x.id||''
  if(last)ask('help',last,x.form)
  undo=before;afterChoice=true;snapshot=signature()
  by('info').textContent=x.id?'本轮已记下　'+x.lemma+' · '+x.meaning:'已修改　'+x.why
  hide();selectSample(null);field.focus()
}
function revert(){
  if(!undo||snapshot!==signature())return
  const {s,a,b,id}=undo
  if(id)ask('undo',id)
  last=undo.last;undo=null
  field.value=s;field.focus();field.setSelectionRange(a,b)
  afterChoice=false;refresh(true)
}
function closeQuiz(){
  ask('cancel');undo=null;by('undo').hidden=true
  by('quiz').hidden=true;paper.hidden=false
  field.focus()
}
by('review').onclick=()=>{
  if(!last)return
  const r=ask('review',last,'start')
  if(!r.prompt)return
  undo=null;paper.hidden=true;by('quiz').hidden=false
  by('prompt').textContent=r.prompt
  by('task').textContent=r.task
  by('answer').value=by('feedback').textContent=''
  by('answer').disabled=by('reveal').hidden=false
  by('check').textContent='核对';by('answer').focus()
}
function grade(peek){
  const input=by('answer')
  if(input.disabled)return closeQuiz()
  if(!peek&&!input.value.trim()){input.focus();return}
  const r=ask('answer',input.value,peek?'reveal':'check')
  by('feedback').textContent=[r.answer,r.verdict,r.why].filter(Boolean).join('　')
  input.disabled=by('reveal').hidden=true
  by('check').textContent='完成';by('check').focus()
}
by('check').onclick=()=>grade(false)
by('reveal').onclick=()=>grade(true)
by('close').onclick=closeQuiz
by('answer').onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')grade(false)}
by('clear').onclick=()=>{field.value='';last='';undo=null;afterChoice=false;field.focus();selectSample(null);refresh()}
by('more').onclick=()=>{page=page+3>=rows.length?0:page+3;render()}
by('undo').onclick=revert
by('panel').addEventListener('mousedown',event=>{if(event.target.closest('button'))event.preventDefault()})
field.addEventListener('compositionstart',()=>{composing=true;hide()})
field.addEventListener('compositionend',()=>{composing=false;refresh()})
field.addEventListener('input',()=>{afterChoice=false;undo=null;selectSample(null);refresh()})
for(const ev of ['click','select'])field.addEventListener(ev,()=>refresh())
field.addEventListener('keyup',e=>{if(/^(Arrow|End|Home)/.test(e.key))refresh()})
field.addEventListener('keydown',e=>{
  if(composing||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  if(e.key==='Escape'){hide();return}
  if(snapshot!==signature())return
  if(e.key===' '&&!page&&rows[0]?.space&&field.selectionEnd===field.value.length){
    e.preventDefault();choose(rows[0],true)
  }else if(e.key==='Backspace'&&undo?.space){e.preventDefault();revert()}
})
for(const b of samples)b.onclick=()=>selectSample(b)
selectSample(samples[0])
})()
