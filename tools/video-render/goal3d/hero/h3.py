import numpy as np,sys,json
S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/');sys.path.insert(0,S)
from ras import *
from PIL import Image
from scipy.interpolate import RBFInterpolator
z=np.load(S+'mesh.npz',allow_pickle=True);P,UV,F,nm,G,I,B=[z[k] for k in('P','UV','F','nm','G','I','B')]
lm=np.load(S+'lm_mesh.npy');V0=[l.split() for l in open(S+'canon.obj')];C=np.array([l[1:4] for l in V0 if l and l[0]=='v'],float)
mir=np.array([np.argmin(((C*[-1,1,1])-c).__pow__(2).sum(1)) for c in C]);n=468
# landmarks on the mesh, 3D
T=G[I];xyz=(P[T]*B[...,None]).sum(2);M3=np.zeros((n,3));ok=np.zeros(n,bool)
for i in range(n):
    x,y=lm[i,:2];xi,yi=int(round(x)),int(round(y))
    if 0<=xi<1000 and 0<=yi<1000 and I[yi,xi]>=0:M3[i]=xyz[yi,xi];ok[i]=True
bad=np.array([ok[i] and nm[G[I[int(round(lm[i,1])),int(round(lm[i,0]))]][0]] in('eyes','brows.mh','teeth') for i in range(n)])
print('on mesh',ok.sum(),'on eyes/brows',bad.sum())
def simil(A,Bq,w=None):
    w=np.ones(len(A)) if w is None else w;w=w/w.sum();a,b=(A*w[:,None]).sum(0),(Bq*w[:,None]).sum(0);U,s,Vt=np.linalg.svd(((Bq-b)*w[:,None]).T@(A-a));d=np.sign(np.linalg.det(U@Vt));R=U@np.diag([1,1,d])@Vt;k=(s*[1,1,d]).sum()/((A-a)**2*w[:,None]).sum();return k,R,b-k*R@a
# views: image points (y up, z towards the camera)
VW=[]
import os
VIEWS=json.load(open(S+'views.json')) if os.path.exists(S+'views.json') else [['d4',1.],['d6',.8],['d18',.25]]   # photo, how much it counts
for f,wt in VIEWS:
    q=np.load(S+f'lm_{f}_0.npz');p=q['p'][:n]*[1,-1,-1];VW.append((p,wt))
# start: average of the 3D guesses brought into the mesh frame
g=ok&~bad;k,R,t=simil(VW[0][0][g],M3[g]);rr=np.linalg.norm(k*VW[0][0]@R.T+t-M3,axis=1);g&=rr<.022;print('kept',g.sum());X=np.zeros((n,3));tw=0
for p,wt in VW:
    k,R,t=simil(p[g],M3[g]);X+=wt*(k*p@R.T+t);tw+=wt
X/=tw;sym=lambda X:(X+X[mir]*[-1,1,1])/2;Xp=sym(X);X=Xp.copy()
for it in range(60):
    A=np.zeros((n,3,3));b=np.zeros((n,3));cams=[]
    for p,wt in VW:
        k,R,t=simil(X,p,None)
        # refine the camera on x,y only
        for _ in range(3):
            pz=p.copy();pz[:,2]=(k*X@R.T+t)[:,2];k,R,t=simil(X,pz)
        J=k*R[:2];r=p[:,:2]-t[:2];s2=wt/(k*k);A+=s2*(J.T@J);b+=s2*(r@J);cams.append((k,R,t))
    lam=.35;A+=lam*np.eye(3);b+=lam*Xp;X=np.linalg.solve(A,b[...,None])[...,0];X=.75*sym(X)+.25*X
for (p,wt),(k,R,t) in zip(VW,cams):e=np.linalg.norm((k*X@R.T+t)[:,:2]-p[:,:2],axis=1);print('view error px',e.mean().round(2),'of face width',np.ptp(p[:,0]).round())
k,R,t=simil(X[g],M3[g]);X=k*X@R.T+t
np.savez(S+'fit.npz',X=X,M3=M3,g=g)
D=X-M3;print('moves mm mean',np.linalg.norm(D[g],axis=1).mean()*1000,'max',np.linalg.norm(D[g],axis=1).max()*1000)
# warp everything above the collar
src=M3[g];dd=D[g];oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
H=np.isin(nm,['skin.head']);hv=P[H];anch=hv[(hv[:,2]<.02)|(hv[:,1]>1.84)][::6];nk=P[np.isin(nm,['skin.neck','skin.torso'])];nk=nk[nk[:,1]<1.6][::3];A0=np.vstack([anch,nk])
W=RBFInterpolator(np.vstack([src,A0]),np.vstack([dd,np.zeros_like(A0)]),kernel='linear',smoothing=2e-3,neighbors=None)
mv=np.isin(nm,['skin.head','skin.neck','teeth','brows.mh','hair.mh_crop']);Q=P.copy();Q[mv]+=W(P[mv])
for sg in(1,-1):
    e=(nm=='eyes')&(np.sign(P[:,0])==sg);c=P[e].mean(0);Q[e]+=W(c[None]+[[0,0,.012]])[0]
np.savez(S+'warp.npz',Q=Q);N=normals(Q,F)
def view(R,c,sc,w,h,cols):
    Y=(Q-c)@R.T;X2=np.stack([Y[:,0]*sc+w/2,h/2-Y[:,1]*sc,Y[:,2]],1);Z,I,B=raster(X2,G,w,h);T=G[I];no=(N[T]*B[...,None]).sum(2)@R.T;l=np.clip(no@np.array([-.3,.4,.85]),.12,1)[...,None];im=np.where((I>=0)[...,None],cols[T[...,0]]*l,40);return im.clip(0,255).astype('uint8')
cols=np.full((len(P),3),170.);cols[nm=='eyes']=230;cols[nm=='brows.mh']=40
def ry(a,b=0):
    a,b=np.radians(a),np.radians(b);return np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
c=np.array([0,1.71,.06]);Image.fromarray(np.hstack([view(ry(a),c,2600,620,800,cols) for a in(0,-43,-90)])).save(S+'head1.jpg')
