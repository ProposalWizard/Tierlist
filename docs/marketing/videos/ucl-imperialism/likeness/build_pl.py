"""Build pl-past-present-imperialism/data/likeness.json keyed by side ("<Club> Present"/"<Club> Past").
Present = top 20 by ovr, Past = all 22. A man already in the UCL likeness reuses that entry; everyone else comes from
judgments_pl.txt (eyeballed, sheet N idx I -> Nth block of 20 in meta_pl.json order) + meta_pl.json + extra_pl.json + foot_pl.json.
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
F=json.load(open(HERE+'/foot_pl.json')); LEFT=set(F['left']); BOTH=set(F['both'])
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
    foot='left' if n in LEFT else 'both' if n in BOTH else 'right'
    src=(e.get('src')+'; ' if e.get('src') else 'height: not found; ')+'foot: general knowledge (unverified), right = default'
    rec[n]=dict(skinTone=SKIN[sk],hairColour=hc(h),hairStyle=hs,facialHair=FH[fh],foot=foot,heightCm=e.get('heightCm'),
        source={'photo':m.get('img'),'photoPage':m.get('page'),'footHeight':src},confidence=conf)
pl=json.load(open(V+'pl-past-present-imperialism/data/squads.json'))
out={'_why':"Likeness table for the PL Past and Present sides (skin tone, hair, facial hair, preferred foot, height) so the 3D players resemble the real footballers. Present = top 20 by ovr, Past = all 22. Skin/hair/facial hair judged by eye from Wikipedia/Wikimedia photos on labelled contact sheets; legends are judged to their playing era where the photo is recent (confidence medium or low). Men already in the UCL table reuse that entry. Low confidence = no/old/tiny photo, judged from knowledge. skinTone uses the game's ids (lib/star/playerIdentity.ts SKIN_TONES). Foot is general knowledge, unverified.",
     '_built':datetime.date.today().isoformat()}
miss=[];cnt=0;low=0
for s,v in pl.items():
    pp=v['players'] if v['era']=='past' else sorted(v['players'],key=lambda p:-p['ovr'])[:20]
    d={}
    for p in pp:
        n=p['name']; r=rec.get(n) or uby.get(n)
        if not r: miss.append((s,n)); continue
        d[n]=r; cnt+=1; low+=r['confidence']=='low'
    out[s]=d
json.dump(out,open(V+'pl-past-present-imperialism/data/likeness.json','w'),ensure_ascii=False,indent=1)
print(cnt,'player entries;',low,'low;',len(miss),'missing',miss[:10])
