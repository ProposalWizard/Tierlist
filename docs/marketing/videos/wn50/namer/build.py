import json,sys,cv2,numpy as np
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50')
from known import K,FIX,XI
D=json.load(open('photos.json'));X=json.load(open('xis.json'));T=[]
for k in K:
    if k in("arsenal19","brazil22","bayern13","juve15"): continue
    xi=XI.get(k) or [FIX.get(p[1],p[1]) for p in X[k]['xi']]
    kn=K[k];assert len(xi)==11,(k,len(xi))
    for n in kn.values(): assert n=='-' or n in xi,(k,n)
    im=cv2.imread(f'photos/{k}.png');H,W=im.shape[:2];F=[f[:4] for f in D[k]['faces']]
    if k in('barca09','barca11','porto04','atletico14','juve17','milan07'): # show the sharp version, lined up with the photo
        G=[f[:4] for f in json.load(open('master/faces.json'))[k]['faces']];c=lambda R:np.float32([[r[0]+r[2]/2,r[1]+r[3]/2] for r in R]);A,_=cv2.estimateAffine2D(c(G),c(F));im=cv2.warpAffine(cv2.imread(f'master/{k}.png'),A,(W,H),flags=cv2.INTER_AREA)
    h=max(f[3] for f in F);x0=max(0,min(f[0] for f in F)-1.4*h);x1=min(W,max(f[0]+f[2] for f in F)+1.4*h);y0=max(0,min(f[1] for f in F)-.6*h);y1=min(H,max(f[1]+f[3] for f in F)+2.6*h)
    c=im[int(y0):int(y1),int(x0):int(x1)];s=min(1.6,1500/c.shape[1]);c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC);cv2.imwrite(f'page/img/{k}.jpg',c,[1,82])
    w,hh=x1-x0,y1-y0
    T.append(dict(k=k,t=D[k]['title'],r=round(c.shape[1]/c.shape[0],4),f=[[round((f[0]-x0)/w*100,2),round((f[1]-y0)/hh*100,2),round(f[2]/w*100,2),round(f[3]/hh*100,2)] for f in F],n=[kn.get(i) for i in range(len(F))],l=[n for n in xi if n not in kn.values()]))
    assert sum(a is None for a in T[-1]['n'])==len(T[-1]['l']),k
print(len(T),'teams',sum(len(t['l']) for t in T),'to name')
h=open('/home/user/Tierlist/docs/marketing/videos/wn50/namer/index.html').read().replace('/*DATA*/[]',json.dumps(T,ensure_ascii=False).replace('<','\\u003c'))
open('page/index.html','w').write(h)
