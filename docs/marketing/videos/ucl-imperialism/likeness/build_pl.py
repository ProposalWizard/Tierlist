"""Build pl-past-present-imperialism/data/likeness.json keyed by side ("<Club> Present"/"<Club> Past").
Every man in squads.json, Past and Present (25 Dec 2026; before that Present was the top 20 by ovr). A man already in the UCL likeness reuses
that entry; everyone else comes from judgments_pl.txt (eyeballed, sheet N idx I -> Nth block of 20 in meta_pl.json order) + meta_pl.json + extra_pl.json.
The foot of EVERY man comes from foot_pl.json (left / both, everyone else right), with where it was checked.
Run: python3 build_pl.py"""
import json,os,datetime
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(HERE+'/../../../../..')
OUT=ROOT+'/.recordings/ucl-imperialism/likeness'
V=ROOT+'/docs/marketing/videos/'
SKIN=dict(P='porcelain',F='fair',L='light',T='tan',O='olive',B='brown',D='deep',K='dark')
HC=dict(bk='black',db='dark-brown',br='brown',lb='light-brown',bl='blonde',gi='ginger',gr='grey')
FH=dict(n='none',s='stubble',b='beard',m='moustache',g='goatee')
CF=dict(H='high',M='medium',L='low')
hc=lambda x:'dyed-'+x[3:] if x.startswith('dy-') else HC[x]
meta=json.load(open(OUT+'/meta_pl.json')); names=list(meta)
extra=json.load(open(OUT+'/extra_pl.json')) if os.path.exists(OUT+'/extra_pl.json') else {}
F=json.load(open(HERE+'/foot_pl.json')); LEFT=set(F['left']); BOTH=set(F['both']); FSRC=F.get('source',{})
foot=lambda n:'left' if n in LEFT else 'both' if n in BOTH else 'right'
fsrc=lambda n:'foot: '+FSRC.get(n,F['_source'])
RENAME={'Eberechi Eze':'Ebereche Eze','Ian Maatsen':'Ian  Maatsen'}   # spelt right in squads.json now, the old way in the UCL likeness
ucl=json.load(open(V+'ucl-imperialism/data/likeness.json'))
uby={}
for c,v in ucl.items():
    if c.startswith('_'): continue
    for n,r in v.items(): uby.setdefault(n,r)
rec={}
for ln in open(HERE+'/judgments_pl.txt'):
    if ln.startswith('#') or not ln.strip(): continue
    s,i,sk,h,hs,fh,cf=ln.split()
    n=names[int(s)*20+int(i)-1]; m=meta[n]; e=extra.get(n,{})
    conf=CF[cf]
    if not m.get('img'): conf='low'
    src=(e.get('src')+'; ' if e.get('src') else 'height: not found; ')+fsrc(n)
    rec[n]=dict(skinTone=SKIN[sk],hairColour=hc(h),hairStyle=hs,facialHair=FH[fh],foot=foot(n),heightCm=e.get('heightCm'),
        source={'photo':m.get('img'),'photoPage':m.get('page'),'footHeight':src},confidence=conf)
pl=json.load(open(V+'pl-past-present-imperialism/data/squads.json'))
out={'_why':"Likeness table for the PL Past and Present sides (skin tone, hair, facial hair, preferred foot, height) so the 3D players resemble the real footballers. Every man in squads.json. Skin, hair and facial hair are judged by eye on labelled contact sheets, from Wikipedia/Wikimedia photos, photos of the man in that club's shirt (sporting-heroes.net), and club or fotmob.com portraits for a few of today's men; a man whose photo is from after his playing days is judged as he looked at that club (confidence medium); low = no photo or a very old or small one, judged from knowledge. Men already in the UCL table reuse that entry. skinTone uses the game's ids (lib/star/playerIdentity.ts SKIN_TONES). Foot was checked man by man on 25 Dec 2026 against two football game data sets, Wikipedia and other pages: source.footHeight says which, and says so when it is knowledge only.",
     '_built':datetime.date.today().isoformat()}
miss=[];cnt=0;low=0
for s,v in pl.items():
    d={}
    for p in v['players']:
        n=p['name']; r=rec.get(n) or uby.get(n) or uby.get(RENAME.get(n))
        if not r: miss.append((s,n)); continue
        r=json.loads(json.dumps(r)); r['foot']=foot(n); fh=r.setdefault('source',{}).get('footHeight') or 'height: see the UCL likeness'
        if not r.get('heightCm') and extra.get(n,{}).get('heightCm'): r['heightCm']=extra[n]['heightCm']; fh=extra[n]['src']
        r['source']['footHeight']=fh.split('; foot:')[0].split('; foot')[0]+'; '+fsrc(n)
        d[n]=r; cnt+=1; low+=r['confidence']=='low'
    out[s]=d
json.dump(out,open(V+'pl-past-present-imperialism/data/likeness.json','w'),ensure_ascii=False,indent=1)
print(cnt,'player entries;',low,'low;',len(miss),'missing',miss[:10])
