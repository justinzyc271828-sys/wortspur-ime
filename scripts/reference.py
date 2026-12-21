"""Build the optional explicit noun reference from pinned, separately licensed data."""
from pathlib import Path
from collections import defaultdict
import csv, hashlib, json, re, struct, subprocess, sys

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data'/'reference.tsv'
RAW=ROOT/'build'/'dictionaries'
PACK=ROOT/'build'/'reference.bin'
DIGESTS={'zhde0.jsonl':'98059fe15cc65fd001563ccad2c0da52fa2d5fd544dc60f14ee8df07a71e31a6',
         'zhde1.jsonl':'23d2aa077faaa72de3decca63136fb794a5c83a9d827cafd16de102f336d562a',
         'nouns.csv':'7b34ca76bb753fa5d3d2b683ecc987824ae874b375ac999a797074fafba2768e',
         'handedict.u8':'686cec1706ae2ea68302bf805c1c81f5e6aae35f04d853e7dc2657b4e16d1b32'}
def fold(word):
    return word.lower().replace('ä','ae').replace('ö','oe').replace('ü','ue').replace('ß','ss').replace('-','')

def extract():
    import opencc
    sys.path.insert(0,str(ROOT/'build'/'checks-deps'))
    import pypinyin
    converter=opencc.OpenCC('t2s')
    for name,digest in DIGESTS.items():
        assert hashlib.sha256((RAW/name).read_bytes()).hexdigest()==digest,name
    core=set(json.loads(subprocess.check_output(['node','-e',
        "require('./app/lexicon.js');console.log(JSON.stringify(Wortspur.entries.flatMap(e=>[e.word,e.plural])))"],cwd=ROOT)))
    # A Chinese headword can name unrelated German senses. Use HanDeDict
    # to check a pair, never to select a German word's Chinese meaning.
    confirm=set()
    with (RAW/'handedict.u8').open(encoding='utf8') as f:
        for line in f:
            if line.startswith('#') or '(u.E.)' in line: continue
            m=re.match(r'^\S+ ([\u4e00-\u9fff]{2,8}) \[.*?\] /(.*)/\s*$',line)
            if not m:continue
            for sense in m[2].split('/')[:6]:
                value=sense.split('; Bsp.:')[0].strip()
                if '(S' not in value:continue
                for item in value.split(' (')[0].split(', '):
                    if re.fullmatch('[A-ZÄÖÜ][A-Za-zäöüÄÖÜß-]{2,34}',item):confirm.add((item,m[1]))
    senses=defaultdict(set)
    for file in ['zhde0.jsonl','zhde1.jsonl']:
        with (RAW/file).open(encoding='utf8') as f:
            for line in f:
                if '"noun"' not in line:continue
                x=json.loads(line)
                word=x.get('word','')
                if x.get('lang_code')!='de' or x.get('pos')!='noun' or word in core or \
                    not re.fullmatch('[A-ZÄÖÜ][a-zäöüß]{2,34}',word):continue
                tags=set(x.get('tags',[]))
                if tags & {'obsolete','plural','form-of','abbreviation','archaic','vulgar','pejorative'}:continue
                sense=(x.get('senses') or [{}])[0]
                if sense.get('form_of') or sense.get('alt_of'):continue
                gloss=converter.convert((sense.get('glosses') or [''])[0]).strip()
                gender={key for key,value,symbol in [('n','neuter','中'),('f','feminine','阴'),('m','masculine','阳')]
                        if value in tags or gloss.startswith('〈'+symbol+'〉')}
                if len(gender)>1:continue
                gloss=re.sub(r'^〈[中阴阳]〉\s*','',gloss)
                zh=re.split('[，,、；;/]',gloss)[0].strip()
                if not re.fullmatch('[\u4e00-\u9fff]{2,7}',zh) or re.search(r'的$|一种|某种|名词|复数|单数|转义|贬义|粗俗|口语|音译|形容词|缩写|比喻',zh):continue
                senses[word].add((zh,next(iter(gender),'')))
    rows=defaultdict(set)
    excluded=set()
    with (RAW/'nouns.csv').open(encoding='utf8') as f:
        for r in csv.DictReader(f):
            word=r['lemma']
            if word not in senses:continue
            if r['pos']!='Substantiv' or r['genus'] not in ('m','f','n') or r['genus 1']:
                excluded.add(word);continue
            if any(r[case+' singular']!=word for case in ['nominativ','akkusativ','dativ']):continue
            pl=r['nominativ plural']
            if not re.fullmatch(r'[A-ZÄÖÜ][A-Za-zäöüÄÖÜß-]{2,38}',pl) or r['akkusativ plural']!=pl or \
                r['dativ plural']!=pl+('' if pl.endswith(('n','s')) else 'n'):pl=''
            rows[word].add((r['genus'],pl))
    out=[];agreed=0
    for word,forms in sorted(rows.items()):
        if len(forms)!=1 or word in excluded or len(senses[word])!=1:continue
        gender,pl=next(iter(forms));zh,stated=next(iter(senses[word]))
        if stated and stated!=gender:continue
        independent=(word,zh) in confirm
        if not independent:continue
        py=''.join(pypinyin.lazy_pinyin(zh))
        if not re.fullmatch('[a-z]{3,36}',py):continue
        out.append((word,gender,pl,zh,py))
        agreed+=independent
    DATA.parent.mkdir(exist_ok=True)
    DATA.write_bytes(''.join('\t'.join(v)+'\n' for v in out).encode())
    print('Extracted',len(out),'separately licensed reference nouns,',agreed,'matching independent pairs')

def pack():
    canonical=DATA.read_text(encoding='utf8').splitlines()
    rows=[row.split('\t') for row in canonical]
    assert rows==sorted(rows) and len(rows)==len({r[0] for r in rows})
    terms=defaultdict(list)
    for i,(word,gender,plural,zh,py) in enumerate(rows):
        assert re.fullmatch('[A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]{2,34}',word) and gender in ('m','f','n')
        assert not plural or re.fullmatch('[A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]{2,38}',plural)
        assert re.fullmatch('[\u4e00-\u9fff]{2,8}',zh) and re.fullmatch('[a-z]{3,36}',py)
        for key in set(filter(bool,['='+word,fold(word),fold(plural),zh,py])):
            terms[key].append(i)
    # The on-disk map is sorted by UTF-8 bytes. Windows maps it read-only.
    # A lookup touches a few strings and up to six rows, never all the data.
    pack32=lambda n: struct.pack('<I',n)
    data=bytearray()
    def append(value):
        offset=len(data)
        data.extend(value+b'\0')
        return pack32(offset)
    records=[append(json.dumps(r,ensure_ascii=False,separators=(',',':')).encode('utf8')) for r in rows]
    index=bytearray()
    keys=sorted(terms)
    ordinals=[]
    for key in keys:
        refs=sorted(terms[key],key=lambda i:(fold(rows[i][0])!=key,len(rows[i][0]),i))[:6]
        index.extend(append(key.encode()+b'\0'+bytes([len(refs)])+b''.join(records[i] for i in refs)))
        ordinals.append(refs[0] if len(refs)==1 else refs)
    # String rows and sorted key/ordinal vectors avoid thousands of dynamic
    # maps and form normalizations while the phone is starting the keyboard.
    portable=DATA.with_suffix('.json')
    raw=json.dumps([canonical,keys,ordinals],ensure_ascii=False,separators=(',',':')).encode()
    if not portable.exists() or portable.read_bytes()!=raw:portable.write_bytes(raw)
    result=pack32(len(terms))+index+data
    PACK.parent.mkdir(exist_ok=True)
    if not PACK.exists() or PACK.read_bytes()!=result:PACK.write_bytes(result)
    print(len(rows),'lemmas,',len(terms),'keys,',len(result),'bytes, SHA256',hashlib.sha256(result).hexdigest())
    print('Portable index',len(raw),'bytes',hashlib.sha256(raw).hexdigest())

if __name__=='__main__':
    if sys.argv[1:]==['--extract']:extract()
    elif sys.argv[1:]:raise SystemExit('Expected no option, or --extract for a fresh data extraction')
    pack()
