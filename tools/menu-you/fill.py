import sys,json,time,os
import numpy as np, cv2, numba as nb
P=os.path.dirname(os.path.abspath(__file__))+'/../../public/star/menu/you/'
J=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../../lib/star/menu/career/frames.json'))['you']
R=4
@nb.njit(cache=True,fastmath=True)
def dist(a,m,y,x,sy,sx,H,W,best):
    d=0.0
    for j in range(-R,R+1):
        for i in range(-R,R+1):
            yy=y+j;xx=x+i;ty=sy+j;tx=sx+i
            if yy<0 or yy>=H or xx<0 or xx>=W: continue
            if ty<0 or ty>=H or tx<0 or tx>=W: return 1e18
            if m[ty,tx]: return 1e18
            for c in range(3):
                e=a[yy,xx,c]-a[ty,tx,c]; d+=e*e
        if d>best: return d
    return d
@nb.njit(cache=True,fastmath=True)
def search(a,m,ys,xs,idx,ny,nx,nd,it,H,W,maxdy,seed):
    np.random.seed(seed)
    n=len(ys)
    for k in range(it):
        rng=range(n) if k%2==0 else range(n-1,-1,-1); s=-1 if k%2==0 else 1
        for q in rng:
            y=ys[q];x=xs[q]; by=ny[q];bx=nx[q]; bd=dist(a,m,y,x,by,bx,H,W,1e18)
            for (j,i) in ((s,0),(0,s)):
                yy=y+j;xx=x+i
                if 0<=yy<H and 0<=xx<W and idx[yy,xx]>=0:
                    p=idx[yy,xx]; ty=ny[p]-j;tx=nx[p]-i
                    if abs(ty-y)<=maxdy:
                        d=dist(a,m,y,x,ty,tx,H,W,bd)
                        if d<bd: bd=d;by=ty;bx=tx
            r=W/2
            while r>=1:
                ty=by+int((np.random.random()*2-1)*min(r,maxdy)); tx=bx+int((np.random.random()*2-1)*r)
                if abs(ty-y)<=maxdy and 0<=ty<H and 0<=tx<W and not m[ty,tx]:
                    d=dist(a,m,y,x,ty,tx,H,W,bd)
                    if d<bd: bd=d;by=ty;bx=tx
                r/=2
            ny[q]=by;nx[q]=bx;nd[q]=bd
@nb.njit(cache=True,fastmath=True)
def vote(a,m,ys,xs,ny,nx,nd,H,W,sig):
    acc=np.zeros((H,W,4))
    for q in range(len(ys)):
        w=np.exp(-nd[q]/sig)+1e-6
        for j in range(-R,R+1):
            for i in range(-R,R+1):
                yy=ys[q]+j;xx=xs[q]+i
                if 0<=yy<H and 0<=xx<W and m[yy,xx]:
                    ty=ny[q]+j;tx=nx[q]+i
                    if 0<=ty<H and 0<=tx<W and not m[ty,tx]:
                        ww=w*np.exp(-(i*i+j*j)/6.0)
                        for c in range(3): acc[yy,xx,c]+=ww*a[ty,tx,c]
                        acc[yy,xx,3]+=ww
    for y in range(H):
        for x in range(W):
            if acc[y,x,3]>0:
                for c in range(3): a[y,x,c]=acc[y,x,c]/acc[y,x,3]
def rowfill(a,m):
    # first guess: each row from its two sides, mirrored, cross faded
    o=a.copy();H,W=m.shape
    for y in range(H):
        xs=np.flatnonzero(m[y])
        if not len(xs): continue
        x0,x1=xs[0],xs[-1]+1;n=x1-x0
        L=o[y,max(0,x0-6):x0].mean(0) if x0>0 else None; Rr=o[y,x1:x1+6].mean(0) if x1<W else None
        if L is None: L=Rr
        if Rr is None: Rr=L
        t=np.linspace(0,1,n)[:,None]
        o[y,x0:x1]=L*(1-t)+Rr*t
        o[y][~m[y]]=a[y][~m[y]]
    return o
def fill(img,mask,maxdy=.03):
    img=img.astype(np.float64); lv=[(img,mask)]
    while min(lv[-1][1].shape)>70:
        a,m=lv[-1];h,w=m.shape
        ms=cv2.resize(m.astype(np.uint8)*255,(w//2,h//2),interpolation=cv2.INTER_AREA)>0
        g=np.where(m[...,None],0,a);wt=cv2.resize((~m).astype(np.float64),(w//2,h//2),interpolation=cv2.INTER_AREA)
        lv.append((cv2.resize(g,(w//2,h//2),interpolation=cv2.INTER_AREA)/np.maximum(wt,1e-3)[...,None],ms))
    prev=None;pn=None
    for l in range(len(lv)-1,-1,-1):
        a,m=lv[l];a=a.copy();H,W=m.shape
        hood=cv2.dilate(m.astype(np.uint8),np.ones((2*R+1,2*R+1)))>0
        ys,xs=np.nonzero(hood);ys=ys.astype(np.int64);xs=xs.astype(np.int64);idx=-np.ones((H,W),np.int64);idx[ys,xs]=np.arange(len(ys))
        md=max(2,int(maxdy*H)); rs=np.random.RandomState(1)
        ok=[np.flatnonzero(~hood[y]) for y in range(H)]
        ny=ys.copy(); nx=np.array([ok[y][rs.randint(len(ok[y]))] if len(ok[y]) else 0 for y in ys])
        if prev is None: a=rowfill(a,m)
        else:
            up=cv2.resize(prev,(W,H),interpolation=cv2.INTER_LINEAR); a[m]=up[m]
            pidx,pny,pnx,pys,pxs=pn
            Y=np.minimum(ys//2,pidx.shape[0]-1);X=np.minimum(xs//2,pidx.shape[1]-1);p=pidx[Y,X];g=p>=0
            cy=ys[g]+2*(pny[p[g]]-pys[p[g]]);cx=xs[g]+2*(pnx[p[g]]-pxs[p[g]])
            v=(cy>=0)&(cy<H)&(cx>=0)&(cx<W)
            gi=np.flatnonzero(g)[v];cy=cy[v];cx=cx[v];v2=~m[cy,cx];ny[gi[v2]]=cy[v2];nx[gi[v2]]=cx[v2]
        nd=np.zeros(len(ys)); it=[3,4,6,8,10,12,14][min(l,6)]
        for k in range(it):
            search(a,m,ys,xs,idx,ny,nx,nd,2 if l else 1,H,W,md,k+7)
            sig=max(1.0,np.percentile(nd[nd<1e17],60)*.5); vote(a,m,ys,xs,ny,nx,nd,H,W,sig)
        prev=a;pn=(idx,ny,nx,ys,xs)
    # last: the pixels themselves (no average), so crowd and grass keep their grain
    out=prev.copy();ys,xs=pn[3],pn[4];mm=mask[ys,xs]
    src=img[pn[1],pn[2]];sharp=prev.copy();sharp[ys[mm],xs[mm]]=src[mm]
    out[mask]=(.6*sharp+.4*prev)[mask]
    return np.clip(out,0,255)
if __name__=='__main__':
    for s in sys.argv[1:]:
        t=time.time(); im=cv2.imread(P+s+'.webp'); M=cv2.imread(P+s+'-m.webp'); h=M.shape[0]//2; row=M[h:]
        man=np.maximum(row[...,0],row[...,2])  # BGR: B = the man, R = hair
        r=J[s]['rect'];x0,y0,x1,y1=round(r[0]*1080),round(r[1]*1920),round(r[2]*1080),round(r[3]*1920)
        big=cv2.resize(man,(x1-x0,y1-y0));m=np.zeros((1920,1080),np.uint8);m[y0:y1,x0:x1]=big
        m=(cv2.dilate((m>24).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(35,35)))>0)
        cv2.imwrite(f'bgpng/{s}-mask.png',m.astype(np.uint8)*255)
        out=fill(im,m); f=cv2.GaussianBlur(m.astype(np.float32),(0,0),3)[...,None]; f=np.where(m[...,None],1,f*0)
        cv2.imwrite(f'bgpng/{s}.png',out); print(s,round(time.time()-t),flush=True)
