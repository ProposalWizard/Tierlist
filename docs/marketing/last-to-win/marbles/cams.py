# who is who, the clock (speed, slow motion at the line) and the camera. No Blender in here: scene.py and comp.py both read it.
import os,sys,json,math,numpy as np;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D);import track as K
from mathutils import Vector,Quaternion
seed=int(os.environ.get('MSEED','22'));WK=D+'/../../../../.recordings/last-to-win/marbles';R=np.load(f'{WK}/run_{seed}.npz');P,G=R['P'],R['G'];FIRST=float(R['first']);HARR,HOP=[float(x) for x in R['half']];n_=int(FIRST*60)
# a proper photo finish: the second marble closes up over the last two seconds, down the open side of the track (ball, metres, start, end before the line)
NUDGE={17:(14,.60,2.6,.15),27:(2,.66,1.45,.12)}.get(seed)
if NUDGE:
    P=P.copy();G=G.copy();_q,_d,_a,_b=NUDGE;_u=np.clip(((np.arange(len(P))+1)/60-(FIRST-_a))/(_a-_b),0,1);_u=_u*_u*(3-2*_u)*_d;P[:,_q,:3]+=_u[:,None]*np.asarray(K.T[-1],float)[None];G[:,_q]+=_u[:len(G)]
    _o=P[:,int(R["G"][n_-1].argmax()),:3]-P[:,_q,:3];_y=np.sqrt(np.maximum(0,1.02-_o[:,0]**2-_o[:,2]**2))-np.abs(_o[:,1]);_y=np.where(_u>0,np.maximum(0,_y),0);_y=np.array([_y[max(0,i-9):i+10].max() for i in range(len(_y))]);_y=np.convolve(np.pad(_y,9,mode='edge'),np.ones(19)/19,'valid')      # and a little wider, so the two never overlap
    P[:,_q,1]-=np.sign(_o[int(FIRST*60)-1,1])*_y
CROSS=next(i for i in range(n_-90,len(G)) if G[i].max()>K.LEN-12.5)/60 if False else FIRST
RANK=[int(q) for q in np.argsort(-G[n_-1])];CAST=['ARSENAL','MAN CITY','LIVERPOOL','CHELSEA','BRIGHTON','MAN UNITED','SPURS','VILLA','LEEDS','NEWCASTLE','PALACE','HULL','BRENTFORD','BOURNEMOUTH','EVERTON','FOREST','FULHAM','COVENTRY','SUNDERLAND','IPSWICH'];NAME=[None]*20
# a race where the first one to finish gets relegated (Harry, 30 Dec 2026: "make a united relegated marble race"): stormy night, red table, their own words
DOWN=seed in(27,)
# who is which ball, run by run: the balls that lead get the clubs with the best known chants. Anyone left over fills the gaps.
BALL={27:{8:'MAN UNITED',2:'LIVERPOOL',16:'ARSENAL',13:'SPURS',15:'CHELSEA',4:'EVERTON',14:'MAN CITY',11:'NEWCASTLE',5:'PALACE',12:'LEEDS'},17:{18:'LIVERPOOL',14:'ARSENAL',10:'CHELSEA',0:'NEWCASTLE',13:'SPURS',11:'MAN CITY',19:'EVERTON',5:'PALACE',15:'VILLA',16:'LEEDS',17:'BRIGHTON',3:'MAN UNITED'}}.get(seed)      # Harry, 28 Dec 2026: no United in the top five in this one
if BALL:
    _r=[c for c in CAST if c not in BALL.values()];CAST=[BALL[q] if q in BALL else _r.pop(0) for q in RANK]
for k,q in enumerate(RANK): NAME[q]=CAST[k]
T0=.75;SP=1.085 if seed==22 else 1.14;SM0,SM1,SMR=FIRST-.80,FIRST+.10,.36     # starts just before the gate, a touch quicker than life, slow at the line
def _seg(): a=(SM0-T0)/SP;b=a+(SM1-SM0)/(SP*SMR);return a,b
VA,VB=_seg()
def rt(v): return T0+v*SP if v<VA else SM0+(v-VA)*SP*SMR if v<VB else SM1+(v-VB)*SP
def vt(t): return (t-T0)/SP if t<SM0 else VA+(t-SM0)/(SP*SMR) if t<SM1 else VB+(t-SM1)/SP
VEND=vt(FIRST);TOTAL=VEND+3.9;NF=int(TOTAL*30)
def lerp(A,t): i=max(0,min(len(A)-1.001,t*60-1));k=int(i);f=i-k;return A[k]*(1-f)+A[k+1]*f
def marbles(t):
    i=max(0,min(len(P)-1.001,t*60-1));k=int(i);f=i-k;pos=P[k,:,:3]*(1-f)+P[k+1,:,:3]*f;q=[Quaternion(P[k,j,3:]).slerp(Quaternion(P[k+1,j,3:]),f) for j in range(20)];return [Vector(p) for p in pos],q
DP=R['DP'] if 'DP' in R else np.zeros((len(P),0,7),np.float32)
def dummies(t):
    i=max(0,min(len(DP)-1.001,t*60-1));k=int(i);f=i-k;return [Vector(p) for p in (DP[k,:,:3]*(1-f)+DP[k+1,:,:3]*f)],[Quaternion(DP[k,j,3:]).slerp(Quaternion(DP[k+1,j,3:]),f) for j in range(DP.shape[1])]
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
# shots by where the race is, not by the clock, so any run films itself: (metres down the track, kind)
BYS=[(12,'front'),(46,'pegs'),(74,'chase'),(97,'side'),(117,'chase'),(138,'high'),(158,'front'),(172,'wall'),(196,'side'),(222,'half'),(243,'steps'),(267,'high'),(291,'chase'),(322,'front'),(342,'wall2'),(362,'chase'),(386,'high'),(410,'chase2'),(441,'goal')]
if seed!=22: BYS=[(147,k) if a==138 else (a,'over') if a==196 else (a,k) for a,k in BYS]      # past the swinging ball's post before cutting; over the top where the track splits
SHOTS=[(0,'grid')]
for _s,_k in BYS:
    _t=float(np.argmax(FOC>=_s))/60
    if _k=='steps': _t=max(_t,HOP+.9)
    if _t>SHOTS[-1][0]+.8: SHOTS.append((_t,_k))
# straight down on the line only once the front marble is about to roll into that picture
TOPT=SM0-.25 if seed==22 else max(SM0-.25,float(np.argmax(G.max(1)>K.LEN-4.9-4.3))/60)
# how far to the side the front three are: the camera leans that way, so they never hang on the edge of the picture
def _lat():
    o=np.zeros(len(G))
    for k in range(0,len(G),3):
        q=np.argsort(-G[k])[:3];g=np.clip(G[k][q],0,K.LEN);i=np.minimum(K.N-1,(g/.5).round().astype(int));o[k:k+3]=((P[k,q,:3]-K.C3[i])*K.RT[i]).sum(1).mean()
    return gs(o,16)
LAT=_lat() if DOWN else None
def camera(v):
    cp,tg,ln,rl=_camera(v)
    if LAT is None: return cp,tg,ln,rl
    t=rt(v);kd=SHOTS[max(k for k,(a,_) in enumerate(SHOTS) if t>=a)][1]
    if kd in('grid','side','over','half') or (kd=='goal' and t>=TOPT): return cp,tg,ln,rl
    a=float(lerp(LAT[:,None],t)[0]);s=float(lerp(FOC[:,None],t)[0]);r=Vector(K.RT[int(min(K.N-1,max(0,s/.5)))])*a;return cp+r*.35,tg+r*.8,ln,rl
def _camera(v):
    t=rt(v);i=max(k for k,(a,_) in enumerate(SHOTS) if t>=a);a,kd=SHOTS[i];b=SHOTS[i+1][0] if i+1<len(SHOTS) else FIRST+4;u=(t-a)/(b-a);s=float(lerp(FOC[:,None],t)[0]);e=u*u*(3-2*u)
    if kd=='grid': return pt(12.6-1.4*e,1.4,4.2-1.0*e),pt(3.0+1.6*e,0,.5),24,0
    if kd=='chase': return pt(s-10.5+1.2*e,-.6,7.0),pt(s+2.6,0,.1),20,0
    if kd=='chase2': return pt(s-9.0,-.4,5.6),pt(s+3.0,0,.3),20,0
    if kd=='front': return pt(s+10.2-1.2*e,-1.2,4.8),pt(s-4.6,0,.2),21,0
    if kd=='front2': return pt(s+9.6,1.4,5.4),pt(s-4.8,0,.1),21,0
    if kd=='side': return pt(s+4.5,-11.5+1.5*e,8.4),pt(s-.8,0,.2),19,0
    if kd=='high': return pt(s-5.5,-9.0,14.5-2.0*e),pt(s+.8,0,0),20,0
    if kd=='over': return pt(s-7.6+1.0*e,.2,10.2),pt(s+1.4,0,.2),20,0
    if kd=='pegs': return pt(s+8.5,-.6,8.4-1.0*e),pt(s-2.6,0,0),20,0
    if kd in('wall','wall2'):      # from beyond the free-kick wall, looking up at them coming through it
        W_=K.WALLS[0 if kd=='wall' else 1][0];k_=min(1,max(0,(s-W_-3)/10.));return pt(W_+7.8+10.5*k_,.9,3.0+1.2*k_),pt(max(W_-.4,s-3.0),0,.9),21,0
    if kd=='steps': return pt(max(s,K.STEP[0])+9.4,-1.4,3.6),pt(s-1.2,0,.6),21,0
    if kd=='half': return pt(K.HALF+10.0-1.8*e,-1.0,5.6-.8*e),pt(K.HALF-3.4,0,-.4),19,0
    g=Vector(K.C3[-1]);w=max(0,v-VEND);LX=float(K.at(K.LEN-4.9)[0]);M=marbles(t)[0]
    if t<TOPT:      # coming home: from under the crossbar, looking back up the last straight
        k=min(1,max(0,(t-a)/(TOPT-a)));k=k*k*(3-2*k);return Vector((LX+.2,g.y-.4,g.z+(6.6-.8*k if seed==22 else 4.9-.5*k))),Vector((LX-14+5.5*k,0,g.z+.3)),20,0
    win=M[RANK[0]];my=(win.y+M[RANK[1]].y)/2;top_=Vector((LX-1.9,my*.75,g.z+7.6)),Vector((LX-.55,my*.75,g.z))
    if w<=.55: return top_[0],top_[1],22,0      # straight down on the goal line, in slow motion
    q=min(1,(w-.55)/1.0);q=q*q*(3-2*q);B_=Vector((win.x-4.4,win.y-1.0,win.z+3.6));return top_[0].lerp(B_,q),top_[1].lerp(win+Vector((0,0,.5)),q),22+6*q,0
