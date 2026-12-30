#!/usr/bin/env python3
"""Builds the N to Z page's cards from the work folder. Run: python3 assemble.py <work folder>  (out/bXX.json, now/, fix/, shots/, clips/, notes/)"""
import json,glob,os,re,sys,shutil,base64,collections
from PIL import Image, ImageOps
N=sys.argv[1].rstrip('/')+'/'; here=os.path.dirname(os.path.abspath(__file__)); D=here+'/../'
items=json.load(open(N+'items.json')); order=[i['id'] for i in items]; names={i['id'][0]:i['group'] for i in items}
clean=lambda v: v.replace(' \u2014 ',', ').replace('\u2014',', ').replace(' \u2013 ',', ') if isinstance(v,str) else [clean(x) for x in v] if isinstance(v,list) else v
bad=[]; cards={}
notes={os.path.basename(f)[:-5]:json.load(open(f)) for f in glob.glob(N+'notes/*.json')}
pn=json.load(open(N+'now/notes.json')) if os.path.exists(N+'now/notes.json') else {}   # captions of the pictures made later
KEEP=('id','title','verdict','problem','now','nowPic','nowNote','fix','fixPic','fixNote','plan','size','question','options','sure','proof','links')
def put(src,out):
    im=Image.open(src).convert('RGB'); os.makedirs(D+os.path.dirname(out),exist_ok=True)
    w=640 if im.width<im.height else 1280
    if im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(D+out,quality=74,optimize=True); return out
for d in('now','fix','real'): shutil.rmtree(D+d,ignore_errors=True)
os.makedirs(D+'clips',exist_ok=True)
allc=[c for f in sorted(glob.glob(N+'out/*.json')) for c in json.load(open(f))]
for c in allc:
    c={k:clean(c.get(k)) for k in KEEP}; i=c['id']
    if i not in order: order.append(i)
    c['links']=re.findall(r'\b[N-Z]\d+\b',' '.join(map(str,c['links'] or [])))
    v=notes.get(i)
    for k,d in(('nowPic','now'),('fixPic','fix')):
        p=N+f'{d}/{i}.jpg'; c[k]=put(p,f'{d}/{i}.jpg') if os.path.exists(p) else None
    if c['nowPic'] and i in pn: c['nowNote']=clean(pn[i])
    if os.path.exists(N+f'shots/{i}-before.jpg'): c['nowPic']=put(N+f'shots/{i}-before.jpg',f'now/{i}.jpg'); c['nowNote']=(v or {}).get('beforeNote','')
    c['realPic']=put(N+f'shots/{i}.jpg',f'real/{i}.jpg') if v and os.path.exists(N+f'shots/{i}.jpg') else None
    c['built']={k:clean(v.get(k)) for k in('status','what','differs','check','numbers','seen')} if v and v.get('status') else None
    if v:
        for k in('ask','reply','clipNote','question','options','verdict','title','problem','now','fixNote'):
            if v.get(k): c[k]=clean(v[k])
        if v.get('pair'): c['nowPic']=None      # one picture that already shows before and after
        if v.get('films'): c['films']=v['films']
    c['clip']=None
    if os.path.exists(N+f'clips/{i}.mp4') and v: c['clip']=f'clips/{i}.mp4'
    for f in [i]+[x['src'][6:-4] for x in c.get('films',[])]:
        for e in('.mp4','.jpg'):
            if os.path.exists(N+'clips/'+f+e): shutil.copyfile(N+'clips/'+f+e,D+'clips/'+f+e)
            elif c['clip'] or f!=i: bad.append(f+e)
    if not c['question'] or not 2<=len(c['options'] or [])<=4: bad.append(i+' question')
    cards[i]=c
key=lambda i:(i[0],int(i[1:])); order=sorted(set(order),key=key)
out=[cards[i] for i in order if i in cards]; ks=sorted({c['id'][0] for c in out})
os.makedirs(D+'packs',exist_ok=True); [os.remove(f) for f in glob.glob(D+'packs/*')]; pk={}
for n,c in enumerate(out):
    c['pack']='p%02d'%(n//8+1); m=pk.setdefault(c['pack'],{})
    for v in(c['nowPic'],c['realPic'] or c['fixPic']):
        if v: m[v]='data:image/jpeg;base64,'+base64.b64encode(open(D+v,'rb').read()).decode()
for k,m in pk.items(): json.dump(m,open(D+f'packs/{k}.json','w'))
json.dump({'groups':[{'k':k,'name':names[k]} for k in ks],'cards':out},open(D+'cards.json','w'),ensure_ascii=False,indent=0)
json.dump(allc,open(here+'/cards-full.json','w'),ensure_ascii=False,indent=1); json.dump(notes,open(here+'/built.json','w'),ensure_ascii=False,indent=1)
print(len(out),'cards; missing',[i for i in order if i not in cards]); print('verdict',dict(collections.Counter(c['verdict'] for c in out))); print('status',dict(collections.Counter((c['built'] or {}).get('status') for c in out)))
print('pictures: now',sum(bool(c['nowPic']) for c in out),'real',sum(bool(c['realPic']) for c in out),'none',[c['id'] for c in out if not(c['nowPic'] or c['realPic'] or c['clip'])]); print('BAD',bad); print('MB',round(sum(os.path.getsize(f) for f in glob.glob(D+'packs/*')+glob.glob(D+'clips/*'))/1e6,1))
