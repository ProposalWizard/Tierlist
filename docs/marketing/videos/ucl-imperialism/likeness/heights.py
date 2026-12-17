"""Heights from Wikidata (P2048) for every player with a Wikipedia page (qid saved in meta.json). 50 ids per call.
Writes .recordings/.../extra.json {club|name: {heightCm, src}}. Foot is merged in build.py from foot.json."""
import json,sys,urllib.parse
sys.path.insert(0,'.')
from fetch_photos import *
meta=json.load(open(OUT+'/meta.json'))
need=[k for k,m in meta.items() if m.get('qid')]
ex=json.load(open(OUT+'/extra.json')) if os.path.exists(OUT+'/extra.json') else {}
q2k={}
for k in need: q2k.setdefault(meta[k]['qid'],[]).append(k)
ids=list(q2k)
for i in range(0,len(ids),50):
    chunk=ids[i:i+50]
    d=json.loads(get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids='+'|'.join(chunk)))
    for q,e in d.get('entities',{}).items():
        cl=(e.get('claims') or {}).get('P2048') or []
        best=None
        for c in cl:
            try:
                v=c['mainsnak']['datavalue']['value']; amt=float(v['amount']); unit=v['unit'].rsplit('/',1)[-1]
                cm=amt if unit=='Q174728' else amt*100 if unit=='Q11573' else None
                if cm and 140<cm<220: best=round(cm)
            except Exception: pass
        for k in q2k[q]:
            if best: ex[k]={'heightCm':best,'src':'height: Wikidata '+q+' (P2048), same data as Wikipedia infobox'}
    json.dump(ex,open(OUT+'/extra.json','w'),ensure_ascii=False,indent=1); print(i,flush=True)
print(len(ex),'heights of',len(need))
