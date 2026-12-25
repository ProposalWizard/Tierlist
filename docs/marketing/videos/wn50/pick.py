"""Download each team's non-stock candidates, count faces (YuNet), keep likely 11-man line-ups, sheet the best."""
import json,os,sys,hashlib,urllib.request,cv2,numpy as np
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor
from PIL import Image, ImageDraw
from teams import T
B="/home/user/Tierlist/.recordings/wn50"; C=B+"/cand"
BAD=('alamy','shutterstock','gettyimages','dreamstime','istock','imago-images','depositphotos','123rf','lookaside','tiktok','ebayimg','agefoto','profimedia','sportphotogallery','photoshot','bigstock','picfair','magnumphotos','offside.co','colorsport','pressassociation','paimages','sipa','actionplus')
def get(a):
    s,i,u=a; f=f"{C}/{s}/{hashlib.md5(u.encode()).hexdigest()[:10]}.img"
    if not os.path.exists(f):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=15).read(); open(f,'wb').write(d)
        except Exception: open(f,'wb').write(b'')
    return s,i,f
def faces(im):
    h,w=im.shape[:2]; k=min(1,1800/w); s=cv2.resize(im,None,fx=k,fy=k) if k<1 else im
    det=cv2.FaceDetectorYN.create(B+"/yunet.onnx","",(s.shape[1],s.shape[0]),0.6,0.3,500); _,r=det.detect(s)
    return [] if r is None else [[float(v)/k for v in q[:4]]+[float(q[14])] for q in r]
def score(a):
    s,i,f=a; cv2.setNumThreads(1)
    try:
        im=cv2.imread(f)
        if im is None: return None
        F=faces(im); F=[q for q in F if q[2]>im.shape[1]*0.018]
        if len(F)<8: return None
        med=np.median([q[2] for q in F]); F=[q for q in F if 0.55*med<q[2]<1.8*med]
        n=len(F)
        if not 9<=n<=14: return None
        W,H=im.shape[1],im.shape[0]; ys=np.array([q[1] for q in F])/med; xs=np.array([q[0] for q in F])
        ys.sort(); g=max(range(3,n-3),key=lambda k:ys[k]-ys[k-1]) if n>=8 else 0
        rows=1/(0.4+ys[:g].std()+ys[g:].std())*min(1.5,ys[g]-ys[g-1])          # two tight rows with a gap
        spread=(xs.max()-xs.min())/W; cv=float(np.std([q[2] for q in F])/med)
        green=((im[...,1].astype(int)-im[...,2]>12)&(im[...,1].astype(int)-im[...,0]>12))[int(H*.6):].mean()
        q_=float((1.6 if n==11 else 1)*rows*(1-min(cv,.6))*(0.5+min(spread,.8))*(0.5+min(green,.5))*min(1.3,(med/60)**.35))
        return dict(q=round(q_,2),team=s,i=i,file=f,n=n,face=round(float(med)),size=[im.shape[1],im.shape[0]],boxes=[[round(v) for v in q[:4]] for q in F])
    except Exception: return None
if __name__=="__main__":
    todo=sys.argv[1:] or [s for s in T if os.path.exists(f"{B}/search/{s}.json")]
    jobs=[]
    for s in todo:
        os.makedirs(f"{C}/{s}",exist_ok=True); seen=set()
        for i,x in enumerate(json.load(open(f"{B}/search/{s}.json"))):
            u=x.get('imageUrl') or ''
            if not u or u in seen or any(b in u.lower() for b in BAD) or (x.get('imageWidth') or 0)<900: continue
            seen.add(u); jobs.append((s,i,u))
    with ThreadPoolExecutor(24) as ex: got=list(ex.map(get,jobs))
    with ProcessPoolExecutor(4) as ex: res=[r for r in ex.map(score,got) if r]
    os.makedirs(B+"/picks",exist_ok=True)
    for s in todo:
        items=json.load(open(f"{B}/search/{s}.json")); R=sorted([r for r in res if r['team']==s],key=lambda r:-r['q'])[:6]
        for r in R: x=items[r['i']]; r.update(title=x.get('title'),page=x.get('contentUrl'),url=x.get('imageUrl'))
        json.dump(R,open(f"{B}/picks/{s}.json","w"),indent=1); print(s,[(r['i'],r['n'],r['face'],r['size'][0]) for r in R])
