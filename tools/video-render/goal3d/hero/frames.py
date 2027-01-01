"""Every mesh at every film frame -> one .npy per mesh for Blender. Cloth comes from cloth.py, the rest hangs on the bones."""
import numpy as np,json
from cloth import lbs,po,D,M,H
from ras import normals
from scipy.spatial import cKDTree
w=np.array(po['w']);HD=po['bones'].index('Head');SK_=None
fA=int(np.load(D+'frames_A.npy')[0]);fB=np.load(D+'frames_B.npy');fr=[fA]+[int(f) for f in fB if w[f]>=99.999]
iB={int(f):i for i,f in enumerate(fB)};sA=np.load(D+'shirt_A.npy');sB=np.load(D+'shirt_B.npy',mmap_mode='r');oA=np.load(D+'shorts_A.npy');oB=np.load(D+'shorts_B.npy',mmap_mode='r')
sh=np.stack([sA[0]]+[sB[iB[f]] for f in fr[1:]]);so=np.stack([oA[0]]+[oB[iB[f]] for f in fr[1:]]);np.save(D+'F_shirt.npy',sh.astype(np.float32));np.save(D+'F_shorts.npy',so.astype(np.float32));rest=np.load(D+'shirt.npz');T=rest['t']
for n in('head','gloves','legs','socks','trainers'):z=np.load(D+n+'.npz');np.save(D+f'F_{n}.npy',np.stack([lbs(z['v'],z['W'],f) for f in fr]).astype(np.float32))
if __import__('os').path.exists(D+'mouth.npz'):  # his mouth opens in the celebration, by the keyed track
    from mouth import openup;MO=np.load(D+'mouth.npz');CL=json.load(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../cel_mainoo.json'));tk=lambda f:0. if w[f]<50 else float(np.interp(w[f],[CL['t0']-.5]+[CL['t0']+CL['dt']*i for i in range(len(CL['mouth']))],[0.]+CL['mouth']));z=np.load(D+'head.npz');one=lambda n_:np.repeat(MO['hb'][None],n_,0)
    np.save(D+'F_head.npy',np.stack([lbs(openup(z['v'],MO['w'],tk(f)),z['W'],f) for f in fr]).astype(np.float32))
    np.save(D+'F_teeth.npy',np.stack([lbs(openup(MO['tv'],MO['tw'],tk(f)),one(len(MO['tv'])),f) for f in fr]).astype(np.float32));np.save(D+'F_tongue.npy',np.stack([lbs(openup(MO['gv'],np.ones(len(MO['gv'])),tk(f)),one(len(MO['gv'])),f) for f in fr]).astype(np.float32))
# the collar rides on the simulated shirt: each point keeps its place relative to the cloth under it
c=np.load(D+'collar.npz');N0=normals(rest['v'],T);d,i=cKDTree(rest['v']).query(c['v'],k=12);q=1/(d+.006)**2;q/=q.sum(1,keepdims=True);out=[]
for k,f in enumerate(fr):
    x=lbs(c['v'],c['W'],f);r0=lbs(rest['v'],rest['W'],f);dx=((sh[k]-r0)[i]*q[...,None]).sum(1);fold=np.clip((c['e']-.2)/.25,0,1)[:,None];x=x+dx*(.35+.65*fold);N=normals(sh[k].astype(float),T);dd,ii=cKDTree(sh[k]).query(x);dep=((x-sh[k][ii])*N[ii]).sum(1);x=x+N[ii]*(np.clip(.0032-dep,0,.03)*fold[:,0])[:,None];out.append(x)
np.save(D+'F_collar.npy',np.array(out,np.float32))
A=[];
from cloth import SK as K_
np.save(D+'F_headmat.npy',K_[fr][:,HD]);np.save(D+'F_w.npy',w[fr]);print(len(fr),w[fr][:3],w[fr][-1])
