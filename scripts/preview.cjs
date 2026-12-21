// Package the offline web sample without a server, dependency install or remote fonts.
const path=require('node:path'),fs=require('node:fs')
const root=path.resolve(__dirname,'..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replaceAll('\r\n','\n')
const cards=Object.create(null)
for(const line of read('data/readings.tsv').split('\n')){
  if(!line||line.startsWith('#'))continue
  const [head,,,sense,example,zh,id]=line.split('\t')
  cards[id||head]??=[sense,example,zh]
}
const source=read('demo/index.html').replace('</html>',()=>'<!--\n'+read('LICENSE')+'-->\n</html>')
const code=Array.from(source.matchAll(/<script src="([^"]+)"><\/script>/g),m=>read('demo/'+m[1]))
code.unshift('globalThis.previewExamples='+JSON.stringify(cards))
const js=code.join('\n;\n')
new Function(js)
const style=read('demo/preview.css')
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('base64')
const png=fs.readFileSync(path.join(root,'assets/AppIcon.png')).toString('base64')
const page=source.replaceAll('../assets/AppIcon.png','data:image/png;base64,'+png)
  .replace(/<script src="[^"]+"><\/script>\n?/g,'')
  .replace('<link rel="stylesheet" href="preview.css">',()=>'<style>'+style+'</style>')
  .replace('</body>',()=>'<script>'+js+'</script></body>')
  .replace("script-src 'self'; style-src 'self'; img-src 'self' data:","script-src 'sha256-"+hash(js)+"'; style-src 'sha256-"+hash(style)+"'; img-src data:")
const file=path.join(root,'out','Wortspur-Try-0.4.1.html')
if(!page.includes('default-src \'none\'')||/<script src|<(?:link|img)[^>]+(?:href|src)="(?!data:)/.test(page)||/<\/script/i.test(js))throw Error('Unexpected asset or tag')
fs.mkdirSync(path.dirname(file),{recursive:true})
fs.writeFileSync(file,page)
console.log('Offline web sample',Object.keys(cards).length,'bilingual entries and sense IDs,',Buffer.byteLength(page),'bytes')
