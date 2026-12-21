"""Filter a locally pinned public German Wiktionary snapshot for the offline German reader."""
from pathlib import Path
import gzip,hashlib,json,re,collections
root=Path(__file__).resolve().parents[1]
base=root/'build/dictionaries'
src=base/'de-extract.jsonl.gz'
with src.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()=='39ea559834e4cbcd2f1cc686037fc6ddc4590f29af94fd143292146ad9bf24c5'
word=re.compile(r'[a-zA-ZäöüÄÖÜßẞ][-a-zA-ZäöüÄÖÜßẞ]{0,40}[a-zA-ZäöüÄÖÜßẞ]').fullmatch
skip={'obsolete','archaic','vulgar','offensive','derogatory','proscribed','form-of','historical','dated','abbreviation','misspelling','slur','nonstandard','rare','pejorative','dialectal','regional','alternative','uncommon','no-gloss'}
pos={'adj','adv','verb','noun','pron','prep','intj','conj','det','num','particle','postp'}
stats=collections.Counter()
with gzip.open(src) as f,(base/'de-compact.jsonl').open('w',encoding='utf8',newline='\n') as out:
 for b in f:
  if b'"lang_code": "de"' not in b and b'"lang_code":"de"' not in b:continue
  x=json.loads(b)
  w=x.get('word','');classes=x.get('pos','')
  if classes not in pos or not word(w) or x.get('lang_code')!='de' or skip.intersection(x.get('tags',())):continue
  senses=[]
  for s in x.get('senses',()):
   if s.get('form_of') or s.get('alt_of') or skip.intersection(s.get('tags',())):continue
   g=' '.join(s.get('glosses',[])).strip()
   if not 3<=len(g)<=220 or any(z in g for z in ['http','[',']','<','>','\t','{','}','|','↗','⇒','siehe auch','„','“','¹','²']):continue
   examples=[]
   for e in s.get('examples',[]):
    t=e.get('text','').strip()
    if not 10<=len(t)<=125 or not t.endswith(('.','!','?')) or any(v in e for v in ('ref','author','title','year','url','source','work','date')):continue
    if any(c in t for c in '\r\n\t[]<>{}|„“”«»"…»‹›→@:/') or re.search(r'\d{2,}|http|\.{2}',t):continue
    examples.append(t)
   senses.append([g,examples[:5]])
  if not senses:continue
  allowed={'nominative','genitive','dative','accusative','present','past','subjunctive-ii','imperative','participle-2','comparative','superlative'}
  forms=sorted({u['form'] for u in x.get('forms',[]) if word(u.get('form','')) and allowed.intersection(u.get('tags',())) and
                not (skip|{'auxiliary','abbreviation','diminutive'}).intersection(u.get('tags',())) and u['form']!=w})
  forms=forms[:66]
  rec=[w,classes,x.get('tags',[]),senses[:10],forms]
  out.write(json.dumps(rec,ensure_ascii=False,separators=(',',':'))+'\n')
  stats['words']+=1
  stats['example']+=any(row[1] for row in senses)
  stats[classes]+=1
  if stats['words']%50000==0:print('Filtered',stats['words'],flush=True)
print(stats)
