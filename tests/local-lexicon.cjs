// Optional private cross-check against the owner's installed German spelling file.
// Emit only counts. Neither the raw file nor any words from it go into a package.
const fs=require('node:fs'),assert=require('node:assert/strict')
require('../build/native.js')
const words=fs.readFileSync(process.argv[2],'latin1').split(/\r?\n/).slice(1)
  .map(x=>x.split(/[\/\t]/)[0]).filter(x=>/^[A-Za-zäöüßÄÖÜ-]{2,42}$/.test(x))
const known=new Set(words.map(x=>x.toLowerCase()))
assert.ok(known.has('fahren')&&known.has('schmetterling'))
const cues=new Set(Wortspur.entries.flatMap(e=>e.py))
let allowed=0,collisions=0
for(const word of cues){
  const offered=['mit ','Ich ','das '].some(p=>wortspurCommand('inspect',p+word,'').items[0]?.space)
  if(offered){allowed++;if(known.has(word))collisions++}
}
console.log({heads:words.length,unique:known.size,aliases:cues.size,allowed,collisions})
assert.equal(collisions,0)
