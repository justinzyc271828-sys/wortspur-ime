"""Offline reading pack. --select is editorial, the default rebuild needs no Internet."""
from pathlib import Path
import sys,struct,hashlib,gzip,json,re,subprocess
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
data=root/'data'
source=data/'readings-de.tsv.gz'
user=data/'readings.tsv'
dest=root/'build/reader.wsg'
labels={'adj':'形容词','adv':'副词','verb':'动词','noun':'名词','pron':'代词','prep':'介词','intj':'感叹词','conj':'连词','det':'限定词','num':'数词','particle':'小品词','postp':'后置词'}
letters=re.compile('[a-zA-ZäöüÄÖÜßẞéÉ][-a-zA-ZäöüÄÖÜßẞéÉ]{0,40}[a-zA-ZäöüÄÖÜßẞéÉ]').fullmatch
def clean(s):
    return ' '.join(s.split())
def select():
    entries=defaultdict(list)
    forms=defaultdict(set)
    # Keep definitions and examples together. Prefer a concise example of
    # the same sense. Ignore quoted examples, cross-references and citations.
    with (root/'build/dictionaries/de-compact.jsonl').open(encoding='utf8') as f:
        for line in f:
            head,pos,tags,senses,variants=json.loads(line)
            sex=[a for g,a in [('masculine','der'),('feminine','die'),('neuter','das')] if g in tags]
            label=sex[0] if pos=='noun' and len(sex)==1 else labels[pos]
            for i,(definition,examples) in enumerate(senses):
                definition=clean(definition)
                if len(definition)>136 or definition.lower()==head.lower() or not any(c.islower() for c in definition):continue
                if definition.startswith(('siehe ','Siehe ','veraltet','Kurzform von:','Variante von:','andere Schreibweise','alternative Schreibweise')):continue
                words={w.lower() for w in [head]+variants}
                viable=[clean(t) for t in examples if len(t)<=103 and words.intersection(re.findall('[a-zäöüß-]+',t.lower()))]
                ex=min(viable,key=lambda x:(abs(len(x)-50),x),default='')
                entries[head].append((i+(not ex)*2,label,definition,ex))
            if head in entries:forms[head].update(variants)
    with source.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,compresslevel=9,mtime=0) as out:
        for head,items in sorted(entries.items()):
            items.sort(key=lambda r:r[0])
            top=items[0]
            # Distinct senses, with a second example only if well supported.
            second=next((r for r in items[1:] if r[3] and r[3]!=top[3] and r[2]!=top[2] and r[1]==top[1]),('','','',''))
            fields=(head,top[1],top[2],top[3],second[2],second[3],','.join(sorted(forms[head])))
            assert not any('\t' in s or '\0' in s or '\n' in s for s in fields)
            out.write(('\t'.join(fields)+'\n').encode('utf8'))
def rows():
    readings,aliases={},{}
    with gzip.open(source,'rt',encoding='utf8') as f:
        for s in f:
            head,kind,de,example,nextDe,nextEx,variants=s.rstrip('\n').split('\t')
            assert letters(head) and head not in readings and de
            readings[head]=[[head,kind,'',de,example,'','wiki']]
            if nextEx:readings[head].append([head,kind,'',nextDe,nextEx,'','wiki'])
            for form in variants.split(','):
                if not form:continue
                assert letters(form)
                if aliases.setdefault(form,head)!=head:aliases[form]=''
    lessons=defaultdict(list)
    for item in user.read_text(encoding='utf8').splitlines():
        if not item or item.startswith('#'):continue
        head,kind,hint,definition,example,zh,identity=item.split('\t')
        assert all([head,kind,hint,definition,example,zh]) and len(example)<=103 and len(definition)<=136
        fields=[head,kind,hint,definition,example,zh,'ws']
        lessons[head].append(fields)
        if identity:
            assert identity not in lessons
            lessons[identity].append(fields)
    # Bind a phrase to its own teaching card. The generic verb's definition
    # can describe a different meaning (e.g. stellen versus eine Frage stellen).
    js="require('./app/lexicon.js');console.log(JSON.stringify(Wortspur.entries.filter(e=>e.chunk)))"
    chunks=json.loads(subprocess.check_output(['node','-e',js],cwd=root))
    for e in chunks:
        c=e['chunk']
        assert e['id'] not in readings and c['verb'] in c['example']
        readings[e['id']]=[[c['verb'],'搭配',e['zh'][0],e['word'],c['example'],c['zh'],'ws']]
    for head,cards in lessons.items():
        assert 1<=len(cards)<=3,head
        readings[head]=cards
    # Keep single-lemma analyses only. Conflicts between independent sources
    # remove a proposed mapping. A real headword always wins over an alias.
    markers={}
    with gzip.open(data/'forms-de.tsv.gz','rt',encoding='utf8') as f:
        for s in f:
            form,head,tag=s.rstrip('\n').split('\t')
            if form in readings:continue
            if aliases.setdefault(form,head)!=head:aliases[form]=''
            elif tag:markers[form]=tag
    return readings,{k:v for k,v in aliases.items() if v and k not in readings and v in readings},markers
def pack():
    entries,variants,markers=rows()
    data=bytearray()
    def append(s):
        assert '\0' not in s
        pos=len(data)
        data.extend(s.encode()+b'\0')
        return pos
    offsets={}
    for k in sorted(entries):
        text='\n'.join('\t'.join(row) for row in entries[k])
        assert len(text.encode())<=3072 and len(k.encode())<=150
        offsets[k]=append(text)
    offsets.update({k:offsets[v] for k,v in variants.items()})
    table=bytearray(b'WSG2'+struct.pack('<I',len(offsets)))
    for key in sorted(offsets):
        table.extend(struct.pack('<II',append(key),offsets[key]))
        append(markers.get(key,''))
    table.extend(data)
    dest.parent.mkdir(exist_ok=True)
    if not dest.exists() or dest.read_bytes()!=table:dest.write_bytes(table)
    words=[x for k,x in entries.items() if ':' not in k]
    print(json.dumps(dict(heads=len(words),withExample=sum(bool(x[0][4]) for x in words),extraForms=len(variants),
        formLabels=len(set(variants).intersection(markers)),bilingual=sum(x[0][6]=='ws' for x in words),senseKeys=len(entries)-len(words),bytes=len(table),
        sha256=hashlib.sha256(table).hexdigest())))
if __name__=='__main__':
    if sys.argv[1:]==['--select']:select()
    elif sys.argv[1:]:raise SystemExit('Expected --select or no argument')
    pack()
