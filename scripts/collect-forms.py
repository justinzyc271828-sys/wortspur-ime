"""Build an unambiguous German inflection table from LanguageTool and Morphy."""
from pathlib import Path
from readings import root,data,letters
from itertools import groupby
from collections import Counter
import gzip,hashlib
base=root/'build/dictionaries/pos'
with (base/'german-pos-dict-1.2.4.jar').open('rb') as f:
    assert hashlib.file_digest(f,'sha256').hexdigest()=='56f0b00adb704cbc1e86776b45f6890efe90685ab370a34b5b299593cdcaae22'
def common(tags):
    # Keep only facts shared by all parses for a surface, never select the first case by accident.
    if 'SUB' in tags:
        number='复数' if 'PLU' in tags else '单数' if 'SIN' in tags else ''
        case=next((v for k,v in [('NOM','第一格'),('GEN','第二格'),('DAT','第三格'),('AKK','第四格')] if k in tags),'')
        return case+number
    if 'VER' in tags:
        if 'PA2' in tags:return '第二分词'
        if 'PA1' in tags:return '第一分词'
        tense=next((v for k,v in [('PRÄ','现在时'),('PRT','过去时'),('KJ1','第一虚拟式'),('KJ2','第二虚拟式'),('IMP','命令式')] if k in tags),'')
        return tense
    if 'ADJ' in tags:
        return '比较级' if 'KOM' in tags else '最高级' if 'SUP' in tags else ''
    return ''
def lines(f):
    for s in f:
        word,head,tag=s.rstrip('\n').split('\t')
        if tag.startswith(('SUB:','VER:','ADJ:')):yield word,head,tag
results={}
with gzip.open(base/'analyses.tsv.gz','rt',encoding='utf8') as f:
    for word,group in groupby(lines(f),lambda x:x[0]):
        if not letters(word):continue
        parses=[(k,t) for w,k,t in group if letters(k)]
        if not parses:continue
        head=parses[0][0]
        if word==head or any(k!=head for k,t in parses):continue
        tag=common(set.intersection(*(set(t.split(':')) for k,t in parses)))
        if word in results:raise ValueError('Nonconsecutive forms')
        results[word]=(head,tag)
print('Unambiguous forms',len(results),Counter(t for _,t in results.values()))
print('Check',[(k,results.get(k)) for k in ['gefahren','Streichhölzern','Kindern','Bücher','Bänke','liest','geschrieben','hätte','fährst','gingen']])
with (data/'forms-de.tsv.gz').open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,compresslevel=9,mtime=0) as out:
    for w,(h,t) in sorted(results.items()):
        out.write((w+'\t'+h+'\t'+t+'\n').encode())
