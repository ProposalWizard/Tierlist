"""extend.py in out top bottom crowd_x0,x1,y0,y1 grass_boxes... : more crowd above and grass below, quilted from clear bits of the same photo (no people touched)"""
import cv2,sys,numpy as np
a=cv2.imread(sys.argv[1]).astype(np.float32);H,W=a.shape[:2];T,B=int(sys.argv[3]),int(sys.argv[4]);bx=[[int(v) for v in s.split(',')] for s in sys.argv[5:]];R=np.random.RandomState(4)
def fill(cv,row0,row1,boxes,edge):       # edge: rows already good next to the strip -> soft join
    p=48;o=16;yy=np.minimum(np.arange(p)+1,o)/o;ramp=np.minimum(yy,yy[::-1])
    for y in range(row0,row1,p-o):
        for x in range(-o,W,p-o):
            y2=min(y,row1-p) if row1-p>=0 else 0;x2=min(max(x,0),W-p);t=cv[y2:y2+p,x2:x2+p];best=None
            for _ in range(60):
                b=boxes[R.randint(len(boxes))];u=R.randint(b[0],b[1]-p+1);v=R.randint(b[2],b[3]-p+1);q=a[v:v+p,u:u+p]
                if R.rand()<.5:q=q[:,::-1]
                k=~np.isnan(t[...,0]);e=np.abs(q-t)[k].mean() if k.any() else R.rand()
                if best is None or e<best[0]:best=(e,q)
            q=best[1];k=np.isnan(t[...,0]);w=np.ones((p,p));w*=np.where(k,1,0)
            if (~k).any():d=cv2.distanceTransform((k|False).astype(np.uint8),2,3);ov=(~k);z=cv2.GaussianBlur(k.astype(np.float32),(0,0),5);w=np.where(k,1,z*.9)
            t0=np.nan_to_num(t);cv[y2:y2+p,x2:x2+p]=t0*(1-w[...,None])+q*w[...,None]
    return cv
C=np.full((H+T+B,W,3),np.nan,np.float32);C[T:T+H]=a;keep=C.copy()
if T:C=fill(C,0,T+20,bx[:1],0)
if B:C=fill(C,T+H-20,T+H+B,bx[1:],0)
m=np.zeros((H+T+B,W),np.float32);m[T:T+H]=1;m=cv2.GaussianBlur(cv2.erode(m,np.ones((9,1))),(0,0),2)
m[T+14:T+H-14]=1;C=C*(1-m[...,None])+np.nan_to_num(keep)*m[...,None];cv2.imwrite(sys.argv[2],np.clip(C,0,255).astype(np.uint8),[1,97]);print(C.shape)
