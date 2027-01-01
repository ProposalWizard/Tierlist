"""own head mesh: points welded, unrolled around the head like a label (u = angle, seam at the back)"""
import numpy as np
def build(P,F,N):
    key={};idx=np.full(len(P),-1);pos=[];
    for i in np.unique(F):
        k=tuple(np.round(P[i]*2e4).astype(int))
        if k not in key:key[k]=len(pos);pos.append(i)
        idx[i]=key[k]
    H=idx[F];H=H[(H[:,0]!=H[:,1])&(H[:,1]!=H[:,2])&(H[:,0]!=H[:,2])];return np.array(pos),H
AX=(0.,.045)
def uv(P):
    a=np.arctan2(P[:,0]-AX[0],P[:,2]-AX[1]);return np.stack([a/(2*np.pi)+.5,np.clip((1.86-P[:,1])/.36,0,1)],1)
def split(P,F):
    """double the points along the seam"""
    U=uv(P);src=list(range(len(P)));U=[*map(list,U)];F=F.copy();mp={}
    for t in range(len(F)):
        us=[U[i][0] for i in F[t]]
        if max(us)-min(us)>.5:
            for k in range(3):
                i=F[t,k]
                if U[i][0]<.5:
                    if i not in mp:mp[i]=len(src);src.append(src[i]);U.append([U[i][0]+1,U[i][1]])
                    F[t,k]=mp[i]
    return np.array(src),np.array(U),F
