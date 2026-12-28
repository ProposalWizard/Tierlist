# who is who, the clock (speed, slow motion at the line) and the camera. No Blender in here: scene.py and comp.py both read it.
import os,sys,json,math,numpy as np;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D);import track as K
from mathutils import Vector,Quaternion
seed=22;WK=D+'/../../../../.recordings/last-to-win/marbles';R=np.load(f'{WK}/run_{seed}.npz');P,G=R['P'],R['G'];FIRST=float(R['first']);HARR,HOP=[float(x) for x in R['half']];n_=int(FIRST*60)
CROSS=next(i for i in range(n_-90,len(G)) if G[i].max()>K.LEN-12.5)/60 if False else FIRST
RANK=[int(q) for q in np.argsort(-G[n_-1])];CAST=['ARSENAL','MAN CITY','LIVERPOOL','CHELSEA','BRIGHTON','MAN UNITED','SPURS','VILLA','LEEDS','NEWCASTLE','PALACE','HULL','BRENTFORD','BOURNEMOUTH','EVERTON','FOREST','FULHAM','COVENTRY','SUNDERLAND','IPSWICH'];NAME=[None]*20
for k,q in enumerate(RANK): NAME[q]=CAST[k]
T0=.75;SP=1.085;SM0,SM1,SMR=FIRST-.80,FIRST+.10,.36     # starts just before the gate, a touch quicker than life, slow at the line
def _seg(): a=(SM0-T0)/SP;b=a+(SM1-SM0)/(SP*SMR);return a,b
VA,VB=_seg()
def rt(v): return T0+v*SP if v<VA else SM0+(v-VA)*SP*SMR if v<VB else SM1+(v-VB)*SP
def vt(t): return (t-T0)/SP if t<SM0 else VA+(t-SM0)/(SP*SMR) if t<SM1 else VB+(t-SM1)/SP
VEND=vt(FIRST);TOTAL=VEND+3.9;NF=int(TOTAL*30)
def lerp(A,t): i=max(0,min(len(A)-1.001,t*60-1));k=int(i);f=i-k;return A[k]*(1-f)+A[k+1]*f
def marbles(t):
    i=max(0,min(len(P)-1.001,t*60-1));k=int(i);f=i-k;pos=P[k,:,:3]*(1-f)+P[k+1,:,:3]*f;q=[Quaternion(P[k,j,3:]).slerp(Quaternion(P[k+1,j,3:]),f) for j in range(20)];return [Vector(p) for p in pos],q
# the camera follows a smooth point just behind the leaders
_top=np.sort(G,1)[:,::-1];_f=_top[:,0]*.78+_top[:,1]*.16+_top[:,2]*.06;_f=np.maximum(_f,_top[:,0]-2.2)
def gs(a,k): r=int(k*3);w=np.exp(-.5*(np.arange(-r,r+1)/k)**2);w/=w.sum();return np.convolve(np.pad(a,r,mode='edge'),w,'valid')
FOC=gs(_f,20);c3=np.stack([K.gs(K.C3[:,i],7) for i in range(3)],1)
def pt(s,out=0.,z=0.):
    i=min(K.N-1.001,max(0,s/.5));k=int(i);f=i-k;p=c3[k]*(1-f)+c3[k+1]*f
    if s>K.LEN: p=p+K.T[-1]*(s-K.LEN)
    if s<0: p=p+K.T[0]*s
    r=np.array([p[0]/45**2,p[1]/33**2,0]);r/=np.linalg.norm(r)+1e-9;return Vector(p+r*out+np.array([0,0,z]))
# shots: from (second of the race), kind
SHOTS=[(0,'grid'),(2.6,'front'),(6.6,'chase'),(13.0,'high'),(17.0,'chase'),(21.6,'side'),(24.0,'half'),(32.2,'chase'),(37.6,'front'),(42.4,'side'),(46.2,'chase'),(50.6,'high'),(53.4,'chase2'),(56.2,'goal')]
def camera(v):
    t=rt(v);i=max(k for k,(a,_) in enumerate(SHOTS) if t>=a);a,kd=SHOTS[i];b=SHOTS[i+1][0] if i+1<len(SHOTS) else FIRST+4;u=(t-a)/(b-a);s=float(lerp(FOC[:,None],t)[0]);e=u*u*(3-2*u)
    if kd=='grid': return pt(12.6-1.4*e,1.4,4.2-1.0*e),pt(3.0+1.6*e,0,.5),24,0
    if kd=='chase': return pt(s-10.5+1.2*e,-.6,7.0),pt(s+2.6,0,.1),20,0
    if kd=='chase2': return pt(s-9.0,-.4,5.6),pt(s+3.0,0,.3),20,0
    if kd=='front': return pt(s+10.2-1.2*e,-1.2,4.8),pt(s-4.6,0,.2),21,0
    if kd=='front2': return pt(s+9.6,1.4,5.4),pt(s-4.8,0,.1),21,0
    if kd=='side': return pt(s+4.5,-11.5+1.5*e,8.4),pt(s-.8,0,.2),19,0
    if kd=='high': return pt(s-5.5,-9.0,14.5-2.0*e),pt(s+.8,0,0),20,0
    if kd=='half': return pt(K.HALF+10.0-1.8*e,-1.0,5.6-.8*e),pt(K.HALF-3.4,0,-.4),19,0
    g=Vector(K.C3[-1]);w=max(0,v-VEND);LX=float(K.at(K.LEN-4.9)[0]);M=marbles(t)[0]
    if t<SM0-.25:      # coming home: from under the crossbar, looking back up the last straight
        k=min(1,max(0,(t-a)/(SM0-.25-a)));k=k*k*(3-2*k);return Vector((LX+.2,g.y-.4,g.z+6.6-.8*k)),Vector((LX-14+5.5*k,0,g.z+.3)),20,0
    win=M[RANK[0]];my=(win.y+M[RANK[1]].y)/2;top_=Vector((LX-1.9,my*.75,g.z+7.6)),Vector((LX-.55,my*.75,g.z))
    if w<=.55: return top_[0],top_[1],22,0      # straight down on the goal line, in slow motion
    q=min(1,(w-.55)/1.0);q=q*q*(3-2*q);B_=Vector((win.x-4.4,win.y-1.0,win.z+3.6));return top_[0].lerp(B_,q),top_[1].lerp(win+Vector((0,0,.5)),q),22+6*q,0
