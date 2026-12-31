import cv2,numpy as np
from fill import P,rowfill
for s in ['new','non','lea','top','leg']:
    I=cv2.imread(P+s+'.webp');F=cv2.imread(f'bgpng0/{s}.png');m=cv2.imread(f'bgpng/{s}-mask.png',0)>0
    if s=='new':
        y0,y1=700,900; a=I[y0:y1].astype(np.float64); r=rowfill(a,m[y0:y1]); r=cv2.GaussianBlur(r,(0,0),2.5)
        r+=np.random.RandomState(1).normal(0,1.5,r.shape[:2])[...,None]
        w=np.clip(np.minimum(np.arange(y1-y0),(y1-y0)-np.arange(y1-y0))/40,0,1)[:,None,None]
        F[y0:y1]=np.where(m[y0:y1][...,None],F[y0:y1]*(1-w)+r*w,F[y0:y1]).clip(0,255)
    # the seam: fill's slow brightness brought to the picture's own at the edge, eased to nothing inside
    inn=m&(cv2.erode(m.astype(np.uint8),np.ones((25,25)))==0); out=~m&(cv2.dilate(m.astype(np.uint8),np.ones((25,25)))>0)
    k=lambda i,w,sg:cv2.GaussianBlur(i*w[...,None],(0,0),sg)/np.maximum(cv2.GaussianBlur(w,(0,0),sg),1e-4)[...,None]
    Ff=F.astype(np.float32);d=k(I.astype(np.float32),out.astype(np.float32),14)-k(Ff,inn.astype(np.float32),14)
    # carried inwards as a soap film (at an eighth of the size), nothing from 150 px in
    dist=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5); H,W=m.shape; sz=(W//8,H//8)
    edge=(dist>0)&(dist<14); w=cv2.resize(edge.astype(np.float32),sz,interpolation=cv2.INTER_AREA); D=cv2.resize(np.where(edge[...,None],np.clip(d,-28,28),0).astype(np.float32),sz,interpolation=cv2.INTER_AREA)/np.maximum(w,1e-3)[...,None]
    ds=cv2.resize(dist,sz,interpolation=cv2.INTER_AREA); fixed=(w>.15); zero=(ds>150)
    x=np.where(fixed[...,None],D,0).astype(np.float32); free=~fixed&~zero
    for _ in range(600):
        n=cv2.blur(x,(3,3),borderType=cv2.BORDER_REPLICATE); x=np.where(free[...,None],n,x)
    x=np.where((ds>0)[...,None]|fixed[...,None],x,0); o=Ff+cv2.resize(x,(W,H),interpolation=cv2.INTER_CUBIC)*m[...,None]*(.5 if s=='leg' else 1)
    e=cv2.GaussianBlur(m.astype(np.float32),(0,0),2.5)[...,None]
    cv2.imwrite(f'bgpng/{s}.png',np.clip(o,0,255).astype(np.uint8)); print(s)
