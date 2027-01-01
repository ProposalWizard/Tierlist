"""body.py : from a man's readings (pose2.py) to clean moving bones of fixed length. Shared by every goal; the steps are those proved on Mbappé's (move_mbappe.py)."""
import numpy as np
from scipy.ndimage import gaussian_filter1d as G
import os
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","move_mbappe.py")).read()
_cut=lambda a,b:_s[_s.index(a):_s.index(b)]
exec(_cut("N=dict(head","def load(n)"));exec(_cut("def unswap","H=dict(hero"));exec(_cut("def lock(","res={};import math"))
def load(path,C,sel=None):
    """readings -> times, joints round the hips in pitch directions, joints in the picture"""
    z=np.load(path);t,u,w=z["t"],z["u"],z["w"];t,i=np.unique(t,return_index=True);u,w=u[i],w[i]
    if sel is not None:q=sel(t);t,u,w=t[q],u[q],w[q]
    Xs=[]
    for ti,ui,wi in zip(t,u,w):
        h=ui[[23,24]].mean(0);p=C.gr(h,ti,.95);f=p-C.C;f/=np.linalg.norm(f);from_r=C.at(ti);from cam import R
        r0=R(from_r);r=r0[0]-f*(r0[0]@f);r/=np.linalg.norm(r);up=np.cross(r,f);Xs.append(wi[:,:1]*r-wi[:,1:2]*up+wi[:,2:3]*f)
    j=np.array(Xs);X=np.stack([j[:,N["ls"]+N["rs"]].mean(1)]+[j[:,list(v)].mean(1) for v in N.values()],1);U=np.stack([u[:,[11,12]].mean(1)]+[u[:,list(v)].mean(1) for v in N.values()],1);return t,X,U
def man(path,C,k=1.,sel=None,sm=5):
    """-> even 50-a-second times g, hips h (metres on the pitch), joints round the hips O, where the picture had nothing"""
    t,X,U=load(path,C,sel);X,U,sw=unswap(t,X,U);hp=U[:,[I["lh"],I["rh"]]].mean(1);P0=np.array([C.gr(p,ti,.95) for p,ti in zip(hp,t)]);fw=P0-C.C;fw[:,1]=0;fw/=np.linalg.norm(fw,axis=1)[:,None]
    X=upright(t,X,fw);g,Y,bad=clean(t,X);O=bones(Y,k);hy=G(low(O),3);P=np.array([C.gr(p,ti,np.interp(ti,g,hy)) for ti,p in zip(t,hp)])[:,[0,2]]
    md=np.median(np.stack([P[np.clip(np.arange(len(P))+s,0,len(P)-1)] for s in range(-4,5)]),0);ok=np.linalg.norm(P-md,axis=1)<.6;gp=np.stack([G(np.interp(g,t[ok],P[ok][:,a]),sm) for a in(0,1)],1)
    gaps=[(round(float(a),2),round(float(b),2)) for a,b in zip(t[:-1],t[1:]) if b-a>.16];v=np.linalg.norm(np.gradient(gp,g,axis=0),axis=1)
    return g,np.c_[gp[:,0],hy,gp[:,1]],O,dict(n=len(t),swapped=sw,dropped=bad,hips=(round(float(hy.min()),2),round(float(hy.max()),2)),top=round(float(v.max()),1),gaps=gaps)
