"""PL extension: one lookup per UNIQUE player name (not already in the UCL likeness) from the PL Past & Present squads.
Present = top 20 by ovr; Past = all 22. Abbreviated sofifa names are expanded via aliases_pl.json.
Titles tried per man: alias, alias (footballer), alias (footballer, born Y-1/Y/Y+1) when age is known. Output .recordings/.../meta_pl.json"""
import json,sys,urllib.parse
sys.path.insert(0,'.')
from fetch_photos import *
R='/home/user/Tierlist/docs/marketing/videos/'
pl=json.load(open(R+'pl-past-present-imperialism/data/squads.json'))
u=json.load(open(R+'ucl-imperialism/data/likeness.json'))
have={n for c,v in u.items() if not c.startswith('_') for n in v}
AL=json.load(open('aliases_pl.json'))
info={}
for s,v in pl.items():
    pp=v['players'] if v['era']=='past' else sorted(v['players'],key=lambda p:-p['ovr'])[:20]
    for p in pp:
        if p['name'] in have: continue
        e=info.setdefault(p['name'],{'name':p['name'],'sides':[],'born':None})
        e['sides'].append(s)
        if p.get('age') and p.get('yr'): e['born']=p['yr']-p['age']
        elif p.get('age') and v['era']=='now': e['born']=2026-p['age']
mp=OUT+'/meta_pl.json'
meta=json.load(open(mp)) if os.path.exists(mp) else {}
todo=[n for n in info if n not in meta]
def cands(n):
    a=AL.get(n,n); b=info[n]['born']
    c=[a+' (footballer)',a]
    if b: c+=[f'{a} (footballer, born {y})' for y in (b-1,b,b+1)]
    return c
os.makedirs(OUT+'/photos_pl',exist_ok=True)
print(len(todo),'to do',flush=True)
for i in range(0,len(todo),10):
    ch=todo[i:i+10]; titles=[]
    for n in ch: titles+=cands(n)
    r=batch(list(dict.fromkeys(titles))[:50])
    for n in ch:
        best=None
        for t in cands(n):
            p=r.get(t)
            if p and fb(p) and (best is None or (p.get('thumbnail') and not best.get('thumbnail'))): best=p
            if best and best.get('thumbnail'): break
        m={'name':n,'sides':info[n]['sides'],'file':f"{OUT}/photos_pl/{slug(n)}.jpg",'page':None,'img':None,'alias':AL.get(n)}
        if best:
            m['page']='https://en.wikipedia.org/wiki/'+urllib.parse.quote(best['title'].replace(' ','_')); m['via_title']=best['title']; m['extract']=best.get('description',''); m['qid']=(best.get('pageprops') or {}).get('wikibase_item')
            th=(best.get('thumbnail') or {}).get('source')
            if th:
                try: open(m['file'],'wb').write(get(th)); m['img']=th.split('?')[0]
                except Exception as e: m['pending_url']=th; m['pending_img']=th.split('?')[0]
        meta[n]=m
    json.dump(meta,open(mp,'w'),ensure_ascii=False,indent=1); print(i,len(todo),flush=True)
