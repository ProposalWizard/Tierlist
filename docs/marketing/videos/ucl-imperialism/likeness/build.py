"""Build data/likeness.json from judgments.txt (eyeballed from contact sheets) + .recordings meta.json (photo sources)
+ extra.json (foot/height, optional, in .recordings). Run: python3 build.py"""
import json,os,datetime
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(HERE+'/../../../../..')
OUT=ROOT+'/.recordings/ucl-imperialism/likeness'
SKIN=dict(P='porcelain',F='fair',L='light',T='tan',O='olive',B='brown',D='deep',K='dark')
HC=dict(bk='black',db='dark-brown',br='brown',lb='light-brown',bl='blonde',gi='ginger',gr='grey')
FH=dict(n='none',s='stubble',b='beard',m='moustache',g='goatee')
CF=dict(H='high',M='medium',L='low')
def hc(x): return 'dyed-'+x[3:] if x.startswith('dy-') else HC[x]
meta=json.load(open(OUT+'/meta.json'))
extra=json.load(open(OUT+'/extra.json')) if os.path.exists(OUT+'/extra.json') else {}
FOOT=json.load(open(HERE+'/foot.json'))['men']   # club|name: [foot, where it was checked]
slug=lambda c:c.replace(' ','_').replace('/','_')
byclub={}
for k,m in meta.items(): byclub.setdefault(slug(m['club']),[]).append(m)
res={}; seen=set()
for ln in open(HERE+'/judgments.txt'):
    if ln.startswith('#') or not ln.strip(): continue
    c,i,sk,h,hs,fh,cf=ln.split()
    m=byclub[c][int(i)-1]
    e=extra.get(m['club']+'|'+m['name'],{})
    photo=m['img'] and m.get('page') and {'image':m['img'],'page':m['page']}
    conf=CF[cf]
    if not m['img']: conf='low'
    foot,how=FOOT.get(m['club']+'|'+m['name'],('right',None))
    src=(e.get('src')+'; ' if e.get('src') else 'height: not found; ')+('foot: '+how+' (25 Dec 2026)' if how else 'foot: not found, right = default')
    rec=dict(skinTone=SKIN[sk],hairColour=hc(h),hairStyle=hs,facialHair=FH[fh],
             foot=foot,heightCm=e.get('heightCm'),
             source={'photo':m['img'],'photoPage':m.get('page'),'footHeight':src},confidence=conf)
    res.setdefault(m['club'],{})[m['name']]=rec; seen.add((m['club'],m['name']))
missing=[k for k,m in meta.items() if (m['club'],m['name']) not in seen]
out={'_why':"Likeness table so the 3D players resemble the real footballers (skin tone, hair, facial hair, preferred foot, height). Skin/hair/facial hair were judged by eye from recent Wikipedia/Wikimedia photos on labelled contact sheets; foot from EA player data and fotmob.com (checked 25 Dec 2026), height from Wikipedia/Wikidata/own knowledge, as noted per player. skinTone uses the game's ids (lib/star/playerIdentity.ts SKIN_TONES). Low confidence = old/missing/tiny photo.",
     '_built':datetime.date.today().isoformat()}
out.update(res)
json.dump(out,open(ROOT+'/docs/marketing/videos/ucl-imperialism/data/likeness.json','w'),ensure_ascii=False,indent=1)
print(sum(len(v) for v in res.values()),'players;',len(missing),'unjudged')
