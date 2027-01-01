"""After parts.py, for a man with his boots laced up (kit.json "bare"): closes the open top of each boot with a tongue, and trims the sock tops to one clean line."""
import numpy as np,os
from scipy.spatial import Delaunay,cKDTree
from scipy.interpolate import RBFInterpolator
import cv2
class Path:
    def __init__(s,p):s.p=(p*1000).astype(np.float32).reshape(-1,1,2)
    def contains_points(s,g):return np.array([cv2.pointPolygonTest(s.p,(float(a*1000),float(b*1000)),False)>=0 for a,b in g])
D=os.environ['HERO']
def rim(t):
    e=np.sort(np.r_[t[:,:2],t[:,1:],t[:,[2,0]]],1);u,c=np.unique(e,axis=0,return_counts=True);return u[c==1]
z=dict(np.load(D+'socks.npz'));TOP=.468   # just under the kneecap: higher, and the bending knee pokes through
if z['v'][:,1].max()>TOP+.001:
    v,t,W=z['v'],z['t'],z['W'];up=v[:,1]>TOP;k=up[t].sum(1);new={};nv=[];nW=[];T=[t[k==0]];n0=len(v)
    def cut(a,b):
        q=(min(a,b),max(a,b))
        if q not in new:u=(TOP-v[a,1])/(v[b,1]-v[a,1]);new[q]=n0+len(nv);nv.append(v[a]+(v[b]-v[a])*u);nW.append(W[a]+(W[b]-W[a])*u)
        return new[q]
    add=[]
    for f in t[(k==1)|(k==2)]:
        r=int(np.argmax(up[f])) if up[f].sum()==1 else int(np.argmin(up[f]));a,b,c=np.roll(f,-r);x,y=cut(a,b),cut(a,c)
        add+=[[x,b,c],[x,c,y]] if up[a] else [[a,x,y]]
    T.append(np.array(add));t=np.concatenate(T);v=np.r_[v,nv];W=np.r_[W,nW];use=np.unique(t);idx=np.full(len(v),-1);idx[use]=np.arange(len(use));v,W,t=v[use],W[use],idx[t]
    for s in(-1,1):
        m=(np.sign(v[:,0])==s)&(v[:,1]>TOP-.07);c=v[m&(v[:,1]>TOP-.02)][:,[0,2]].mean(0);d=v[m][:,[0,2]]-c;q=v[m];q[:,[0,2]]+=d/np.linalg.norm(d,axis=1)[:,None]*.0035*np.clip((v[m,1]-TOP+.07)/.05,0,1)[:,None];v[m]=q
    np.savez(D+'socks.npz',v=v,t=t,W=W);print('socks cut',len(v))
z=dict(np.load(D+'trainers.npz'))
if 'done' not in z:
    V=[z['v']];T=[z['t']];W=[z['W']];n0=len(z['v']);e=rim(z['t'])
    for s in(-1,1):
        nb={}
        for a,b in e:
            if np.sign(z['v'][a,0])==s:nb.setdefault(a,[]).append(b);nb.setdefault(b,[]).append(a)
        loops=[];left=set(nb)
        while left:
            a=left.pop();L=[a]
            while True:
                n=[q for q in nb[L[-1]] if q in left]
                if not n:break
                left.discard(n[0]);L.append(n[0])
            loops.append(L)
        L=max(loops,key=len);P=z['v'][L];p2=P[:,[0,2]];pa=Path(p2);lo,hi=p2.min(0),p2.max(0);g=np.stack(np.meshgrid(np.arange(lo[0],hi[0],.005),np.arange(lo[1],hi[1],.005)),-1).reshape(-1,2);kd=cKDTree(p2);d=kd.query(g)[0];k=pa.contains_points(g)&(d>.003);g=g[k];d=d[k]
        f=RBFInterpolator(p2[::3],P[::3,1],smoothing=1e-5,kernel='linear');y=f(g)+.016*(1-np.exp(-d/.012));A=np.r_[p2,g];tr=Delaunay(A).simplices;tr=tr[pa.contains_points(A[tr].mean(1))];n=len(L);idx=np.r_[np.array(L),n0+np.arange(len(g))];pv=np.c_[g[:,0],y,g[:,1]];al=np.r_[P,pv];nn=np.cross(al[tr[:,1]]-al[tr[:,0]],al[tr[:,2]]-al[tr[:,0]]);fl=nn[:,1]<0;tr[fl]=tr[fl][:,::-1]
        dd,ii=kd.query(g,k=12);w=1/(dd+.004);w/=w.sum(1,keepdims=True);Wb=z['W'][L];V.append(pv);W.append((Wb[ii]*w[...,None]).sum(1));T.append(idx[tr]);n0+=len(g);print('tongue',s,len(loops),len(L),len(g))
    z.update(v=np.concatenate(V),t=np.concatenate(T),W=np.concatenate(W),done=1);np.savez(D+'trainers.npz',**z)
