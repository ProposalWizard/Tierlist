import json,glob,os,re
from PIL import Image
P='/tmp/claude-0/s/691146089621/scratchpad/plan/'; D='/home/user/Tierlist/docs/everything-left/walkthrough/A-M/'
order=[i['id'] for i in json.load(open(P+'items.json'))]; names={i['id'][0]:i['group'] for i in json.load(open(P+'items.json'))}
def extra(c):
    """recordings (plan/clips/<ID>.mp4 + .txt), versions to pick (plan/choices/<ID>.json), what I am doing about his note (plan/replies.json)"""
    import shutil,subprocess
    P0='/tmp/claude-0/s/691146089621/scratchpad/plan/'; i=c['id']; os.makedirs(D+'clips',exist_ok=True)
    src=P0+'clips/'+i+'.mp4'; dst=D+'clips/'+i+'.mp4'
    if os.path.exists(src) and os.path.exists(src[:-4]+'.txt'): shutil.copyfile(src,dst)   # the .txt means its maker has looked at it
    c['clip']='clips/'+i+'.mp4' if os.path.exists(dst) else None
    if os.path.exists(P0+'clips/'+i+'.txt'): c['clipNote']=open(P0+'clips/'+i+'.txt').read().strip().rstrip('.')
    r=json.load(open(P0+'replies.json')) if os.path.exists(P0+'replies.json') else {}
    if i in r: c['reply']={'state':r[i]['state'],'text':r[i]['text']}; c['again']=r[i].get('again')
    f=P0+'choices/'+i+'.json'
    if os.path.exists(f) and r.get(i,{}).get('show'):
        ch=json.load(open(f)); os.makedirs(D+'choices/'+i,exist_ok=True)
        def one(x):
            if not x: return None
            o=x.rsplit('.',1)[0]+('.mp4' if x.endswith('.mp4') else '.jpg')
            if x.endswith('.mp4'): shutil.copyfile(P0+x,D+o)
            else: subprocess.run(['ffmpeg','-v','error','-y','-i',P0+x,'-vf',"scale='min(1280,iw)':-1",'-q:v','4',D+o],check=True)
            return o
        for v in ch['list']: v['pics']=[one(x) for x in v.get('pics',[])]; v['clip']=one(v.get('clip')); v['pc']=one(v.get('pc'))
        c['choices']=ch
cards={}; bad=[]
BB='/tmp/claude-0/s/691146089621/scratchpad/build/'; built={}
for f in glob.glob(BB+'notes/*.json'):
    for k,v in json.load(open(f)).items(): built[k]=v
for l in open(BB+'landed.txt'):
    h,t,m=l.strip().split(' ',2); ids,_,what=m.partition(':')
    for k in re.findall(r'[A-M]\d+',ids):
        if k not in built: built[k]={'status':'built','what':what.strip()+'.','differs':'Not double-checked yet; the full note follows.','commit':h,'seen':False}
json.dump(built,open(D+'source/built.json','w'),ensure_ascii=False,indent=1)
def shrink(src,out):
    im=Image.open(src).convert('RGB'); os.makedirs(D+os.path.dirname(out),exist_ok=True)
    if im.width<im.height and im.width>640: im=im.resize((640,round(im.height*640/im.width)),Image.LANCZOS)
    elif im.width>1280: im=im.resize((1280,round(im.height*1280/im.width)),Image.LANCZOS)
    im.save(D+out,quality=76,optimize=True); return out
KEEP=('id','title','verdict','problem','now','nowPic','nowNote','fix','fixPic','fixNote','plan','size','question','options','sure','proof','links')
import sys
for f in sorted(glob.glob(P+'out/b[0-9][0-9].json')):
    if any(x in f for x in sys.argv[1:]): continue
    try: L=json.load(open(f))
    except Exception as e: bad.append((f,str(e))); continue
    for c in L:
        if c['id']=='A1': c['verdict']='decide'
        c={k:c.get(k) for k in KEEP}
        if c['id'] not in order: bad.append((f,c['id'])); continue
        if not c['question'] or not c['options']: bad.append((c['id'],'no question'))
        for k in('nowPic','fixPic'):
            v=c[k]
            if not v: continue
            src=P+v if not v.startswith('/') else v
            if not os.path.exists(src): bad.append((c['id'],'missing '+v)); c[k]=None; continue
            out=f"{'now' if k=='nowPic' else 'fix'}/{c['id']}.jpg"; os.makedirs(D+os.path.dirname(out),exist_ok=True)
            im=Image.open(src).convert('RGB')
            if im.width<im.height and im.width>640: im=im.resize((640,round(im.height*640/im.width)),Image.LANCZOS)
            elif im.width>1280: im=im.resize((1280,round(im.height*1280/im.width)),Image.LANCZOS)
            im.save(D+out,quality=76,optimize=True); c[k]=out+'?v='+str(int(os.path.getmtime(src)))
            c[k]=out
        for k in KEEP:
            if isinstance(c[k],str): c[k]=c[k].replace(' — ',', ').replace('—',', ')
        c['links']=re.findall(r'\b[A-M]\d+\b',' '.join(map(str,c['links'] or [])))
        v=built.get(c['id']); real=BB+'shots/'+c['id']+'.jpg'; sheet=BB+'shots/'+c['id']+'-sheet.jpg'; real=sheet if os.path.exists(sheet) else real
        c['realPic']=shrink(real,'real/'+c['id']+'.jpg') if os.path.exists(real) else None
        c['built']={k:(v.get(k).replace(' \u2014 ',', ').replace('\u2014',', ') if isinstance(v.get(k),str) else v.get(k)) for k in('status','what','differs','check','numbers','seen')} if v else None
        extra(c)
        cards[c['id']]=c
out=[cards[i] for i in order if i in cards]; ks=sorted({c['id'][0] for c in out})
json.dump({'groups':[{'k':k,'name':names[k]} for k in ks],'cards':out},open(D+'cards.json','w'),ensure_ascii=False,indent=0)
import collections
print(len(out),'cards',dict(collections.Counter(c['verdict'] for c in out)),'sure',dict(collections.Counter(c['sure'] for c in out)))
print('now pics',sum(bool(c['nowPic']) for c in out),'fix pics',sum(bool(c['fixPic']) for c in out)); print('no fix pic but change wanted:',[c['id'] for c in out if not c['fixPic'] and c['verdict'] in('fix','build','decide')]); print('BAD',bad); print('no build note:',[c['id'] for c in out if not c['built'] and c['verdict'] not in('keep','done')]); print('status',dict(collections.Counter((c['built'] or {}).get('status') for c in out)),'real pics',sum(bool(c['realPic']) for c in out))

import base64
os.makedirs(D+'packs',exist_ok=True); pk={}
for c in out:
    c['pack']='p%02d'%(order.index(c['id'])//8+1); m=pk.setdefault(c['pack'],{})
    for v in(c['nowPic'],c['realPic'] or c['fixPic']):
        if v: m[v]='data:image/jpeg;base64,'+base64.b64encode(open(D+v,'rb').read()).decode()
for k,m in pk.items(): json.dump(m,open(D+f'packs/{k}.json','w'))
json.dump({'groups':[{'k':k,'name':names[k]} for k in ks],'cards':out},open(D+'cards.json','w'),ensure_ascii=False,indent=0)
print('packs',{k:round(os.path.getsize(D+f'packs/{k}.json')/1e6,1) for k in pk})
