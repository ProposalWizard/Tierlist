# 053 · Talent v Hard Work (Messi above, Ronaldo below). One long side-on race, no voice. Format from a TikTok Harry sent (two lanes, one glides, one grinds);
# every obstacle, the look and the ending are ours. Built once, cut in pieces only so it can be drawn in parts: the camera never cuts.
from sets import *
import realkit
MK=dict(skin='#e0ab86',hair='#4b2e20',shirt='#f7f7f5',second='#79bfe8',pattern='stripes:.062',trim='#15161a',shorts='#17181c',socks='#f7f7f5',boots='#cfe4f2',number=10,name='MESSI',ink='#15161a',chest=None,real='arg22m')
RK=dict(skin='#cb9067',hair='#150f0d',shirt='#d5142a',trim='#0d5a3b',shorts='#0d5a3b',socks='#0d5a3b',boots='#f2f2f0',number=7,name='RONALDO',ink='#ffffff',chest=None,real='por7r')
MB=dict(MK,shirt='#a30d43',second='#0b4a94',trim='#0b4a94',shorts='#0b4a94',socks='#0b4a94',boots='#f2d13a',ink='#f6cf2b',real='bar10')
RM=dict(RK,shirt='#f8f8fa',trim='#c9a646',shorts='#f8f8fa',socks='#f8f8fa',boots='#1a1a20',ink='#2b2560',real='rma7')
SW=((0,0),(11.72,1),(22.05,0))   # when the kits change: 0 club, 1 country
def kits(m,A,B,t):
    k=[n for a,n in SW if t>=a][-1]
    if not hasattr(m,'sets'): m.sets=[{},{}]
    m.wear=(A,B)[k];m.faces=m.sets[k]
D_=3.7;MY=1.75;RY=0.;GOLD_='#ffc93c'
LEN=33.0;WX=43.;TOP=13.9
def H(x):
    """how high the lower lane is at x; the upper lane is D_ higher"""
    if x<4: return 0.
    if x<11: return 1.6
    if x<17: return 1.6+3.4*(x-11)/6
    if x<31: return 5.0
    if x<35: return 5.0+2.2*min(1,math.floor((x-31)/4*9+1)/9)
    return 7.2
def key(K,t):
    """a smooth-ish path through [(time, value), ...]: straight between points, eased a little at the corners"""
    if t<=K[0][0]: return K[0][1]
    for (a,u),(b,v) in zip(K,K[1:]):
        if t<=b: return u+(v-u)*(t-a)/(b-a)
    return K[-1][1]
class World:
    def __init__(s):
        kib.FOG[0]=None;sky('#0c1120','#1b2440',.9);s.gr=mat('#2f8a42',.8,spec=.1,glow=.10,key='gr');s.sd=mat('#20263a',.8,spec=.15,key='sd');s.ed=flat('#7f8db3',.9);s.dk=mat('#171c2c',.9,key='dk')
        for lane in(0,1):
            y=MY if lane else RY;dz=D_ if lane else 0
            for x0,x1,h in((-12,4,0),(4,11.02,1.6),(17,20.5,5.),(23.9,31,5.),(35,WX,7.2)): s.slab(x0,x1,h+dz,y)
            for i in range(9): a=31+i*4/9;s.slab(a,a+4/9+.01,5.+2.2*(i+1)/9+dz,y,edge=False)
            box((6.2,1.5,.1),s.sd,(14,y+.02,3.3+dz-.95),(0,-math.degrees(math.atan2(3.4,6)),0));box((6.4,.05,.9),mat('#3a4668',.2,alpha=.35,key='gl'),(14,y+.72,3.3+dz+.42),(0,-math.degrees(math.atan2(3.4,6)),0));box((6.8,1.3,8),s.dk,(14.2,y+.1,-2.9+dz),(0,0,0)) if lane==0 else None
        box((14,5,30),s.sd,(WX+7,1.1,TOP-15));box((14,5,.12),s.gr,(WX+7,1.1,TOP));box((.05,5,.05),s.ed,(WX,1.1,TOP+.05));[box((.10,.55,.10),mat('#46506f',.6,key='hold'),(WX-.04,y,z)) for y in(RY,MY) for z in np.arange((7.9 if y==RY else 11.4),TOP-.2,.62)]
        r=random.Random(3)
        for i in range(44): w=r.uniform(.5,1.7);box((w,.4,40),mat(r.choice(('#1a2138','#222b47','#141a2c','#2a3454')),.9,key='pl%d'%(i%4)),(-14+i*1.75+r.uniform(-.5,.5),9+r.uniform(0,3),6))
        light('SUN',(-6,-9,10),(0,0,0),3.4,'#fff1dc',angle=.12);light('SUN',(9,-6,5),(0,0,0),1.7,'#a8c0ff',shadow=False);light('SUN',(0,10,8),(0,0,0),1.6,'#b9ccff',shadow=False)
        s.m=Man('toon-p6',**MB);s.r=realkit.head(Man('toon-p4',**RM),'por7r');s.b=Ball('ball_classic')
        s.lm=words3d('TALENT',.40,flat('#ffe08a',1.2),(0,0,0),depth=0);s.lr=words3d('HARD WORK',.40,flat('#ffffff',1.1),(0,0,0),depth=0)
        g=lambda a=None,k=1.5: flat(GOLD_,k,a)
        s.st1=[box((.52,1.0,.12),g(),(0,0,-50),bev=.03) for _ in range(5)];s.br=[box((.56,1.0,.12),g(),(0,0,-50),bev=.03) for _ in range(7)];s.st2=[box((.40,1.0,.12),g(),(0,0,-50),bev=.03) for _ in range(12)]
        s.trail=[sph(.055,g(None,1.7),(0,0,-50),seg=6) for _ in range(40)]
        # the gate: a heavy slab on rails, red for one, gold for the other
        ir=mat('#3c4560',.45,.5,key='iron');s.gate=[];s.lampg=[]
        for y,h in((RY,1.6),(MY,1.6+D_)):
            o=[box((.55,1.5,2.5),ir,(0,0,0),bev=.05)]+[box((.60,1.55,.16),flat('#ffd02e',1.),(0,0,0))];s.gate.append((o,y,h));[box((.10,.10,5.4),s.dk,(7.55+k,y+.8,h+2.7)) for k in(-.35,.35)]
            s.lampg.append([(sph(.12,flat('#ff3232',1.6),(6.9,y-.6,h+2.75),seg=10),sph(.12,flat(GOLD_,1.7),(6.9,y-.6,h+2.75),seg=10)),(box((.05,.05,2.4),flat('#ff3232',1.4),(7.14,y-.62,h+1.2)),box((.05,.05,2.4),flat(GOLD_,1.5),(7.14,y-.62,h+1.2)))])
        s.esc=[[box((.44,1.25,.42),mat('#59637f',.5,.3,key='esc'),(0,0,-50)) for _ in range(15)] for _ in(0,1)];s.dots=[[sph(.05,flat(c,1.7),(11.2+i*.46,y-.70,1.6+dz+(.2+i*.46)*3.4/6-.35),seg=6) for i in range(13)] for c,y,dz in(('#ff3a3a',RY,0),(GOLD_,MY,D_))]
        # a giant stone football in each lane
        s.big=[sph(1.32,mat(tex=tx('ball_classic'),rough=.8,spec=.1,key='bigb',c='#8f96aa') if 0 else mat('#5a6480',.85,key='stone'),(27.9,y,5.+dz+1.32),seg=28) for y,dz in((RY,0),(MY,D_))]
        s.seam=[]
        for y,dz in((RY,0),(MY,D_)):
            C=Vector((27.9,y,5.+dz+1.32));o=[]
            for i in range(9):
                q=random.Random(i);n=Vector((q.uniform(-1,.6),-abs(q.uniform(.5,1)),q.uniform(-.8,.9))).normalized();u=n.orthogonal().normalized();v=n.cross(u);P=[C+(n+(u*math.cos(k*1.2566)+v*math.sin(k*1.2566))*.30).normalized()*1.325 for k in range(5)];o.append(tube([tuple(p) for p in P],.022,mat('#2b3247',.9,key='seam'),True))
            s.seam.append(o)
        s.crk=[]
        for i in range(12):
            q=random.Random(40+i);C=Vector((27.9,RY,6.32));n=Vector((-.80,-.55,-.15+q.uniform(-.1,.1))).normalized();p=n.copy();P=[C+n*1.33];d=Vector((q.uniform(-1,1),q.uniform(-1,1),q.uniform(-1,1)))
            for k in range(5): p=(p+d*.17+Vector((q.uniform(-1,1),q.uniform(-1,1),q.uniform(-1,1)))*.09).normalized();P.append(C+p*1.335)
            s.crk.append(tube([tuple(p) for p in P],.020,flat('#ffe9c0',1.5)))
        s.chunk=[(box([random.Random(i).uniform(.2,.6)]*3,mat('#5a6480',.85,key='stone'),(0,0,-50),bev=.03),random.Random(i+99)) for i in range(26)]
        # swinging kettlebells
        s.bell=[]
        for y,dz in((RY,0),(MY,D_)):
            for x in(37.9,40.2):
                r_=D.objects.new('p',None);kib.S.collection.objects.link(r_);r_.location=(x,y,7.2+dz+3.35);cyl(.035,2.2,mat('#7a86a8',.4,.6,key='rod'),(0,0,-1.1),parent=r_);sph(.42,mat('#30384f',.35,.5,key='kb'),(0,0,-2.55),seg=18,parent=r_);t=tube([(.2*math.cos(a/14*6.283),0,-2.12+.2*math.sin(a/14*6.283)) for a in range(14)],.055,mat('#30384f',.35,.5,key='kb'),True);t.parent=r_;l=sph(.09,flat('#ff3232' if y==RY else GOLD_,1.6),(0,-.40,-2.55),seg=8,parent=r_);box((.6,.6,.25),s.dk,(x,y,7.2+dz+3.45));s.bell.append((r_,x,y))
        s.dust=[(sph(.05,mat('#8b97b8',1,glow=.05,alpha=.38,key='du'),(0,0,-50),seg=6),random.Random(i)) for i in range(60)];s.spk=[(sph(.035,flat('#ffe9a8',1.7),(0,0,-50),seg=5),random.Random(i+7)) for i in range(70)]
        # the prize: one gold ball, one light
        au=mat('#f2b52a',.2,.6,glow=.45,spec=.9,rim=(.8,'#fff2b0'),key='gold');s.prize=under([sph(.34,au,(0,0,.34),seg=24)]+[tube([(math.cos(a/20*6.283)*.345,math.sin(a/20*6.283)*.345,0) for a in range(20)],.012,mat('#a8741a',.4,.5,key='gl2'),True)],loc=(WX+2.0,.9,TOP+1.25));cyl(.36,1.2,mat('#e9edf7',.5,key='pli'),(WX+2.0,.9,TOP+.6),r2=.30);s.beam=cyl(1.5,14,flat('#fff0c4',.55,.13),(WX+2.0,.9,TOP+7),r2=.5);light('SPOT',(WX+2.0,-1,TOP+9),(WX+2.0,.9,TOP),2600,'#ffe9b0',.6,spot=38)
        s.fl=light('AREA',(0,-7,9),(0,0,3),700,'#fff3e0',4.,shadow=False)
    def slab(s,x0,x1,h,y,edge=True):
        w=x1-x0;c=(x0+x1)/2;d=1.7;box((w,d,.14),s.gr,(c,y,h-.07));box((w,d,9),s.sd,(c,y+.001,h-4.64));edge and box((w,.03,.03),s.ed,(c,y-d/2,h+.005))
# ------------------------------------------------------------- where they are, second by second
RX=[(0,-3.0),(1.55,3.50),(2.05,3.62),(2.75,4.35),(3.55,6.78),(5.55,6.95),(6.25,8.6),(6.85,11.0),(8.0,12.7),(8.6,12.5),(10.5,17.),(11.3,20.2),(12.05,24.2),(12.9,26.25),(15.75,26.35),(16.7,31.),(17.8,35.),(18.3,36.3),(19.35,38.95),(19.95,39.45),(20.15,39.40),(20.75,38.55),(21.5,38.6),(22.3,42.55),(29.4,42.62),(30.2,43.45),(31.0,43.9),(31.6,43.95),(33,44.05)]
MX=[(0,-3.2),(1.0,.9),(1.5,1.4),(3.3,4.8),(5.3,8.2),(6.5,11.),(10.2,17.),(11.3,20.0),(12.9,24.4),(13.7,26.0),(14.7,26.3),(16.6,31.),(18.1,35.),(20.6,40.8),(21.8,41.3),(22.6,41.4),(24.9,42.42),(26.0,42.45),(28.8,42.62),(29.55,43.45),(30.2,44.6),(31.2,46.1),(31.6,46.15),(33,45.98)]
HITS=(13.62,14.62,15.55);BOLT=26.0
def rz(t):
    x=key(RX,t)
    if 1.55<t<2.75: return mix(0,.02,1)*0+key([(1.55,0),(1.80,.30),(2.05,.10),(2.75,1.6)],t)
    if 11.3<t<12.05: q=(t-11.3)/.75;return 5.+1.35*4*q*(1-q)
    if 22.3<=t: return key([(22.3,7.2),(22.6,7.75),(23.6,8.75),(24.7,9.3),(25.9,10.0),(26.15,9.35),(26.7,9.35),(27.7,10.4),(28.6,11.4),(29.4,12.2),(30.2,TOP),(33,TOP)],t)
    return H(x)
def mz(t):
    x=key(MX,t)
    if t<3.3 and x>1.35: return D_+1.6*ease((x-1.4)/2.7)
    if 20.5<x<23.9: return 5.+D_+.16
    if t>=22.6: return key([(22.6,10.9),(24.9,12.0),(26.0,12.05),(26.35,11.3),(27.0,11.3),(28.0,11.85),(28.8,12.2),(29.55,TOP),(33,TOP)],t)
    return H(x)+D_
def climb(m,x,y,z,t,sp=1.):
    """hands and feet on the wall in front of him"""
    m.at(x,y,90,z).pose('jog',t*.62*sp,inplace=True,look=(0,-24),lean=-4);k=math.sin(t*4.4*sp)
    for sd,g in(('L',1),('R',-1)): m.reach(sd,(WX-.05,y+g*.20,z+1.86+.26*g*k),(-.8,g*.7,-.5))
def race(w,t):
    m,r=w.m,w.r;kits(m,MB,MK,t);kits(r,RM,RK,t);x,z=key(RX,t),rz(t);X,Z=key(MX,t),mz(t);v=(key(RX,t+.05)-key(RX,t-.05))/.1
    # ------------------------------------------------ hard work
    r.feel('angry')
    if 1.55<=t<2.75:
        q=rng(t,2.05,2.75);r.at(x,RY,90,z).pose('jog',.2+t*.8,inplace=True,look=(0,-20),lean=mix(0,40,ease(q)))
        for sd,g in(('L',1),('R',-1)): r.reach(sd,(4.12+.12*q,RY+g*.24,1.62),(-.5,g*.8,mix(-.6,.7,q)))
    elif 3.55<=t<5.55:   # he lifts the gate himself
        q=ease(rng(t,3.75,5.35));sh=.02*math.sin(t*45)*(t>3.8);r.at(x+.16,RY,90,z).pose('ready_shuffle',.1,inplace=True,lean=mix(58,-4,q)+60*sh,look=(0,mix(-20,-12,q)),plant=True)
        for sd,g in(('L',1),('R',-1)): r.reach(sd,(7.26,RY+g*.30,1.6+mix(.10,1.52,q)+sh),(-.3,g*.8,-.6))
        r.feel('shout' if q>.15 else 'angry')
    elif 5.55<=t<6.25: q=rng(t,5.55,6.25);r.at(x,RY,90,z).pose('run',t,inplace=True,lean=42*math.sin(3.1416*min(1,q*1.1)),look=(0,-15))
    elif 6.85<=t<10.5: r.at(x,RY,90,z).pose('sprint',t*1.35,inplace=True,lean=9);r.feel('shout' if 7.8<t<9.2 else 'angry')
    elif 11.3<=t<12.05: r.at(x,RY,90,z).pose('run',.18+.1*(t-11.3),inplace=True,lean=-6,look=(0,-8));[r.reach(sd,r.near('Spine02',(g*.34,-.40,.42)),(0,g,-.3)) for sd,g in(('L',1),('R',-1))];r.feel('shout')
    elif 12.9<=t<15.75:
        h=min(HITS,key=lambda q:abs(q-t-.0));r.at(x,RY,96,z).pose('shot_r',max(0,.62+(t-h)*1.25),loop=False,inplace=True,plant=True);r.feel('shout' if abs(t-h)<.3 else 'angry')
    elif 18.3<=t<19.7: q=rng(t,18.3,19.7);r.at(x,RY,90,z).pose('sliding_tackle',.25+q*1.1,loop=False,inplace=True)
    elif 19.7<=t<21.5:
        if t<20.12: r.at(x,RY,90,z).pose('jog_easy',t,inplace=True)
        elif t<21.0: q=out(rng(t,20.12,20.45));r.at(x,RY,90,z).pose('seated_idle',.2,inplace=True,look=(0,14));r.root.rotation_euler=(math.radians(-42*q),0,math.radians(90));c=r.joint('Hips');r.root.location.z+=z+mix(.75,.15,q)-c.z;r.feel('shock')
        else: q=ease(rng(t,21.0,21.5));r.at(x,RY,90,z).pose('ready_shuffle',.1,inplace=True,lean=mix(55,10,q),plant=True)
    elif 22.3<=t<29.4: climb(r,x,RY,z,t if t<BOLT or t>26.7 else BOLT,1.);r.feel('shout' if BOLT<t<26.9 or t>28.4 else 'angry')
    elif 29.4<=t<30.2:
        q=rng(t,29.4,30.2);r.at(x,RY,90,z).pose('jog',.2,inplace=True,look=(0,-20),lean=mix(0,46,ease(q)))
        for sd,g in(('L',1),('R',-1)): r.reach(sd,(WX+.14,RY+g*.24,TOP+.02),(-.5,g*.8,mix(-.6,.7,q)))
    elif t>=30.2:
        q=ease(rng(t,30.2,30.7));r.at(x,mix(RY,.85,ease(rng(t,30.3,31.2))),90,z).pose('walk' if t<31.3 else 'idle',t*.9,inplace=True,lean=mix(40,5,q));k=ease(rng(t,31.5,32.9));r.reach('R',r.joint('RightHand').lerp(Vector((WX+1.60,.74,TOP+1.62)),k),(0,-.5,-.8));r.feel('stare' if t>31.3 else 'angry')
    else: r.at(x,RY,90,z).pose('sprint' if v>3.6 else 'run',t*(1.15 if v>3 else 1.),inplace=True,lean=6)
    # ------------------------------------------------ talent
    m.feel('flat' if t<BOLT else 'oh');bx=Vector((X+.52+.10*math.sin(t*7),MY-.12,Z+.11));spin=(0,1,0,(X)*7)
    if 1.0<=t<1.5: m.at(X,MY,90,Z).pose('chip',.55+(t-1.0)*1.2,loop=False,inplace=True,plant=True)
    elif 6.5<=t<10.2: q=(t-6.5)%.8/.8;m.at(X,MY,72,Z).pose('juggle',(t-6.5)%1.2,inplace=True,plant=True);j=m.joint('RightToeBase');bx=Vector((X+.36,MY-.16,Z+.42+.62*4*q*(1-q)));m.feel('smug')
    elif 13.7<=t<14.4: m.at(X,MY,90,Z).pose('pass_inside',.35+(t-13.7)*1.1,loop=False,inplace=True,plant=True);m.feel('smug')
    elif 22.6<=t<26.0: m.at(X,MY,90,Z).pose('walk_relaxed',t*.8,inplace=True,look=(0,-14))
    elif 26.0<=t<28.8:
        climb(m,X,MY,Z,t if t>27 else 26.,.9);m.feel('shock' if t<27 else 'angry')
    elif 28.8<=t<29.55:
        q=rng(t,28.8,29.55);m.at(X,MY,90,Z).pose('jog',.2,inplace=True,look=(0,-20),lean=mix(0,46,ease(q)));m.feel('angry')
        for sd,g in(('L',1),('R',-1)): m.reach(sd,(WX+.14,MY+g*.24,TOP+.02),(-.5,g*.8,mix(-.6,.7,q)))
    elif t>=29.55:   # round the back of the plinth to the other side: face to face
        q=ease(rng(t,29.55,30.0));b=ease(rng(t,31.05,31.45));yy=mix(MY,2.35,ease(rng(t,29.7,30.3)));yy=mix(yy,.95,ease(rng(t,30.7,31.5)));m.at(X,yy,mix(90,-90,b),Z).pose('walk' if t<31.4 else 'idle',t*1.15,inplace=True,lean=mix(40,5,q));k=ease(rng(t,31.5,32.9));m.reach('R',m.joint('RightHand').lerp(Vector((WX+2.40,.80,TOP+1.62)),k),(0,.5,-.8));m.feel('stare' if t>31.3 else 'angry')
    else: u=(key(MX,t+.05)-key(MX,t-.05))/.1;m.at(X,MY,90,Z).pose('dribble_run' if u>3 else 'walk_relaxed',t*(1. if u>3 else 1.1),inplace=True);m.feel('smug' if 3.3<t<6 else 'flat')
    # his ball: it draws the way for him
    A=None
    if 1.15<=t<2.3: q=(t-1.15)/1.15;bx=arc(Vector((1.45,MY-.12,D_+.11)),Vector((4.6,MY-.12,D_+1.6+.11)),1.5,q);A=(1.15,2.3,Vector((1.45,MY-.12,D_+.11)),Vector((4.6,MY-.12,D_+1.71)),1.5)
    elif 2.3<=t<3.3: bx=Vector((mix(4.6,5.2,rng(t,2.3,3.3)),MY-.12,D_+1.71))
    elif 11.0<=t<12.0: q=t-11.0;P0=Vector((19.9,MY-.12,D_+5.11));P1=Vector((24.6,MY-.12,D_+5.11));bx=arc(P0,P1,1.4,q);A=(11.,12.,P0,P1,1.4)
    elif 12.0<=t<12.9: bx=Vector((24.75,MY-.12,D_+5.11))
    elif 13.95<=t<14.5: bx=Vector((mix(26.5,27.0,rng(t,13.95,14.02)),MY-.12,D_+5.11+.15*rng(t,14,14.2)))
    elif 21.8<=t<23.0: P0=Vector((41.8,MY-.12,D_+7.31));P1=Vector((WX+.7,MY-.12,TOP+.11));bx=arc(P0,P1,1.6,rng(t,21.8,23.0));A=(21.8,23.,P0,P1,1.6)
    elif t>=23.: bx=Vector((WX+.8,2.6,TOP+.11))
    w.b.at(bx,spin)
    for i,o in enumerate(w.trail):
        o.location=(0,0,-50)
        if A: q=(t-A[0])/(A[1]-A[0])-i*.022;q>0 and setattr(o,'location',arc(A[2],A[3],A[4],q));o.scale=(.075*(1-i/44),)*3
    def light_steps(L,t0,dt,pos,off,wob_=0):
        for i,o in enumerate(L):
            k=out(rng(t,t0+i*dt,t0+i*dt+.18));o.location=pos(i) if k>0 and t<off+i*.02 else (0,0,-50);o.scale=(max(.01,k),)*3
    light_steps(w.st1,1.25,.17,lambda i:(1.72+i*.52,MY,D_+1.6*ease((1.72+i*.52-1.4)/2.7)-.07),4.6)
    light_steps(w.br,11.12,.11,lambda i:(20.62+i*.57,MY,D_+5.+.09),14.4)
    light_steps(w.st2,22.0,.12,lambda i:(41.45+i*.12,MY,10.9+i*.19),BOLT+.05)
    # the gates
    for n,(o,y,h) in enumerate(w.gate):
        up=(1.52*ease(rng(t,3.75,5.35)) if t<6.05 else 1.52*max(0,1-((t-6.05)/.22)**2))+(.02*math.sin(t*45) if 3.8<t<5.5 else 0) if n==0 else 2.7*ease(rng(t,3.2,3.9))
        o[0].location=(7.55,y,h+1.25+max(0,up));o[1].location=(7.55,y,h+.10+max(0,up))
        for a,b in w.lampg[n]: on=n==1 and t>3.15;show(a,not on);show(b,on)
    # escalators: his goes up, the other one comes down
    for n,L in enumerate(w.esc):
        y,dz=((RY,0),(MY,D_))[n];p=(t*(-1.9 if n==0 else .9)/.46)%1
        for i,o in enumerate(L): s_=(i-1+p)*.46;o.location=(11.+s_,y,1.6+dz+s_*3.4/6-.20) if -.1<s_<6.05 else (0,0,-50)
    # the stone footballs
    c=sum(t>=h for h in HITS);show(w.big[0],t<HITS[2]);[show(o,t<HITS[2]) for o in w.seam[0]];[show(o,HITS[0]<=t<HITS[2] and (i<6 or c>1)) for i,o in enumerate(w.crk)]
    j=max([math.exp(-(t-h)*9) for h in HITS if t>=h] or [0]);w.big[0].location=(27.9+.05*j*math.sin(t*70),RY,6.32);tb=14.05;show(w.big[1],t<tb);[show(o,t<tb) for o in w.seam[1]]
    for i,(o,g) in enumerate(w.chunk):
        g.seed(i);q=t-HITS[2];p=(27.9+g.uniform(-.8,.8)+g.uniform(.5,6)*q,RY+g.uniform(-.7,.7)+g.uniform(-3.5,.8)*q,6.3+g.uniform(-.9,1.)+g.uniform(1,6)*q-4.9*q*q);o.location=p if 0<=q<1.6 else (0,0,-50);o.rotation_euler=(q*g.uniform(-6,6),q*g.uniform(-6,6),0)
    # kettlebells
    for i,(o,bx_,y) in enumerate(w.bell):
        if y==RY: a=52*math.sin((t-18.95)*3.0+(0 if i%2==0 else -.52)) if not(i%2 and 20.12<t<20.6) else -20*math.cos((t-20.12)*9)
        else: q=ease(rng(t,18.2,18.7));a=mix(50*math.sin(t*2.6+i),74,q)
        o.rotation_euler=(0,math.radians(a),0)
    # bits: grass and stone dust under his feet, sparks on every hit, gold when the stone turns to light
    E_=[(1.62,(3.95,RY,1.6),0),(2.75,(4.3,RY,1.6),0),(6.27,(7.5,RY,1.65),0),(12.05,(24.2,RY,5.02),0),(20.12,(39.6,RY,8.0),1),(26.03,(WX-.1,RY,12.0),0),(29.4,(WX,RY,TOP),0),(28.85,(WX,MY,TOP),0)]+[(h,(26.75,RY-.3,5.75),1) for h in HITS]+[(tb,(27.2,MY,D_+6.2),2)]+[(a,(0,0,0),3) for a,_ in SW[1:]]
    e=max([q for q in E_ if q[0]<=t] or [(-9,(0,0,0),0)],key=lambda q:q[0]);q=t-e[0]
    for i,(o,g) in enumerate(w.dust): g.seed(i);k=q<.9 and e[2]<2;o.location=(e[1][0]+g.uniform(-1.6,1.2)*(.15+out(q/.8)*.7),e[1][1]+g.uniform(-1.2,.4)*(.2+q),max(e[1][2]+.02,e[1][2]+g.uniform(0,1.4)*out(q/.6)*.7-.6*q*q)) if k else (0,0,-50);o.scale=(max(.001,(.028+.09*q)*(1-q/.9)),)*3
    for i,(o,g) in enumerate(w.spk): g.seed(i);a=g.uniform(0,6.283);k=q<.5 and e[2]>0;s_=g.uniform(1.5,6)*(1 if e[2]==1 else .8);e=e if e[2]!=3 else (e[0],(x,RY,z+1.) if i%2 else (X,MY,Z+1.),3);o.location=(e[1][0]+math.cos(a)*s_*out(q/.5)*.45-(.3 if e[2]==1 else 0),e[1][1]-.4+g.uniform(-.8,.2)*q,e[1][2]+math.sin(a)*s_*out(q/.5)*.45) if k else (0,0,-50);o.scale=(max(.001,.06*(1-q/.5)),)*3
    w.prize.rotation_euler=(0,0,t*1.2)
    # names over their heads
    for o,px,py,pz in((w.lm,X,MY,Z),(w.lr,x,RY,z)): h=(m if o is w.lm else r).joint('Head');o.location=(h.x,h.y-.4,max(h.z+.36,pz+1.0));o.rotation_euler=(math.radians(90),0,0)
    # one camera for the whole race
    e=lambda K,t:sum(K(t+q) for q in(-.45,-.3,-.15,0,.15,.3,.45))/7;ax=e(lambda q:(key(RX,q)*.5+key(MX,q)*.5),t);az=e(lambda q:min(rz(q),TOP-3)*.62+(mz(q)-D_ if mz(q)<TOP-.1 else TOP-3)*.38,t);n=ease(rng(t,22.2,29.5));en=ease(rng(t,30.0,32.6))
    sh=max([math.exp(-(t-h)*7) for h in(*HITS,6.27,20.12,BOLT) if t>=h] or [0]);cx=mix(ax+.35,WX+2.0,max(en,n*.25));cz=mix(az+2.75,TOP+1.15,en);di=mix(mix(13.2,12.4,n),7.2,en);w.fl.location=(cx-1,-7,cz+5)
    cam((cx-mix(1.6,.6,en),-di,cz+mix(.9,.35,en)),(cx,.9,cz),30,roll=mix(-1.2,0,en),shake=.02+.13*sh,t=t*(5 if sh>.05 else 1),f=16,focus=(cx,0,cz))
def seg(n):
    t0=n*LEN/12
    def s_(d):
        w=World();return lambda t:race(w,t0+t)
    s_.__name__=f's_{n}';return s_
def s_race(d,t0=0.):
    w=World();return lambda t:race(w,t0+t)
def shots(T,word):
    import functools;N=12;R=[]
    for i in range(N): f=lambda d,i=i:s_race(d,i*LEN/N);R.append((f'r{i:02d}',f,i*LEN/N,(i+1)*LEN/N))
    return R
def cover():
    """face to face over the gold ball, close, under one light"""
    kib.FOG[0]=None;sky('#0c1120','#232d52',.9);m=Man('toon-p6',**MB);r=realkit.head(Man('toon-p4',**RM),'por7r');rg=random.Random(3)
    for i in range(16): box((rg.uniform(.4,.9),.3,14),mat(rg.choice(('#1a2138','#222b47','#2a3454')),.9,key='cp%d'%(i%3)),(-5+i*.68,4.5+rg.uniform(0,1.5),3))
    box((12,8,.1),mat('#2f8a42',.8,key='cg'),(0,0,-.05));au=mat('#f2b52a',.2,.6,glow=.45,spec=.9,rim=(.8,'#fff2b0'),key='gold');sph(.25,au,(0,-.05,1.36),seg=30);cyl(.20,1.1,mat('#e9edf7',.5,key='pli'),(0,-.05,.55),r2=.17)
    light('AREA',(-2.4,-3.2,3.4),(0,0,1.4),260,'#fff1dc',1.8);light('AREA',(2.6,-2.6,3.),(0,0,1.4),170,'#cfe0ff',1.8,shadow=False);light('SPOT',(0,-.4,6),(0,0,1.2),900,'#ffe2a0',.5,spot=46);light('AREA',(0,3,3),(0,0,1.5),160,'#9fb6ff',1.5,shadow=False)
    r.at(-.66,.05,62).pose('idle',.3,inplace=True,look=(14,4));m.at(.66,.05,-62).pose('idle',.3,inplace=True,look=(-14,4))
    r.reach('R',(-.24,-.16,1.42),(0,-.5,-.8));r.reach('L',(-.22,.06,1.30),(0,.4,-.8));m.reach('L',(.24,-.16,1.42),(0,-.5,-.8));m.reach('R',(.22,.06,1.30),(0,.4,-.8));r.feel('stare');m.feel('stare');cam((0,-3.5,1.62),(0,0,1.50),40,f=9,focus=(0,-.1,1.5))
