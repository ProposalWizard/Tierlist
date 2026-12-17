"""Wikidata heights (P2048) for the PL extension. qids are in meta_pl.json. Writes extra_pl.json {name: {heightCm, src}}."""
import json,sys
sys.path.insert(0,'.')
from fetch_photos import *
meta=json.load(open(OUT+'/meta_pl.json'))
ep=OUT+'/extra_pl.json'
ex=json.load(open(ep)) if os.path.exists(ep) else {}
q2n={}
for n,m in meta.items():
    if m.get('qid'): q2n.setdefault(m['qid'],[]).append(n)
ids=list(q2n)
for i in range(0,len(ids),50):
    d=json.loads(get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids='+'|'.join(ids[i:i+50])))
    for q,e in d.get('entities',{}).items():
        best=None
        for c in (e.get('claims') or {}).get('P2048') or []:
            try:
                v=c['mainsnak']['datavalue']['value']; amt=float(v['amount']); unit=v['unit'].rsplit('/',1)[-1]
                cm=amt if unit=='Q174728' else amt*100 if unit=='Q11573' else None
                if cm and 140<cm<220: best=round(cm)
            except Exception: pass
        for n in q2n[q]:
            if best: ex[n]={'heightCm':best,'src':'height: Wikidata '+q+' (P2048), same data as Wikipedia infobox'}
    json.dump(ex,open(ep,'w'),ensure_ascii=False,indent=1); print(i,flush=True)
print(len(ex),'heights of',len(ids))
