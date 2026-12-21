"""Verify IME identity, editor fidelity, paired positions and actual start skew."""
from pathlib import Path
from statistics import median
import csv,json,sys
directory,mode,pairs,cadence,digest,*options=sys.argv[1:]
assert options in ([],['0'],['1'])
sync=options==['1']
folder=Path(directory)
def read(i,arm):
    p=folder/f'side-{i}-{arm}'
    log=p.with_suffix('.txt').read_text(encoding='utf8')
    assert 'sink=1' in log and ('profile=1' in log or arm=='candidate')
    if options:assert f'synchronized={int(sync)}' in log
    assert 'PASS active TSF profile' in log and 'exact chars=427' in log and f'target={arm} bits=64' in log
    with p.with_suffix('.csv').open(newline='') as f:
        records=[{k:int(v) for k,v in row.items()} for row in csv.DictReader(f)]
    assert len(records)==427 and len({(x['line'],x['step']) for x in records})==427
    if sync:assert all(y['tick']-x['tick']>=int(cadence)*1000-1 for x,y in zip(records,records[1:]))
    return records
def latency(row):return (row['dispatch']+row['paint']+row['drain'])/1000
def stats(samples):
    v=sorted(map(latency,samples))
    return dict(n=len(v),p50=round(median(v),4),p95=v[int((len(v)-1)*.95)],p99=v[int((len(v)-1)*.99)],
                maximum=v[-1],over40=sum(x>40 for x in v),over93=sum(x>93 for x in v),
                medianThreadCycles=median(x['cycles'] for x in samples))
def gap(a,b):return abs(a['tick']-b['tick'])/1000
def compare(rows):
    gaps=sorted(gap(a,b) for a,b in rows)
    return dict(wortspur=stats([a for a,b in rows]),pinyin=stats([b for a,b in rows]),
                medianStartSkew=round(median(gaps),4),p95StartSkew=gaps[int((len(gaps)-1)*.95)],
                medianPairedDelta=round(median(latency(a)-latency(b) for a,b in rows),4),
                bothOver40=sum(latency(a)>40 and latency(b)>40 for a,b in rows))
samples=[]
runs=[]
for i in range(1,int(pairs)+1):
    values=list(zip(read(i,mode),read(i,'pinyin'),strict=True))
    assert all(all(a[k]==b[k] for k in ('run','line','step','kind')) for a,b in values)
    samples.extend(values)
    runs.append(compare(values))
aligned=[(a,b) for a,b in samples if gap(a,b)<=15]
result=dict(mode=mode,cadenceMs=int(cadence),dllSha256=digest.lower(),
            schedule='per-character barrier, minimum cadence' if sync else 'shared initial epoch',
            method='Same-schedule x64 RichEdit WM_CHAR, repaint and immediate queue drain. Pooled median, other quantiles at floor((n-1)*q). No hardware, desktop presentation, composition or user response time.',
            all=compare(samples),within15ms=compare(aligned) if aligned else None,runs=runs)
(folder/'comparison.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
print('Pooled',result['all'])
print('Within 15 ms',result['within15ms'])
