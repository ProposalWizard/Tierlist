"""Short two-strand twists (Mainoo, 2024): each one grows out of his scalp, away from the crown, and drops under its own weight without going into the head. -> braids.npz (the name scene.py reads)"""
import sys;S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/');sys.path.insert(0,S)
from scalp import *
from garments import D
R=np.load(S+'scalpR.npy');rg=np.random.default_rng(11)
def Rat(ph,th):
    from scipy.ndimage import map_coordinates;return map_coordinates(R,[np.degrees(th)*4,(np.degrees(ph)+180)*4],order=1,mode='nearest')
def pol(P):
    d=P-C;r=np.linalg.norm(d,axis=1);d=d/r[:,None];return np.arctan2(d@rt,d@up),np.arccos(np.clip(d@a,-1,1)),r
HL=([0,18,38,48,60,70,80,92,104],[25,25.5,29,35,43,54,74,102,126])      # where the hair starts, by angle round the face
def seeds(gap):
    n=60000;ph=np.radians(rg.uniform(-112,112,n));ct=rg.uniform(np.cos(np.radians(150)),np.cos(np.radians(20)),n);th=np.arccos(ct);ad=abs(np.degrees(ph));td=np.degrees(th);ok=(td>np.interp(ad,*HL))&(ad<104)&(td<146);ph,th=ph[ok],th[ok];X=C+direc(ph,th)*Rat(ph,th)[:,None];keep=[]
    from scipy.spatial import cKDTree
    K=cKDTree(X);dead=np.zeros(len(X),bool)
    for i in range(len(X)):
        if not dead[i]:keep.append(i);dead[K.query_ball_point(X[i],gap)]=True
    return X[keep]
def grow(P0,num=17):
    n=len(P0);crown=np.array([.008,C[1]+.115,-.045]);ph,th,_=pol(P0);e=.004;nr=P0-C;nr/=np.linalg.norm(nr,axis=1)[:,None]
    out=P0-crown;out-=(out*nr).sum(1)[:,None]*nr;far=np.linalg.norm(out,axis=1);out/=np.maximum(far,1e-6)[:,None];low=np.clip((C[1]+.07-P0[:,1])/.07,0,1)      # the lower ones lie flatter
    ln=rg.uniform(.040,.056,n)*(1-.70*low);front=np.clip((P0[:,2]-.095)/.05,0,1)*(1-low);ln*=1-.46*front
    d=nr*(1.0-.35*low)[:,None]+out*(.55+.2*low)[:,None]+rg.normal(0,.26,(n,3));d/=np.linalg.norm(d,axis=1)[:,None];st=ln/(num-1);p=P0-nr*.002;L=[p.copy()];bend=rg.normal(0,.05,(n,3));w1=rg.uniform(0,6.28,n)
    for i in range(1,num):
        u=i/(num-1);d=d+np.array([0,-1,0])*(.012+.10*u)*(1+.8*low)[:,None]+bend*np.cos(w1+u*5)[:,None];d/=np.linalg.norm(d,axis=1)[:,None];p=p+d*st[:,None];ph,th,r=pol(p);need=Rat(ph,th)+.0034+.0035*rg.uniform(.3,1,n)*0+.0015;k=np.maximum(0,need-r);q=(p-C)/r[:,None];p=p+q*k[:,None]
        hit=k>0;dd=d-(d*q).sum(1)[:,None]*q;d=np.where(hit[:,None],dd/np.maximum(np.linalg.norm(dd,axis=1),1e-6)[:,None],d);L.append(p.copy())
    L=np.stack(L,1);ok=np.linalg.norm(np.diff(L,axis=1),axis=2).max(1)<.012;return L[ok],ln[ok]      # one that had to jump round an ear is left out
def tubes(L,ln,ns=12,sub=3):
    from scipy.interpolate import CubicSpline
    n,m=L.shape[:2];M=(m-1)*sub+1;X=CubicSpline(np.arange(m),L,axis=1)(np.linspace(0,m-1,M));T=np.gradient(X,axis=1);T/=np.linalg.norm(T,axis=2)[...,None];ref=np.tile([0.,0,1],(n,1));ref=np.where(abs(T[:,0]@[0,0,1])[:,None]>.9,[1.,0,0],ref);A=np.cross(T[:,0],ref);A/=np.linalg.norm(A,axis=1)[:,None];V=[];COL=[];an=np.arange(ns)/ns*2*np.pi;r0=rg.uniform(.0027,.0037,n);s0=rg.uniform(0,6.28,n)
    for i in range(M):
        A=A-(A*T[:,i]).sum(1)[:,None]*T[:,i];A/=np.linalg.norm(A,axis=1)[:,None];Bn=np.cross(T[:,i],A);u=i/(M-1);s=u*ln;tp=np.interp(u,[0,.06,.55,.88,.97,1],[.8,1,1,.82,.5,.12])
        ang=an[None]+0;tw=ang-(s/.0105*np.pi)[:,None]-s0[:,None];two=abs(np.cos(tw));rr=r0[:,None]*tp*(.70+.38*two**.7)*(1+rg.normal(0,.035,(n,ns)));V.append(X[:,i,None]+(np.cos(ang)[...,None]*A[:,None]+np.sin(ang)[...,None]*Bn[:,None])*rr[...,None]);COL.append((.45+.75*two)*(.55+.6*u))
    V=np.stack(V,1);COL=np.stack(COL,1);ix=np.arange(n*M*ns).reshape(n,M,ns);a0=ix[:,:-1];b0=ix[:,1:];q=np.stack([a0,np.roll(a0,-1,2),np.roll(b0,-1,2),b0],-1).reshape(-1,4);t=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]]);return V.reshape(-1,3),t,COL.ravel()
def make(gap=.0098):
    P0=seeds(gap);L,ln=grow(P0);v,t,c=tubes(L,ln);base=np.array([.0105,.0078,.0066]);return v,t,c[:,None]*base,len(L)
if __name__=='__main__':
    from look import render
    v,t,col,n=make();print('twists',n,len(v));np.savez(D+'twists.npz',v=v,t=t,col=col);Image.fromarray(np.hstack([render([(PW,FW,(150,100,75)),(v,t,(95,85,80))],y,(0,1.72,.05),2000,480,640) for y in(0,-35,90,180)])).save(S+'tw.jpg',quality=92)
