"""solve.py VIDEO keys.json OUT.json t0 t1 : one fixed TV camera that pans, tilts and zooms. World: attacked goal line z=0, pitch +z, attackers' right +x, metres.
keys.json = {"scale":k,"cell":[w,h],"C0":[x,y,z],"frames":{t:{"cell":[c,r],"pts":[[X,Y,x,y,z],..],"lines":[[X,Y,"x"|"z",value],..]}}} read off a ruler sheet.
Key frames give the camera's spot; frame-to-frame feature matches carry it to every frame; then every frame is pulled onto the painted lines."""
import sys,json,cv2,numpy as np
from scipy.optimize import least_squares
v,kf,out,t0,t1=sys.argv[1:6];t0,t1=float(t0),float(t1);K=json.load(open(kf));W,H=K["size"];PP=np.array(K.get("pp",[W/2,H/2]),float)
sys.path.insert(0,__file__.rsplit('/',1)[0]);import cam as M0
RR=M0.R;proj=lambda X,C,c,_=0:M0.proj(X,C,c,PP);ground=lambda p,C,c,_=0:M0.ground(p,C,c,PP)
T=sorted(K["frames"],key=float);px=lambda k,a:(np.array(a[:2])-np.array(k["cell"])*K["cell"])*K["scale"]+np.array(k.get("off",[0,0]))
def r1(t,C,c,roll):
    k=K["frames"][t];o=[]
    for a in k.get("pts",[]):o+=list(proj(a[2:],C,c,roll)-px(k,a))
    for a in k.get("lines",[]):
        x0,z0=(a[3],a[4] if len(a)>4 else k["near"][1]) if a[2]=="x" else (a[4] if len(a)>4 else k["near"][0],a[3]);d=np.array([0,0,3.]) if a[2]=="x" else np.array([3.,0,0]);m=np.array([x0,0,z0]);q=proj(np.stack([m-d,m+d]),C,c,roll);u=q[1]-q[0];u/=np.linalg.norm(u)+1e-9;w=px(k,a)-q[0];o.append(u[0]*w[1]-u[1]*w[0])
    for X,Y,cz,a0,a1,sd in k.get("tip",[]):  # the far left or right edge of a painted circle
        an=np.linspace(a0,a1,80);q=proj(np.c_[9.15*np.cos(an),0*an,cz+9.15*np.sin(an)],C,c);j=int((np.argmin if sd<0 else np.argmax)(q[:,0]));o+=list(q[j]-px(k,[X,Y]))
    for X,Y,cz in k.get("arc",[]):g=ground(px(k,[X,Y]),C,c);o.append(np.clip((np.hypot(g[0],g[2]-cz)-9.15)*12,-300,300))  # a point on a painted circle
    for X,top,foot in k.get("men",[]):  # a man about 1.78 m tall as he runs: a soft hint for the zoom
        q=px(k,[X,foot]);g=ground(q,C,c,roll) if c[1]>.02 else C;h=proj(g+[0,1.78,0],C,c,roll)[1];o.append(np.log(max(1.,q[1]-h)/((foot-top)*K["scale"]))*60)
    return o
for t in T:
    k=K["frames"][t]
    if "near" not in k and k.get("pts"):k["near"]=[float(np.mean([a[2] for a in k["pts"]])),float(np.mean([a[4] for a in k["pts"]]))]
def aim(C,t,f0):
    k=K["frames"][t];a=k["pts"][0] if k.get("pts") else k["tip"][0][:2]+[k["tip"][0][5]*-0.+0,0,k["tip"][0][2]];d=np.array(a[2:],float)-C;p=px(k,a);b=None
    for s in(.6,1,1.6):
        f=f0*s;c0=[np.arctan2(d[0],-d[2])-np.arctan((p[0]-PP[0])/f),-np.arctan2(d[1],np.hypot(d[0],d[2]))-np.arctan((p[1]-PP[1])/f),np.log(f)]
        r=least_squares(lambda c:np.r_[r1(t,C,np.r_[c,0],0),(c[2]-np.log(f0))*.1],c0,x_scale=[.01,.01,.05],loss="soft_l1",f_scale=8,max_nfev=40)
        if b is None or r.cost<b.cost:b=r
    return np.r_[b.x,0],b.cost
from scipy.sparse import lil_matrix
NT=len(T);n=[len(r1(t,np.array([0.,30,140]),np.array([0,.2,8,0]),0)) for t in T];SP=lil_matrix((sum(n)+NT+2,5+4*NT),dtype=int);q=0
for i,m in enumerate(n):SP[q:q+m,:3]=1;SP[q:q+m,5+4*i:9+4*i]=1;q+=m
for i in range(NT):SP[q+i,3:5]=1;SP[q+i,5+4*i]=1;SP[q+i,8+4*i]=1
SP[q+NT:,3:5]=1
c00=[(sum(aim(np.array(C0,float),t,K["f0"])[1] for t in T),C0) for C0 in K["C0"]];c00.sort();best=None
def fn(p):
    c=p[5:].reshape(-1,4);return np.r_[np.concatenate([r1(t,p[:3],c[i],0) for i,t in enumerate(T)]),(c[:,3]-p[3]-p[4]*c[:,0])/K.get("rollfree",.003),p[3]/.03,p[4]/.3]
for _,C0 in c00[:2]:
    p0=np.r_[C0,0,0,np.concatenate([aim(np.array(C0,float),t,K["f0"])[0] for t in T])]
    r=least_squares(fn,p0,x_scale=np.r_[10,5,10,.01,.1,np.tile([.02,.02,.05,.01],NT)],jac_sparsity=SP,loss="soft_l1",f_scale=4,max_nfev=200)
    if best is None or r.cost<best.cost:best=r
p=best.x;C=p[:3];KC=p[5:].reshape(-1,4);print("camera",C.round(1),"roll",p[3:5].round(4),"cost",best.cost.round(0))
for i,t in enumerate(T):e=np.array(r1(t,C,KC[i],0));print(t,"pan/tilt/roll deg",np.degrees(KC[i][[0,1,3]]).round(1),"zoom",np.exp(KC[i][2]).round(0),"rms px",np.sqrt((e**2).mean()).round(1),e.round(0).tolist())
if len(sys.argv)>6:sys.exit()
# every frame
c=cv2.VideoCapture(v);fps=c.get(5);n0,n1=round(t0*fps),round(t1*fps);c.set(1,n0);KT=np.array([float(t) for t in T])
def white(bgr):
    h=cv2.cvtColor(bgr,cv2.COLOR_BGR2HSV);g=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY).astype(int);b=cv2.blur(g.astype(np.float32),(41,41));return ((g-b>K.get("bright",22))&(h[...,1]<K.get("sat",120))).astype(np.uint8)
LN=[((-34,z),(34,z)) for z in(0,105,52.5)]+[((x,0),(x,105)) for x in(-34,34)]+[((-20.16,z),(20.16,z)) for z in(16.5,88.5)]+[((x,a),(x,b)) for x in(-20.16,20.16) for a,b in((0,16.5),(88.5,105))]+[((-9.16,z),(9.16,z)) for z in(5.5,99.5)]+[((x,a),(x,b)) for x in(-9.16,9.16) for a,b in((0,5.5),(99.5,105))]
an=np.linspace(0,2*np.pi,240);arc=[np.c_[9.15*np.cos(an),0*an,z+9.15*np.sin(an)] for z in(11,94,52.5)];arc[0]=arc[0][arc[0][:,2]>16.5];arc[1]=arc[1][arc[1][:,2]<88.5]
PT=np.vstack([np.c_[np.linspace(a[0],b[0],n:=int(np.hypot(b[0]-a[0],b[1]-a[1])*6)),np.zeros(n),np.linspace(a[1],b[1],n)] for a,b in LN]+arc)
sift=cv2.SIFT_create(2500,contrastThreshold=.012);fl=cv2.FlannBasedMatcher(dict(algorithm=1,trees=4),dict(checks=40))
F=[];DT=[]
for n in range(n0,n1+1):
    ok,f=c.read()
    if not ok:break
    m=cv2.erode((f.max(2)>6).astype(np.uint8)*255 if K.get("canvas") else np.full(f.shape[:2],255,np.uint8),np.ones((17,17)));m=m if K.get("canvas") else np.full(f.shape[:2],255,np.uint8)
    for x0,y0,x1,y1 in K.get("mask",[]):m[y0:y1,x0:x1]=0
    F.append(sift.detectAndCompute(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),m))
    w=white(f)*(m>0);DT.append(cv2.distanceTransform(1-w,cv2.DIST_L2,5).clip(0,25)[::2,::2].astype(np.float16))
N=len(F);tt=(np.arange(N)+n0)/fps;P=[]
def match(i,j):
    (ka,da),(kb,db)=F[i],F[j]
    if da is None or db is None or len(da)<20 or len(db)<20:return
    m=[a for a,b in (q for q in fl.knnMatch(da,db,k=2) if len(q)==2) if a.distance<.75*b.distance]
    if len(m)<15:return
    a=np.float32([ka[q.queryIdx].pt for q in m]);b=np.float32([kb[q.trainIdx].pt for q in m]);h,ok=cv2.findHomography(a,b,cv2.RANSAC,2.5)
    if ok is None or ok.sum()<14:return
    ok=ok.ravel()>0;a,b=a[ok],b[ok];s=np.random.default_rng(0).permutation(len(a))[:40];P.append((i,j,a[s],b[s]))
for i in range(N):
    for d in(1,4):
        if i+d<N:match(i,i+d)
print("frames",N,"links",len(P))
X=np.stack([np.interp(tt,KT,KC[:,j]) for j in range(4)],1)
Rv=RR
I=np.concatenate([[i]*len(a) for i,j,a,b in P]);J=np.concatenate([[j]*len(a) for i,j,a,b in P]);A=np.vstack([a for *_,a,b in P]);B=np.vstack([b for *_,b in P])
from scipy.sparse import coo_matrix
def links(X):
    M=Rv(X);f=np.exp(X[:,2]);d=np.c_[(A-PP)*[1,-1]/f[I,None],np.ones(len(A))];w=np.einsum("nij,ni->nj",M[I],d);q=np.einsum("nij,nj->ni",M[J],w);return PP+f[J,None]*q[:,:2]/q[:,2:]*[1,-1]-B
def lines(X,i,pts):
    q=proj(pts,C,X[i]);ok=(q[:,0]>4)&(q[:,0]<W-5)&(q[:,1]>4)&(q[:,1]<H-5);return q,ok
wl=.5
for it in range(14):
    M=4*N;JJ=np.zeros((M,M));g=np.zeros(M);e=links(X);w=1/np.sqrt(1+(e**2).sum(1)/4);D=[]
    for k in range(4):
        for side,ix in(("i",I),("j",J)):
            Y=X.copy();h=1e-5
            # numeric derivative, one side at a time
            Xa=X.copy();Xa[:,k]+=h
            Ma,Mb=Rv(Xa if side=="i" else X),Rv(Xa if side=="j" else X);fa,fb=np.exp((Xa if side=="i" else X)[:,2]),np.exp((Xa if side=="j" else X)[:,2])
            d=np.c_[(A-PP)*[1,-1]/fa[I,None],np.ones(len(A))];ww=np.einsum("nij,ni->nj",Ma[I],d);q=np.einsum("nij,nj->ni",Mb[J],ww);e2=PP+fb[J,None]*q[:,:2]/q[:,2:]*[1,-1]-B;D.append((4*ix+k,(e2-e)/h))
    for a,da in D:
        np.add.at(g,a,(w[:,None]*da*e).sum(1))
        for b,db in D:np.add.at(JJ,(a,b),w*(da*db).sum(1))
    ce=[]
    if it>=3:
        lim=[22,16,10,7,5,4,4,4,4,4,4][it-3]
        for i in range(N):
            z=ground((W/2,H/2),C,X[i]);pts=PT[np.hypot(PT[:,0]-z[0],PT[:,2]-z[2])<75];front=(pts-C)@RR(X[i])[2]>5;pts=pts[front]
            if not len(pts):continue
            q,ok=lines(X,i,pts);pts,q=pts[ok],q[ok]
            if len(pts)<8:continue
            dt=DT[i].astype(np.float32);s=lambda u:cv2.remap(dt,(u[:,0]/2).astype(np.float32)[None],(u[:,1]/2).astype(np.float32)[None],1)[0]
            d0=s(q);use=d0<lim
            if use.sum()<8:continue
            gx=(s(q+[2,0])-s(q-[2,0]))/4;gy=(s(q+[0,2])-s(q-[0,2]))/4;dd=[]
            for k in range(4):
                Y=X[i].copy();Y[k]+=1e-5;dq=(proj(pts,C,Y)-q)/1e-5;dd.append(gx*dq[:,0]+gy*dq[:,1])
            dd=np.stack(dd,1)[use];r=np.maximum(0,d0[use]-.5);ww=wl*min(1,300/use.sum());JJ[4*i:4*i+4,4*i:4*i+4]+=ww*dd.T@dd;g[4*i:4*i+4]+=ww*dd.T@r;ce.append((d0[use].mean(),use.mean()))
    # key frames hold it in place, and the camera moves smoothly
    for t,c0 in zip(KT,KC):
        i=int(round(t*fps))-n0
        if 0<=i<N:
            for k,s in enumerate((.002,.002,.01,.004)):ww=(3 if it<4 else 1)/s**2;JJ[4*i+k,4*i+k]+=ww;g[4*i+k]+=ww*(X[i,k]-c0[k])
    for k,s in enumerate((.0015,.0015,.006,.0008)):
        for i in range(1,N-1):
            v3=np.array([1,-2,1])/s*.5;ix=4*np.arange(i-1,i+2)+k;JJ[np.ix_(ix,ix)]+=np.outer(v3,v3);g[ix]+=v3*(v3@X[i-1:i+2,k])
    dx=np.linalg.solve(JJ+np.eye(M)*1e-3,-g).reshape(-1,4);X=X+np.clip(dx,-.05,.05)
    print(it,"link miss px",np.median(np.hypot(*e.T)).round(2),"line miss px",np.mean([a for a,_ in ce]).round(2) if ce else "-","on line",np.mean([b for _,b in ce]).round(2) if ce else "-")
json.dump(dict(C=C.tolist(),pp=PP.tolist(),size=[W,H],fps=fps,t=tt.tolist(),cam=X.tolist()),open(out,"w"))
# proof sheet: our lines drawn on the clip
c.set(1,n0);sh=[];pick=set(np.linspace(0,N-1,20).astype(int))
for i in range(N):
    ok,f=c.read()
    if i in pick:
        z=ground((W/2,H/2),C,X[i]);pts=PT[np.hypot(PT[:,0]-z[0],PT[:,2]-z[2])<90];pts=pts[(pts-C)@RR(X[i])[2]>5];q=proj(pts,C,X[i])
        for a in q:
            if 0<a[0]<W and 0<a[1]<H:cv2.circle(f,tuple(a.astype(int)),max(1,W//500),(0,0,255),-1)
        cv2.putText(f,f"{tt[i]:.2f}",(10,int(H*.12)),0,W/900,(0,255,255),2);sh.append(cv2.resize(f,(560,int(560*H/W)),interpolation=cv2.INTER_AREA))
cv2.imwrite(out[:-4]+"jpg",np.vstack([np.hstack(sh[r:r+5]) for r in range(0,20,5)]),[1,88])
