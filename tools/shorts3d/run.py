# blender -b -P run.py -- <episode> [shots=a,b] [part=0/2] [still=shot@sec,...] : draws every picture of a short, shot by shot. A shot whose code, words and times did not change is kept.
import sys,os,json,hashlib,inspect,time,importlib,glob;HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE,HERE+'/episodes']
import kib,sets;from kib import *
A=sys.argv[sys.argv.index('--')+1:];ep=A[0];K=dict(a.split('=',1) for a in A[1:]);E=json.load(open(f'{HERE}/episodes/{ep}.json'));WD=kib.W+'/'+E['code'];M=importlib.import_module(ep);kib.FPS=E.get('fps',24)
T={l['id']:l for l in json.load(open(WD+'/words.json'))['lines']}
def word(i,w,n=0): return [x for x in T[i]['words'] if x['w'].lower().strip('.,!?\"').startswith(w.lower())][n]['s']
want_=K['shots'].split(',') if 'shots' in K else None;SH=M.shots(T,word);w,h=E.get('size',[720,1280]);sm=E.get('samples',7)
os.makedirs(WD+'/frames',exist_ok=True)
json.dump([[n,round(a,3),round(b,3)] for n,f,a,b in SH],open(WD+'/shots.json','w'))
if 'list' in K: sys.exit()
if 'cover' in K:   # the cover picture: its own scene, drawn once at full size
    start(1080,1920,int(K.get('sm',28)));M.cover();shoot(WD+'/cover_raw.jpg');print('COVER',WD+'/cover_raw.jpg',flush=True);sys.exit()
if 'dry' in K:   # list the outfits that are not painted yet
    kib.DRY=[]
    for n,f,a,b in SH:
        if want_ and n not in want_: continue
        start(90,160,1);fr=f(b-a);t=0.
        while t<b-a: fr(t);t+=1/12
    json.dump(kib.DRY,open('/tmp/looks_%s.json'%ep,'w'));print('NEEDS',len(kib.DRY),'outfits',flush=True);sys.exit()
if 'still' in K:
    o=K.get('out','/opt/vid/still');s=K.get('scale','1')
    for q in K['still'].split(','):
        n,t=q.split('@');f,a,b=next((f,a,b) for nm,f,a,b in SH if nm==n);t0=time.time();start(int(w*float(s)),int(h*float(s)),int(K.get('sm',5)));fr=f(b-a);x=float(t)*(b-a) if float(t)<=1 else float(t);fr(x);shoot(f'{o}_{n}_{t}.jpg');print('STILL',n,t,round(time.time()-t0,1),flush=True)
    sys.exit()
pa,pn=[int(x) for x in K.get('part','0/1').split('/')];want=K['shots'].split(',') if 'shots' in K else None;src=lambda f:inspect.getsource(f);common=''.join(src(v) for k,v in sorted(vars(M).items()) if callable(v) and getattr(v,'__module__','')==ep and k not in('shots','cover') and not k.startswith('s_'))
for i,(n,f,a,b) in enumerate(SH):
    if want and n not in want: continue
    if i%pn!=pa: continue
    F0,F1=round(a*kib.FPS),round(b*kib.FPS);key=hashlib.md5((src(f)+common+f'{F1-F0},{w},{h},{sm},'+json.dumps(T if 'T[' in src(f) else '')).encode()).hexdigest();d=f'{WD}/frames/{i:02d}_{n}';kf=d+'/key'
    if os.path.exists(kf) and open(kf).read()==key: print('KEPT',n,flush=True);continue
    for o in glob.glob(f'{WD}/frames/??_{n}'): os.system(f'rm -rf "{o}"')
    os.makedirs(d,exist_ok=True);t0=time.time();start(w,h,sm);fr=f(b-a)
    for k in range(F1-F0): fr(k/kib.FPS);shoot(f'{d}/{k:04d}.jpg')
    open(kf,'w').write(key);print('DREW',n,F1-F0,'pictures',round(time.time()-t0),'s',flush=True)
print('PARTDONE',pa,flush=True)
