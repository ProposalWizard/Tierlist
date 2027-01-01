"""Cuts a long-sleeved shirt and shorts around the star's own body: distance from the skin -> a smooth loose surface -> trimmed at neck, cuffs, waist and hems."""
import json,sys,numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
D=__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')
J=json.load(open(D+'body.json'));K=J['bare'];A=lambda o,k:np.array(o[k]['a'],float).reshape(-1,o[k]['s'])
def weld(o,names):
    P,Q,SI,SW=A(o,'position'),A(o,'_part')[:,0].astype(int),A(o,'skinIndex').astype(int),A(o,'skinWeight');F=np.array(o['index']).reshape(-1,3);nm=np.array([J['parts'][q] for q in Q]);F=F[[any(nm[f[0]].startswith(n) for n in names) for f in F]]
    key={};idx=np.full(len(P),-1);keep=[]
    for i in np.unique(F):
        k=tuple(np.round(P[i]*2e4).astype(int))
        if k not in key:key[k]=len(keep);keep.append(i)
        idx[i]=key[k]
    H=idx[F];H=H[(H[:,0]!=H[:,1])&(H[:,1]!=H[:,2])&(H[:,0]!=H[:,2])];W=np.zeros((len(keep),len(o['bones'])));
    for k in range(4):np.add.at(W,(np.arange(len(keep)),SI[keep,k]),SW[keep,k])
    return P[keep],H,W/W.sum(1,keepdims=True),nm[keep]
import os;KIT=json.load(open(D+'kit.json')) if os.path.exists(D+'kit.json') else {}   # kit.json: what this player wears that differs from the first one
if __name__=='__main__':
    P,F,W,nm=weld(K,['skin.']);print(len(P),len(F),{n:int((nm==n).sum()) for n in set(nm)},P.min(0),P.max(0));np.savez(D+'body.npz',P=P,F=F,W=W,nm=nm,bones=K['bones'])
    h=.005;lo=np.array([-.52,.62,-.24]);sh=np.array([208,200,106])
    # fill the body: sample its surface densely, close, fill
    from numba import njit
    @njit
    def surf(P,F,lo,h,g):
        for f in F:
            a,b,c=P[f[0]],P[f[1]],P[f[2]];n=int(max(np.sqrt(((b-a)**2).sum()),np.sqrt(((c-a)**2).sum()),np.sqrt(((c-b)**2).sum()))/h*2)+2
            for i in range(n+1):
                for j in range(n+1-i):
                    q=(a+(b-a)*i/n+(c-a)*j/n-lo)/h;x,y,z=int(round(q[0])),int(round(q[1])),int(round(q[2]))
                    if 0<=x<g.shape[0] and 0<=y<g.shape[1] and 0<=z<g.shape[2]:g[x,y,z]=1
        return g
    tr=~np.isin(nm[F[:,0]],['skin.head']);g=surf(P,F[tr],lo,h,np.zeros(tuple(sh),np.uint8))
    g[:,-1]=0;V=np.zeros_like(g)
    for y in range(sh[1]):V[:,y]=nd.binary_fill_holes(nd.binary_closing(g[:,y],iterations=1))
    for x in range(sh[0]):V[x]|=nd.binary_fill_holes(g[x]).astype(np.uint8)
    X,Y,Z=[lo[i]+h*np.arange(sh[i]) for i in range(3)];XX,YY,ZZ=np.meshgrid(X,Y,Z,indexing='ij');ax=abs(XX);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
    # a shirt hangs straight from the chest: an oval tube fills the waist
    yy_=[.88,1.0,1.12,1.25,1.36];hw=np.interp(YY,yy_,[.186,.180,.172,.168,.150]);hd=np.interp(YY,yy_,[.128,.126,.122,.118,.100]);cz=np.interp(YY,yy_,[.012,.012,.010,.008,.010]);tube=(np.sqrt((XX/hw)**2+((ZZ-cz)/hd)**2)-1)*.12;tube=np.where((YY<1.38),tube,1.)
    def cut(name,off,sig,keep,step=1.0,part=None,add=None):
        d=nd.distance_transform_edt(~(V.astype(bool) if part is None else V.astype(bool)&part))*h-nd.distance_transform_edt(V)*h;f=nd.gaussian_filter(np.clip(off-d if add is None else np.maximum(off-d,-add),-.06,.06),[s/h for s in sig]);v,t,_,_=marching_cubes(f.astype(np.float32),0,step_size=1);v=v*h+lo;t=t[:,::-1]
        # even triangles
        ok=keep(v);t=t[ok[t].all(1)];u=np.unique(t);m=np.full(len(v),-1);m[u]=np.arange(len(u));v=v[u];t=m[t]
        # biggest piece only, and straight edges
        n=len(v);import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc;M=sp.coo_matrix((np.ones(len(t)*3),(t.ravel(),t[:,[1,2,0]].ravel())),(n,n));c=cc(M,False)[1];b=np.bincount(c).argmax();t=t[c[t[:,0]]==b];u=np.unique(t);m=np.full(n,-1);m[u]=np.arange(len(u));v=v[u];t=m[t];return v,t
    def relax(v,t,fixtrim,r=12):
        n=len(v);E=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);Es=np.sort(E,1);_,ix,ct=np.unique(Es,axis=0,return_index=True,return_counts=True);be=Es[ix[ct==1]];import scipy.sparse as sp
        bd=np.zeros(n,bool);bd[be]=True;M=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();M.data[:]=1;B=sp.coo_matrix((np.ones(len(be)*2),(np.r_[be[:,0],be[:,1]],np.r_[be[:,1],be[:,0]])),(n,n)).tocsr();B.data[:]=1
        dm=np.asarray(M.sum(1)).ravel();db=np.maximum(np.asarray(B.sum(1)).ravel(),1)
        for i in range(r*2):
            a=M@v/dm[:,None];b=B@v/db[:,None];tg=np.where(bd[:,None],b,a);k=.55 if i%2==0 else -.57;k=np.where(bd,.5,k)[:,None];v=v+k*(tg-v)
        return v,bd
    EL=np.array([.2987,1.2503,-.0104]);HD=np.array([.4089,1.0255,.0829]);ar=(HD-EL)/np.linalg.norm(HD-EL);wrist=lambda v:(abs(v[:,0])<.27)|((np.c_[abs(v[:,0]),v[:,1:]]-EL)@ar<.272)
    # shirt: snug on the shoulders, loose at the waist, hem just below the hips' widest
    off=.013+.006*ss(1.36,1.05,YY)*(ax<.27)+.004*ss(1.42,1.2,YY)*(ax>=.22)
    if 'sleeve' in KIT:   # short sleeve (metres down the upper arm), then a tight base layer to the wrist
        sh0=np.array([.2201,1.4825,.0128]);ar0=EL-sh0;ar0/=np.linalg.norm(ar0);down=(ax-sh0[0])*ar0[0]+(YY-sh0[1])*ar0[1]+(ZZ-sh0[2])*ar0[2];off=np.where(ax>.22,np.where(down<KIT['sleeve'],off+.003,.0045),off)
    th=lambda v:np.arctan2(v[:,0],v[:,2]-.005)
    def ks(v):
        a=abs(th(v));neck=1.516+.066*ss(.15,1.35,a) if 'sleeve' not in KIT else 1.522+.090*np.clip(a/1.5,0,1)**.85;return (v[:,1]>.895)&~((v[:,1]>neck)&(np.hypot(v[:,0],v[:,2])<.14))&wrist(v)&~((abs(v[:,0])>.235)&(v[:,1]<1.02)) 
    v,t=cut('shirt',off,(.012,.016,.016),ks,add=tube);v,b=relax(v,t,None);print('shirt',v.shape,t.shape);S0=(v,t,b)
    leg=(YY<.90)|(ax<.24);offs=.008+.022*ss(.98,.74,YY);legs=(ax<.25)&(YY<1.10)
    v2,t2=cut('shorts',offs,(.009,.012,.010),lambda v:(v[:,1]<1.035)&(v[:,1]>.715),part=legs);v2,b2=relax(v2,t2,None);print('shorts',v2.shape,t2.shape)
    # pulls of the bones: from the nearest skin, smoothed
    def wts(v,t,no=()):
        m=~np.isin(nm,['skin.hand','skin.head']);kd=cKDTree(P[m]);d,i=kd.query(v,k=8);q=1/(d+.004)**2;q/=q.sum(1,keepdims=True);w=(W[m][i]*q[...,None]).sum(1);import scipy.sparse as sp;n=len(v);E=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);M=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();M.data[:]=1;dm=np.asarray(M.sum(1)).ravel()[:,None]
        for _ in range(10):w=.5*w+.5*(M@w/dm)
        return w/w.sum(1,keepdims=True)
    np.savez(D+'shirt.npz',v=S0[0],t=S0[1],b=S0[2],W=wts(*S0[:2]));np.savez(D+'shorts.npz',v=v2,t=t2,b=b2,W=wts(v2,t2))
