"""Second pass: players with no photo -> search Wikipedia for 'name footballer', take first footballer page with thumbnail,
requiring the club name or national team in the extract is NOT enforced; we show the extract in meta for review."""
import json,sys,urllib.parse,re
sys.path.insert(0,'.')
from fetch_photos import *
meta=json.load(open(OUT+'/meta.json'))
miss=[k for k,m in meta.items() if not m['img']]
print(len(miss),'misses')
for k in miss:
    m=meta[k]; n=m['name']
    try:
        q=json.loads(get('https://en.wikipedia.org/w/api.php?action=query&format=json&list=search&srlimit=5&srsearch='+urllib.parse.quote(n+' footballer '+m['club'])))['query']['search']
        cands=[h['title'] for h in q]
        if not cands: continue
        r=batch(cands)
        for t in cands:
            p=r[t]
            if fb(p) and (p.get('thumbnail')):
                th=p['thumbnail']['source']
                open(m['file'],'wb').write(get(th)); m['img']=th.split('?')[0]
                m['page']='https://en.wikipedia.org/wiki/'+urllib.parse.quote(p['title'].replace(' ','_')); m['extract']=p.get('description','');m['qid']=(p.get('pageprops') or {}).get('wikibase_item'); m['via']='search'
                break
    except Exception as e: print(n,e)
    json.dump(meta,open(OUT+'/meta.json','w'),ensure_ascii=False,indent=1)
print(sum(1 for m in meta.values() if not m['img']),'still missing')
