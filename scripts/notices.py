"""Build binary notices from the actual dependency. Never change the vendored headers."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
quick=root/'vendor/quickjs'
def collect():
    code=(root/'LICENSE').read_text(encoding='utf8').strip()
    source='\n'.join((quick/p).read_text(encoding='utf8') for p in ('quickjs-amalgam.c','quickjs.h','quickjs-libc.h'))
    base=(quick/'LICENSE').read_text(encoding='utf8').strip()
    authors=sorted(set(re.findall(r'^\s*\*\s+(Copyright \(c\) .+)$',source,re.M)))
    missing=[line for line in authors if line not in base]
    notice=source.split('UNICODE LICENSE V3\n',1)[1].split('*/',1)[0].strip()
    assert 'Marcin Kolny' in '\n'.join(missing) and 'Unicode, Inc.' in notice
    assert 'authorization of the copyright holder.' in notice and 'Permission is hereby granted' in base
    sections=[code,'QuickJS-NG and embedded components',base.split('Permission is hereby',1)[0].rstrip(),
              '\n'.join(missing),'Permission is hereby'+base.split('Permission is hereby',1)[1],
              'UNICODE LICENSE V3',notice,'Dictionary data is under CC BY-SA 4.0. See NOTICE.md and READINGS.md.']
    result='\n\n'.join(sections)+'\n'
    assert all(x in result for x in authors)
    return result.encode('utf8')
if __name__=='__main__':
    p=root/'build/Notices.txt'
    p.parent.mkdir(exist_ok=True)
    p.write_bytes(collect())
    print('Wortspur, QuickJS-NG, Unicode and dictionary notices prepared.')
