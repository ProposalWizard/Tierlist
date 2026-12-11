import urllib.request,time,sys
from ddgs import DDGS
Q={'milan':'AC Milan 2026-27 home kit','bayern':'Bayern Munich 2026-27 home kit','barcelona':'FC Barcelona 2026-27 home kit','psv':'PSV Eindhoven 2026-27 home kit','realmadrid':'Real Madrid 2026-27 home kit','psg':'PSG 2026-27 home kit','manunited':'Manchester United 2026-27 home kit','arsenal':'Arsenal 2026-27 home kit'}
import os
for k,q in Q.items():
    got=0;seen=set()
    for be in ['google','yahoo','bing','brave']:
        if got>=4:break
        try:rs=DDGS().images(q,max_results=15,backend=be)
        except Exception as e:continue
        for r in rs:
            if got>=4:break
            if r['image'] in seen:continue
            seen.add(r['image'])
            try:
                d=urllib.request.urlopen(urllib.request.Request(r['image'],headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
                if len(d)<20000:continue
                open(f'kit/{k}_{got}.img','wb').write(d);open(f'kit/{k}_{got}.txt','w').write(r['title']+' | '+r['image']);got+=1
            except Exception:pass
    print(k,got,flush=True)
