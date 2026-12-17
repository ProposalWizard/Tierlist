"""Second pass for players whose Wikipedia page was not found by exact title: try the squad name, an alias for squad
abbreviations, and '(footballer, born YYYY)' disambiguators from the squad age. Few batched calls (50 titles each)."""
import json,sys,urllib.parse
sys.path.insert(0,'.')
from fetch_photos import *
ALIAS={"Min Jae Kim":"Kim Min-jae","I. Konaté":"Ibrahima Konaté","Josvo Gvardiol":"Joško Gvardiol","Gabriel":"Gabriel Magalhães",
"R. Calafiori":"Riccardo Calafiori","Ebereche Eze":"Eberechi Eze","P. Hincapié":"Piero Hincapié","B. White":"Ben White","N. Madueke":"Noni Madueke",
"Daniel Olmo":"Dani Olmo","Kang In Lee":"Lee Kang-in","Wesley":"Wesley França","Daniel Santos Bragança":"Daniel Bragança","Bryan Ruíz":"Bryan Ruiz",
"In Beom Hwang":"Hwang In-beom","Han Beom Lee":"Lee Han-beom","Álvaro  Fernández":"Álvaro Fernández Carreras","L. Geertruida":"Lutsharel Geertruida",
"André-Franck Zambo Anguissa":"André-Frank Zambo Anguissa","C. Ünder":"Cengiz Ünder","Barış Yılmaz":"Barış Alper Yılmaz","G. Prömel":"Grischa Prömel",
"Mauro Junior":"Mauro Júnior","Fábio  Silva":"Fábio Silva","Luis Henrique":"Luis Henrique","Santiago  Veiga":"Santiago Veiga","Luiz  Júnior":"Luiz Júnior",
"Sergio Altimira Clavell":"Sergio Altimira","Eduardo Filipe Quaresma":"Eduardo Quaresma","Alexis Tibidi":"Alexis Tibidi","Antony":"Antony","Koke":"Koke",
"Alisson":"Alisson Becker","Carlos Eduardo":"Carlos Eduardo","Ederson":"Ederson","Natan":"Natan"}
meta=json.load(open(OUT+'/meta.json'))
sq=json.load(open(ROOT+'/docs/marketing/videos/ucl-imperialism/data/squads.json'))
age={(c,p['name']):p['age'] for c,v in sq.items() for p in v['players']}
todo=[k for k,m in meta.items() if not m['page'] and not m.get('tried2')]
print(len(todo),'to try',flush=True)
def cands(m):
    n=ALIAS.get(m['name'],m['name']).replace('  ',' '); a=age[(m['club'],m['name'])]; y=2026-a
    c=[n+' (footballer)',n]+[f'{n} (footballer, born {yy})' for yy in (y-1,y,y+1)]
    if n!=m['name']: pass
    return c
per=10
for i in range(0,len(todo),per):
    chunk=todo[i:i+per]; titles=[]; owner={}
    for k in chunk:
        for t in cands(meta[k]): titles.append(t); owner.setdefault(t,[]).append(k)
    titles=list(dict.fromkeys(titles))[:50]
    r=batch(titles)
    for k in chunk:
        m=meta[k]; m['tried2']=True
        best=None
        for t in cands(m):
            p=r.get(t)
            if p and fb(p) and (best is None or (p.get('thumbnail') and not best.get('thumbnail'))): best=p
            if best and best.get('thumbnail'): break
        if best:
            m['page']='https://en.wikipedia.org/wiki/'+urllib.parse.quote(best['title'].replace(' ','_')); m['extract']=best.get('description',''); m['qid']=(best.get('pageprops') or {}).get('wikibase_item'); m['via']='alias/born'; m['via_title']=best['title']
            th=(best.get('thumbnail') or {}).get('source')
            if th:
                try: open(m['file'],'wb').write(get(th)); m['img']=th.split('?')[0]
                except Exception as e: m['pending_url']=th; m['pending_img']=th.split('?')[0]
    json.dump(meta,open(OUT+'/meta.json','w'),ensure_ascii=False,indent=1); print(i,flush=True)
for k,m in meta.items():
    if m.get('pending_url') and not m['img']:
        try: open(m['file'],'wb').write(get(m['pending_url'])); m['img']=m['pending_img']
        except Exception as e: print('pending',m['name'])
json.dump(meta,open(OUT+'/meta.json','w'),ensure_ascii=False,indent=1)
print(sum(1 for m in meta.values() if not m['img']),'without photo')
