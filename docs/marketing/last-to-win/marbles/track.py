# MARBLE RACE (Harry, 27 Dec 2026: "a marble race (aprox 59 seconds) really amazingly done"). The track as numbers: one channel that spirals down
# inside a stadium, from the roof to the pitch, and ends in the goal. Pure numpy; sim.py (physics) and scene.py (pictures) both read it. z is up.
import numpy as np,math
R=.5;WALL=1.55
def smooth(x): x=np.clip(x,0,1);return x*x*(3-2*x)
# plan view: a spiral that tightens, then a hairpin on to the middle of the pitch and straight at the goal
def plan():
    P=[];n=900
    for i in range(n):
        u=i/(n-1);th=math.radians(200)-u*2*math.pi*1.93;a=45-13.5*u-2.5*smooth((u-.45)/.2);b=33-13*u-1.5*smooth((u-.45)/.2);P.append((a*math.cos(th),b*math.sin(th)))
    P=np.array(P);d=P[-1]-P[-4];d/=np.linalg.norm(d)
    # from the end of the spiral: ease round on to y=0 heading +x
    e=P[-1];C=[e,e+d*9,np.array([-33.,0.])+np.array([-3.,0.]),np.array([-24.,0.])];t=np.linspace(0,1,160)[1:,None];B=(1-t)**3*C[0]+3*(1-t)**2*t*C[1]+3*(1-t)*t**2*C[2]+t**3*C[3];S=np.stack([np.linspace(-24,31,160)[1:],np.zeros(159)],1);P=np.concatenate([P,B,S])
    s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]);L=s[-1];q=np.arange(0,L,.5);return np.stack([np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1])],1),q,L
XY,SS,LEN=plan();N=len(SS)
def gs(a,k): r=int(k*3);w=np.exp(-.5*(np.arange(-r,r+1)/k)**2);w/=w.sum();p=np.pad(a,[(r,r)]+[(0,0)]*(a.ndim-1),mode='edge');return np.stack([np.convolve(p[:,j],w,'valid') for j in range(a.shape[1])],1) if a.ndim==2 else np.convolve(p,w,'valid')
def bump(a,b,e=6.): return smooth((SS-a+e)/e)*smooth((b+e-SS)/e)
T0=np.gradient(XY,axis=0);T0/=np.linalg.norm(T0,axis=1)[:,None];NR=np.stack([T0[:,1],-T0[:,0]],1)   # to the right of travel
# side to side: S bends and a quick chicane
WIG=5.2*np.sin((SS-88)/9.5)*bump(92,148,9)+3.4*np.sin((SS-292)/6.2)*bump(292,326,8)
XY=gs(XY+NR*WIG[:,None],3.)
# how steep, metre by metre
SL=.115+.035*bump(94,154)+.03*bump(286,334)+.06*bump(384,416)+.10*bump(8,34)+.12*bump(158,186)-.03*bump(214,238)+.10*bump(244,258)+.05*bump(262,300)+.11*bump(338,360)-.02*bump(LEN-45,LEN)+.03*bump(48,76);Z=np.concatenate([[0],np.cumsum((SL[1:]+SL[:-1])/2*.5)]);Z=Z[-1]-Z+1.0
W=2.55+1.9*bump(50,78,7)+1.3*bump(164,174,6)+.60*bump(94,178,6)+.7*bump(180,190,5)+.8*bump(346,358,5)+1.7*bump(200,226,8)-.55*bump(230,242,5)+1.7*bump(268,284,6)+.35*bump(284,345,6)+2.0*bump(367,381,8)+1.5*bump(410,LEN+9,6)
C3=np.concatenate([XY,Z[:,None]],1);T=np.gradient(C3,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]
STEP=(247.,267.);_a,_b=int(STEP[0]/.5),int(STEP[1]/.5);_z=C3[:,2].copy();NST=8
head=np.unwrap(np.arctan2(T[:,1],T[:,0]));curv=gs(np.gradient(head)/.5,5.);BANK=gs(np.clip(curv*4.5,-.26,.26),7.)        # lean into the bends
RT=np.cross(T,np.tile([0,0,1.],(N,1)));RT/=np.linalg.norm(RT,axis=1)[:,None];UP=np.cross(RT,T)
rt=RT*np.cos(BANK)[:,None]+UP*np.sin(BANK)[:,None];UP=UP*np.cos(BANK)[:,None]-RT*np.sin(BANK)[:,None];RT=rt
for _i in range(_a,_b+1): _u=(_i-_a)/(_b-_a)*NST;_k=math.floor(_u+1e-6);C3[_i,2]=_z[_a]+(_z[_b]-_z[_a])*min(1.,(_k+min(1.,max(0.,(_u-_k-.72)/.28)))/NST)
def at(s,x=0.,z=0.):
    """a point on the track: s metres down it, x to the right, z above the floor"""
    i=min(N-1.001,max(0,s/.5));k=int(i);f=i-k;m=lambda A:A[k]*(1-f)+A[k+1]*f;return m(C3)+m(RT)*x+m(UP)*z
def fr(s): k=int(min(N-1,max(0,round(s/.5))));return C3[k],T[k],RT[k],UP[k],W[k]
def prof(w,h=WALL,n=17): x=np.linspace(-1,1,n);x=np.sign(x)*np.abs(x)**.80;return np.stack([x*w,h*np.abs(x)**7+.10*np.abs(x)**2],1)
def shell(lift=0.,h=WALL,extra=0.):
    V=[];n=17
    for i in range(N):
        p=prof(W[i],h)
        if extra: p=np.concatenate([[[p[0,0]-.05,p[0,1]+extra]],p,[[p[-1,0]+.05,p[-1,1]+extra]]])
        V.append(C3[i]+RT[i]*p[:,:1]+UP[i]*(p[:,1:]+lift))
    V=np.array(V);m=V.shape[1];F=[(i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j) for i in range(N-1) for j in range(m-1)];return V.reshape(-1,3),F,m
# ---- what stands in the way
PEG=[(52+r*4.8,x) for r in range(5) for x in ((-1.75,1.75) if r%2==0 else (0.,))]
BUMP=[(278,-1.7),(278,1.7),(283,0.),(287,-1.5),(287,1.5)]                                  # pinball bumpers: they throw you
PEND=[(100,2.3,2.0,0.),(121,2.2,2.25,1.6),(139,2.0,2.1,3.0),(432,2.1,2.4,2.4)]   # giant footballs on ropes: where, how far they swing, how fast, when
WALLS=[(184,5),(352,5)]                                                              # free-kick walls: dummies that go flying
SPIN=[(169,0.,1.45,3.4),(374,0.,1.45,-3.6)]     # where, across, arm length, turns (rad/s)
ISL=(203,224)                                                                            # the island that splits the track
GATE0=5.6;HALF=238.;KEEP=LEN-7.5;KAMP=2.3;KW=1.9
if __name__=='__main__': print('length',round(LEN,1),'drop',round(Z[0],1),'width',W.min().round(2),W.max().round(2),'steepest',SL.max().round(2),'bank',np.abs(BANK).max().round(2))
