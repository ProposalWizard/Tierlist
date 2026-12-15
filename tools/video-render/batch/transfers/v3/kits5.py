import urllib.request,sys
from ddgs import DDGS
Q={'palace':'Crystal Palace 26-27 Home Kit Released Footy Headlines','tottenham':'Tottenham 26-27 Home Kit Released Footy Headlines','psg2':'Paris Saint-Germain 26-27 Home Kit Released Footy Headlines','tottenham2':'Tottenham Hotspur 2026-27 Home Kit Football Kit Archive','palace2':'Crystal Palace FC 2026-27 Home Kit Football Kit Archive','psg3':'Paris Saint-Germain FC 2026-27 Home Kit Football Kit Archive'}
for k,q in Q.items():
    got=0;seen=set()
    for be in ['google','yahoo','bing','brave']:
        if got>=4:break
        try:rs=DDGS().images(q,max_results=15,backend=be)
        except Exception:continue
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
