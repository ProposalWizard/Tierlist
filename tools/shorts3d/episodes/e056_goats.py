# 055 · Messi v Ronaldo, version 3 (Harry, 26 Dec 2026: "age wise this has to line up, Ronaldo is older", "I don't know if the hook is strong enough when it's not clearly messi vs ronaldo"): one clock for both, opens and ends on the face-off. Two real careers in two lanes, football grounds behind them, both reach the golden goat together.
# Messi (top): Barcelona as a small boy, Ronaldinho's back, Xavi and Iniesta's hands, a man from FIFA with gold balls, then lost finals and leaving. Ronaldo (below): Madeira, Lisbon, Manchester, Madrid.
# Cartoon only, our own drawings of badges and trophies. One take: the shots() pieces are only there so it can be drawn in parts.
from sets import *
import realkit,e053_race as O
L2=2.2;U0=5.6;U1=6.8;OPEN=2.6;RL=51.;LEN=OPEN+RL;XB=14.;XG=(22.,27.3);XL=32.3;XC=(48.0,48.7);WX=57.;TOP=13.2;UY=1.9;LY=0.;GO='#ffc93c';HD=.45
MB,MA,RM,RP=O.MB,O.MK,O.RM,O.RK
RS=dict(O.RK,shirt='#f3f5f2',second='#0c7a46',pattern='hoops:.085',trim='#0c7a46',shorts='#15171a',socks='#0c7a46',number=28,ink='#15171a',real=None)
RU=dict(O.RK,shirt='#c8102e',trim='#f4f4f4',shorts='#f4f4f4',socks='#17181c',boots='#e9e9ea',ink='#ffffff',real=None)
RJ=dict(O.RK,shirt='#f4f4f4',second='#15161a',pattern='stripes:.07',trim='#15161a',shorts='#f4f4f4',socks='#f4f4f4',boots='#e9e9ea',ink='#15161a',real=None)
KA=dict(skin='#e6b48e',hair='#4b2e20',shirt='#c4162b',second='#17181c',pattern='halves',trim='#17181c',shorts='#17181c',socks='#c4162b',boots='#5b4a3a',chest=None)
KM=dict(skin='#e6b48e',hair='#4b2e20',shirt='#a30d43',second='#0b4a94',pattern='stripes:.05',trim='#0b4a94',shorts='#0b4a94',socks='#0b4a94',boots='#f2d13a',number=30,ink='#f6cf2b',chest=None)
KR=dict(skin='#cb9067',hair='#150f0d',shirt='#8d8a7c',trim='#6f6b5e',shorts='#4d4a44',socks='#cb9067',boots='#7a5a40',chest=None)
DI=dict(MB,skin='#8a5a3c',hair='#120d0b',name='RONALDINHO',real=None);XA=dict(MB,skin='#dfae88',hair='#17110e',number=6,name='XAVI',real=None);IN=dict(MB,skin='#efc9ae',hair='#3a2a20',number=8,name='INIESTA',real=None)
FI=dict(suit='#1c2333')
DF=dict(skin='#e2b08a',hair='#5a3a22',shirt='#2b3f8f',trim='#ffffff',shorts='#ffffff',socks='#2b3f8f',boots='#17181b',chest=None,number=5,ink='#ffffff')
key=O.key
def LH(x): return 0. if x<4 else 1.1 if x<11 else 1.1+(L2-1.1)*(x-11)/5 if x<16 else L2
def UH(x): return U0 if x<XL else U1
# --------------------------------------------------------------------------- second by second
RX=[(0,-2.4),(1.7,3.2),(2.05,3.55),(2.5,3.1),(2.9,2.75),(3.7,2.9),(4.4,3.60),(5.2,4.35),(7.,9.2),(7.7,11.),(9.6,13.6),(10.5,12.4),(12.6,16.),(13.1,17.55),(14.9,17.7),(15.5,19.4),(17.0,24.0),(17.25,24.5),(17.55,25.2),(18.5,25.2),(19.4,27.4),(20.2,29.4),(20.7,30.0),(23.9,30.2),(24.7,33.4),(25.3,34.75),(25.9,35.7),(27.0,37.4),(28.6,39.0),(30.2,42.0),(31.2,44.4),(32.4,45.2),(33.4,47.2),(34.2,49.4),(34.6,50.1),(35.6,50.4),(36.6,51.0),(38.0,55.2),(38.6,WX-.40),(46.0,WX-.38),(46.8,WX+.45),(47.6,WX+.9),(51,WX+1.05)]
MX=[(0,-1.6),(1.6,2.4),(3.6,3.0),(5.0,4.6),(7.,8.4),(9.2,12.2),(9.8,12.9),(10.9,13.2),(12.6,15.8),(14.9,18.4),(15.6,20.6),(16.0,21.1),(16.4,21.4),(20.6,27.7),(21.2,28.1),(21.6,28.5),(23.0,31.1),(23.6,31.3),(25.2,31.4),(25.9,32.9),(26.8,35.05),(27.8,37.35),(28.8,39.65),(29.8,41.95),(30.3,43.4),(33.9,43.9),(36.3,47.6),(36.6,47.85),(38.7,47.95),(39.4,48.75),(40.1,50.2),(41.4,55.9),(41.7,WX-.40),(46.0,WX-.38),(46.8,WX+.45),(47.5,WX+1.8),(48.2,WX+3.1),(48.6,WX+3.15),(51,WX+2.98)]
KICK=(21.5,22.5,23.45);SMASH=((30.2,42.0),(31.2,44.4),(33.4,47.2),(34.2,49.4),(35.25,51.9));SLIP=42.6;FALL=36.6
GIVE=((26.8,35.6),(27.8,37.9),(28.8,40.2),(29.8,42.5),(32.35,44.35));LOSE=(30.45,31.35,33.0);LAST=43.9
YEAR=[(0,1993),(7.0,1997),(10.0,2000),(15.6,2003),(16.4,2004),(20.6,2005.9),(23.6,2007),(25.35,2008),(26.1,2009),(27.6,2009.9),(27.8,2010),(28.8,2011),(29.8,2012),(30.1,2013),(30.44,2014),(31.34,2015),(32.99,2016),(34.2,2017),(35.2,2018),(35.9,2019),(36.6,2021),(41.5,2022),(43.9,2023),(46.5,2025),(47.,2026)]
# ---- the speed ramp (Harry, 27 Dec 2026: "cut the start ... get it down to 40-43 seconds using a speed ramp"): fast through the running, slow on the moments
GOAL=42.0
SLOW=((1.75,2.65,.85),(9.9,10.9,1.15),(15.35,16.0,.95),(17.1,17.9,.75),(19.4,20.2,.95),(23.2,23.9,.80),(25.3,25.9,1.05),(26.7,27.2,1.1),(30.1,30.75,.95),(31.15,31.7,1.),(32.9,33.8,1.0),(34.65,35.6,.58),(36.45,37.3,.75),(42.45,43.3,.85),(43.8,44.3,1.05),(45.9,46.9,.95),(47.6,51.01,1.0))
def _ramp(fast):
    n=int(RL*200);V=[0.];sp=[]
    for i in range(n):
        t=i/200;q=fast
        for a,b,v in SLOW: k=max(0.,min(1.,(t-a+.22)/.22))*max(0.,min(1.,(b+.22-t)/.22));k=k*k*(3-2*k);q=min(q,fast+(v-fast)*k)
        V.append(V[-1]+1/200/q)
    return V
def _fit():
    a,b=1.,5.
    for _ in range(40): m=(a+b)/2;a,b=(m,b) if _ramp(m)[-1]>GOAL else (a,m)
    return a,_ramp(a)
FAST,_V=_fit();LEN=GOAL
def vt(t):
    """race time -> time in the finished video"""
    i=min(len(_V)-2,max(0,int(t*200)));return _V[i]+(_V[i+1]-_V[i])*(t*200-i)
def rt(v):
    """time in the finished video -> race time"""
    import bisect
    i=min(len(_V)-2,max(0,bisect.bisect_right(_V,v)-1));return min(RL-.001,(i+(v-_V[i])/(_V[i+1]-_V[i]))/200)
def year(t): return int(key(YEAR,t)+.001)
def count(t):
    m=sum(t>=a for a,_ in GIVE)+(t>=35.9)+(t>=37.6)+(t>=LAST);r=(t>=25.45)+sum(t>=a for a,_ in SMASH[:4]);return m,r
def rz(t):
    x=key(RX,t)
    if t<5.2: return key([(1.7,0),(1.88,.42),(2.1,.10),(2.35,0),(3.7,0),(3.95,.35),(4.4,.05),(5.2,1.1)],t)
    if 19.4<=t<20.2: q=(t-19.4)/.8;return L2+1.15*4*q*(1-q)
    if 25.3<=t<25.9: q=(t-25.3)/.6;return L2+1.05*4*q*(1-q)
    if t>=38.6: return key([(38.6,L2),(39.0,3.0),(40.4,4.7),(41.6,6.1),(42.5,7.1),(42.75,6.15),(43.3,6.15),(44.2,7.7),(45.1,9.7),(46.0,11.45),(46.8,TOP),(51,TOP)],t)
    return LH(x)
def mz(t):
    x=key(MX,t)
    if 16.<=t<21.2: return key([(16.,U0),(16.4,U0+.95),(20.6,U0+.95),(21.2,U0)],t)
    if 23.6<=t<25.9: return key([(23.6,U0),(23.9,U0+.75),(24.1,U0+.70),(25.1,U1+.10),(25.9,U1)],t)
    if FALL<=t<39.4: return key([(FALL,U1),(36.95,U1-1.75),(38.,U1-1.75),(38.5,U1-1.35),(39.4,U1)],t)
    if t>=41.7: return key([(41.7,U1),(42.1,7.5),(43.0,8.7),(43.25,8.2),(43.7,8.2),(44.6,9.8),(46.0,11.45),(46.8,TOP),(51,TOP)],t)
    return UH(x)
def goat(loc,s=1.):
    """a golden goat on its plinth: our own little statue"""
    au=mat('#f2b52a',.2,.55,glow=.42,spec=.9,rim=(.8,'#fff2b0'),key='gold');ey=mat('#3a2408',.4,key='goateye')
    o=[sph(.25,au,(0,0,.64),(1.45,.74,.86),seg=20),sph(.25,au,(-.19,0,.69),(.95,.78,1.02),seg=18),sph(.23,au,(.21,0,.66),(.95,.80,.98),seg=18),sph(.15,au,(-.42,0,1.08),(1.15,.74,.88),seg=16),sph(.085,au,(-.56,0,1.02),(1.25,.80,.80),seg=12)]
    o.append(cyl(.135,.44,au,(-.32,0,.89),(0,-24,0),r2=.095));o+=[cyl(.042,.48,au,(x,y,.27),r2=.062) for x in(-.25,.26) for y in(-.12,.12)]+[cyl(.056,.07,au,(x,y,.035),r2=.046) for x in(-.25,.26) for y in(-.12,.12)]
    for y in(-.06,.06): o.append(tube([(-.38+.17*(1-math.cos(a*.30)),y*(1+a*.13),1.17+.25*math.sin(a*.30)) for a in range(9)],.030,au));o.append(sph(.06,au,(-.33,y*2.5,1.09),(.7,1.7,.45),seg=8));o.append(sph(.020,ey,(-.50,y*1.55,1.11),(1,.7,1),seg=8))
    o+=[cyl(.008,.20,au,(-.53,0,.86),r2=.042),sph(.055,au,(.385,0,.84),(.8,.7,1.6),seg=10)];g=under(o,loc=loc);g.scale=(s,)*3;return g
def gold(r=.17): return sph(r,mat('#f2b52a',.2,.6,glow=.45,spec=.9,rim=(.8,'#fff2b0'),key='gold'),(0,0,-50),seg=16)
class World:
    def __init__(s):
        kib.FOG[0]=None;sky('#26335c','#0b1230',1.1);s.gr=mat('#2f9444',.8,spec=.1,glow=.12,key='gr');s.ln=flat('#eef4ff',.95);s.cn=mat('#aab2c4',.9,key='cn');s.dk=mat('#1d2436',.9,key='dk');s.rows=[]
        def floor(x0,x1,h,y,top,side=None,th=.45): w=x1-x0;c=(x0+x1)/2;box((w,1.9,.12),top,(c,y,h-.06));box((w,1.9,th),side or s.dk,(c,y,h-.12-th/2));box((w,.03,.03),s.ln,(c,y-.95,h+.005))
        cob=mat('#8a8579',.95,key='cob');s.floor=floor
        # ---- his streets, then his grounds
        floor(-12,4,0,LY,cob,mat('#5b574e',.95,key='cb2'),9);floor(4,11,1.1,LY,cob,mat('#5b574e',.95,key='cb2'),9);floor(16,WX,L2,LY,s.gr,s.dk,9)
        [box((.5,.04,.5),mat('#6b665b',.9,key='st%d'%(i%2)),(3.98,-.7+i*.36,.3+.5*(i%2))) for i in range(5)]
        # ---- Barcelona: the floor is there for him, then it is not
        floor(-12,XB,U0,UY,mat('#b08a63',.95,key='dirt'));floor(XB,XG[0],U0,UY,s.gr);floor(XG[1],XL,U0,UY,s.gr);floor(XL,XC[0],U1,UY,s.gr);floor(XC[1],WX,U1,UY,s.gr);box((.08,1.9,U1-U0),s.dk,(XL,UY,(U0+U1)/2))
        s.crumb=[(box((.42,.6,.42),s.dk if i%2 else s.gr,(0,0,-50)),XC[0]+.15+.42*(i%2),UY-.62+.62*(i//2)) for i in range(6)]
        def ground(x0,x1,z,y,crowd,board,ink,text,rows=6,wall='#28324a',dim=.62):
            b4=set(D.objects);R=terrace(x0,x1,y,rows,crowd=crowd,z0=.75,c='#59627a',each=9.,step=(.62,.40));k=max(1,round((x1-x0)/4.6));w=(x1-x0)/k
            for i in range(k): box((w-.06,.08,.62),mat(board,.5,glow=.5,key='bd'+board),(x0+(i+.5)*w,y-.35,.33));words3d(text[i%len(text)],.42,flat(ink,1.05),(x0+(i+.5)*w,y-.41,.33),depth=0)
            box((x1-x0,.3,rows*.4+3),mat(wall,.9,key='w'+wall),((x0+x1)/2,y+.9+rows*.62,rows*.2+1));box((x1-x0,.02,rows*.4+2.2),flat('#0a1028',.6,dim),((x0+x1)/2,y-.30,.70+(rows*.4+2.2)/2));g=under([o for o in D.objects if o not in b4 and o.parent is None],loc=(0,0,z));s.rows+=R
        bl,rd,gn,mx,sk_,ye=[(f'crowd_{c}_0',f'crowd_{c}_1') for c in('blue','red','green','mixed','sky','yellow')]
        ground(XB+.2,XC[1],U0+.1,UY+3.6,(bl[0],rd[0],bl[1],rd[1]),'#0b3f86','#ffd84a',('BARCELONA','KNOWITBALL'),9,dim=.74);ground(XC[1],72,U1,UY+3.6,(sk_[0],sk_[1]),'#5aaee0','#ffffff',('QATAR 2022','KNOWITBALL'),9,dim=.70)
        ground(11,21.4,L2-.5,3.05,gn,'#0c6b3f','#ffffff',('LISBON','KNOWITBALL'),4);ground(21.4,36.6,L2,3.05,rd,'#a90f28','#ffffff',('MANCHESTER','KNOWITBALL'),4);ground(36.6,51.2,L2,3.05,(mx[0],'crowd_mixed_1'),'#f2f4fa','#2b2560',('MADRID','KNOWITBALL'),4);ground(51.2,WX,L2,3.05,(mx[0],'crowd_mixed_1'),'#15161a','#f4f4f4',('TURIN','KNOWITBALL'),4)
        # Madeira: a steep hill of small houses with tin and tile roofs, washing on a line, one street lamp
        q=random.Random(8);box((22,.4,8),mat('#31523f',.95,key='hill'),(0,5.6,1.2),(0,0,0))
        for i in range(30): x,r_=-10+i%10*2.05+q.uniform(-.3,.3),i//10;z=.55+r_*1.15+q.uniform(-.2,.2)+.05*x;y=3.2+r_*.75;w=q.uniform(1.2,1.7);h=q.uniform(.9,1.2);box((w,.7,h),mat(q.choice(('#d9d2c2','#cfae8e','#b9c3bd','#c99a83','#e4dccb')),.9,key='hs%d'%(i%5)),(x,y,z));box((w+.14,.84,.12),mat(q.choice(('#9c4a30','#7d7f84','#8a3f2a')),.9,key='rf%d'%(i%3)),(x,y,z+h/2+.05),(0,q.uniform(-5,5),0));box((.22,.05,.26),flat('#ffd98a',1.) if q.random()<.45 else mat('#3a4250',.6,key='wn'),(x+q.uniform(-.3,.3),y-.37,z+.05))
        box((24,.02,7),flat('#0a1420',.6,.34),(0,2.62,2.0))
        q=random.Random(21);box((XB+14,.4,5),mat('#4a5a7e',.95,key='hill2'),((XB-12)/2,UY+4.4,U0+1.2))
        for i in range(14): x=-9+i*1.72+q.uniform(-.15,.15);w=q.uniform(1.3,1.65);h=q.uniform(1.3,2.2);c_=q.choice(('#c7b299','#9fb4bd','#c98f6b','#d9c9a4','#a7a08f'));box((w,.8,h),mat(c_,.95,key='ar'+c_),(x,UY+3.0,U0+h/2));box((w+.1,.9,.09),mat('#6b7078',.8,key='tin'),(x,UY+3.0,U0+h+.03),(0,q.uniform(-4,4),0));box((.30,.05,.62),mat('#4b3a2c',.9,key='dr'),(x-.32,UY+2.58,U0+.31));box((.26,.05,.28),flat('#ffd98a',1.) if q.random()<.5 else mat('#3a4250',.6,key='wn'),(x+.28,UY+2.58,U0+.80))
        tube([(-8,UY+2.2,U0+2.1),(-2,UY+2.2,U0+1.75),(4,UY+2.2,U0+2.05),(12,UY+2.2,U0+1.7)],.012,s.dk);[box((.30,.02,.36),mat(('#8fd0f5','#f4f4f4')[i%2],.9,key='fl%d'%(i%2)),(-6.5+i*.95,UY+2.2,U0+1.70+.05*math.sin(i*1.3))) for i in range(19)];box((XB+12,.02,3.4),flat('#0a1428',.6,.42),((XB-12)/2,UY+1.9,U0+1.7))
        [box((.22,.5,2.9),mat('#0b3f86',.5,glow=.2,key='arch'),(XB+.1,UY+y_,U0+1.45)) for y_ in(-1.1,1.1)];box((.26,2.8,.55),mat('#a30d43',.5,glow=.3,key='arch2'),(XB+.1,UY,U0+3.05));s.sig=words3d('LA MASIA',.40,flat('#ffd84a',1.2),(XB+.1,UY-1.45,U0+3.05),depth=0)
        for tx_,x_,z_,c_ in(('ROSARIO',4.,U0-.35,'#a9dcf7'),('BARCELONA',19.,U0-.35,'#ffd84a'),('BARCELONA',39.5,U1-.35,'#ffd84a')): words3d(tx_,.40,flat(c_,1.),(x_,UY-.97,z_),depth=0)
        cyl(.03,2.6,s.dk,(-.4,1.1,1.3));sph(.13,flat('#ffd98a',1.4),(-.4,1.1,2.65),seg=10);light('POINT',(-.4,.6,2.5),(0,0,0),60,'#ffcf8a',.3)
        0
        # floodlights and the night behind everything
        for i in range(6): x=-10+i*10.;cyl(.12,12,mat('#6c7690',.6,key='pyl'),(x,13,10));box((2.4,.2,1.5),s.dk,(x,12.9,16.2));[sph(.17,flat('#fff7df',2.2),(x-.85+.42*(k%5),12.75,15.8+.42*(k//5)),seg=6) for k in range(15)]
        s.rain=[(box((.012,.012,.42),flat('#a9c4ea',.9,.5),(0,0,-50)),q.uniform(-4.5,4.5),q.uniform(-1.6,2.6),q.random(),q.uniform(.8,1.2)) for _ in range(150)]
        light('SUN',(-6,-9,10),(0,0,0),3.9,'#fff1dc',angle=.12);light('SUN',(9,-6,5),(0,0,0),1.5,'#a8c0ff',shadow=False);light('SUN',(0,10,8),(0,0,0),1.7,'#c3d2ff',shadow=False);s.fl=light('AREA',(0,-7,9),(0,0,3),800,'#fff3e0',4.,shadow=False)
        # ---- the people
        h7=lambda w: realkit.head(Man('toon-p4',**w),'por7r')
        s.m=Man('toon-p6',**MB);s.r=h7(RS);s.r.sets={};s.m.sets={};s.km=Man('toon-k1',**KM);s.km.sets={};s.kr=Man('toon-k2',**KR);s.di=Man('toon-p4',**DI);s.xa=Man('toon-p4',scale=.95,**XA);realkit.head(s.xa,'por7r');s.ini=Man('toon-p3',scale=.95,**IN);s.fi=[Man('toon-mgr',**FI) for _ in range(6)];s.df=[Man('toon-p6',**DF),Man('toon-p2',**{**DF,'number':4,'hair':'#17110f'})]
        for a,gx in GIVE[:4]: box((.62,.42,.86),mat('#1b3f8f',.5,key='lec'),(gx+.62,UY-.42,U1+.43));words3d('FIFA',.24,flat('#ffffff',1.1),(gx+.62,UY-.64,U1+.50),depth=0)
        s.nm=[words3d(n_,.36,flat('#ffffff',1.),(0,0,-50),depth=0) for n_ in('RONALDINHO','XAVI','INIESTA')]
        for i in range(10): box((.5,1.7,9),s.dk,(11.25+i*.5,LY+.05,1.1+(i+.2)*.5*(L2-1.1)/5-4.95))
        for tx_,x_,z_,c_ in(('MADEIRA',1.2,-.95,'#c9b48a'),('LISBON',18.2,L2-1.05,'#2fae72'),('MANCHESTER',26.6,L2-1.05,'#e2354c'),('MADRID',42.5,L2-1.05,'#f1f3fb'),('TURIN',54.2,L2-1.05,'#c9ccd6')): words3d(tx_,1.15,flat(c_,.85),(x_,LY-.98,z_),depth=0)
        s.b=Ball('ball_classic');s.b2=Ball('ball_1937',r=.10)
        s.lm=words3d('MESSI',.42,flat('#ffe08a',1.2),(0,0,0),depth=0);s.lr=words3d('RONALDO',.42,flat('#ffffff',1.1),(0,0,0),depth=0)
        s.cm=[words3d('x%d'%i,.36,flat('#ffc93c',1.3),(0,0,-50),depth=0) for i in range(1,9)];s.cr=[words3d('x%d'%i,.36,flat('#ffc93c',1.3),(0,0,-50),depth=0) for i in range(1,6)];s.gm=gold(.13);s.gr_=gold(.13);s.am=[words3d('AGE %d'%i,.38,flat('#ffffff',1.),(0,0,-50),depth=0) for i in range(6,40)];s.ar=[words3d('AGE %d'%i,.38,flat('#ffffff',1.),(0,0,-50),depth=0) for i in range(8,42)]
        # ---- things in the way
        s.belt=[[box((.36,1.5,.34),mat('#59637f',.5,.3,key='esc'),(0,0,-50)) for _ in range(16)]];s.rl=[sph(.05,flat('#ff3a3a',1.7),(11.1+i*.42,LY-.86,1.1+(.1+i*.42)*(L2-1.1)/5-.32),seg=6) for i in range(12)]
        ir=mat('#3c4560',.45,.5,key='iron');s.gate=under([box((.5,1.7,1.9),ir,(0,0,1.0),bev=.05),box((.55,1.75,.15),flat('#ffd02e',1.),(0,0,.10))]);[box((.10,.10,2.8),s.dk,(18.15+k,LY+.9,L2+1.4)) for k in(-.3,.3)];s.glow=[sph(.05,flat(GO,1.7),(0,0,-50),seg=6) for _ in range(46)]
        s.br=[box((.60,1.2,.12),flat(GO,1.5),(0,0,-50),bev=.03) for _ in range(9)];s.brick=box((.55,1.8,2.6),mat('#a5503a',.9,key='brk'),(31.7,LY,L2+1.3))
        s.wall=[box((.30,1.8,2.7),mat('#dfe4f0',.8,key='wl'),(x+.5,LY,L2+1.35)) for _,x in SMASH];s.chunk=[(box([random.Random(i).uniform(.16,.44)]*3,mat('#dfe4f0',.8,key='wl') if i>=34 else mat('#8d3b2c',.9,key='bk2'),(0,0,-50),bev=.02),random.Random(i+99)) for i in range(68)]
        s.bub=[gold(.17) for _ in range(9)];s.pil=[cyl(.16,1.6,mat('#e9edf7',.5,key='pli'),(35.3,LY+.75,L2+.8),r2=.14)]
        # the final he lost: a cup that goes down into the ground
        import e011_headbutt as Z
        s.cup=Z.cup((44.95,UY+.1,0),1.15,.8);s.dark=[words3d(w_,.52,flat('#ff5a4a',1.2),(0,0,-50),depth=0) for w_ in('LOST 2014','LOST 2015','LOST 2016')]
        # the wall
        box((14,4.4,30),mat('#222b44',.85,key='wal'),(WX+7,.95,TOP-15));box((14,4.4,.12),s.gr,(WX+7,.95,TOP));box((.05,4.4,.05),s.ln,(WX,.95,TOP+.05));[box((.12,.62,.10),mat('#66728f',.6,key='hold'),(WX-.05,y,z)) for y in(LY,UY) for z in np.arange(L2+.8 if y==LY else U1+.7,TOP-.2,.60)]
        for i,(a_,b_,c_) in enumerate((('5','CHAMPIONS LEAGUES','#ff6b78'),('4','CHAMPIONS LEAGUES','#8fd0f5'),('1','EURO','#ff6b78'),('1','WORLD CUP','#8fd0f5'),('5',"BALLON D'ORS",'#ff6b78'),('8',"BALLON D'ORS",'#8fd0f5'))): z_=4.3+i*1.32;words3d(a_,.80,flat(c_,.95),(WX+.46,LY-1.29,z_),depth=0);words3d(b_,.30,flat('#eef2ff',.9),(WX+.80,LY-1.29,z_),depth=0,align='LEFT')
        box((1.2,1.2,.12),mat('#39435e',.8,key='sh2'),(WX-1.25,UY+.35,10.05));s.goat=goat((WX+2.03,.95,TOP+1.10),.80);cyl(.42,1.1,mat('#e9edf7',.5,key='pli'),(WX+2.03,.95,TOP+.55),r2=.36);words3d('GOAT',.24,flat('#1b2440',.6),(WX+2.03,.95-.41,TOP+.62),depth=0)
        cyl(1.6,14,flat('#fff0c4',.55,.12),(WX+2.03,.95,TOP+7),r2=.5);light('SPOT',(WX+2.03,-1,TOP+9),(WX+2.03,.95,TOP),2600,'#ffe9b0',.6,spot=38)
        s.dust=[(sph(.05,mat('#c3cbe0',1,glow=.05,alpha=.42,key='du'),(0,0,-50),seg=6),random.Random(i)) for i in range(50)];s.spk=[(sph(.035,flat('#ffe9a8',1.8),(0,0,-50),seg=5),random.Random(i+7)) for i in range(60)]
def wear(m,w):
    k=json.dumps(w,sort_keys=True);m.wear=w;m.faces=m.sets.setdefault(k,{})
def climb(m,x,y,z,t,sp=1.):
    m.at(x,y,90,z).pose('jog',t*.62*sp,inplace=True,look=(0,-24),lean=-4);k=math.sin(t*4.6*sp)
    for sd,g in(('L',1),('R',-1)): m.reach(sd,(WX-.06,y+g*.20,z+1.86+.26*g*k),(-.8,g*.7,-.5))
def over(m,x,y,q,top,ex,h=1.):
    """over the edge on his hands"""
    m.pose('jog',.2,inplace=True,look=(0,-20),lean=mix(0,46,ease(q)))
    for sd,g in(('L',1),('R',-1)): m.reach(sd,(ex+.14,y+g*.22*h,top+.02),(-.5,g*.8,mix(-.6,.7,q)))
def down(m,x,y,z,q,face=90):
    """knocked onto the seat of his shorts"""
    m.at(x,y,face,z).pose('seated_idle',.2,inplace=True,look=(0,16));m.root.rotation_euler=(math.radians(-42*q),0,math.radians(face));c=m.joint('Hips');m.root.location.z+=z+mix(.75,.15,q)*m.scale-c.z
def race(w,t):
    RT=t;intro=t<OPEN;t=RL-.06 if intro else t-OPEN
    x,z=key(RX,t),rz(t);X,Z=key(MX,t),mz(t);sp=lambda K:(key(K,t+.05)-key(K,t-.05))/.1;v,u=sp(RX),sp(MX);kid=t<7.0
    r=w.kr if kid else w.r;mk=t<15.6;m=w.km if mk else w.m;w.kr.see(kid);w.r.see(not kid);w.km.see(mk);w.m.see(not mk)
    if not kid: wear(r,RS if t<15.6 else RU if t<26.1 else RM if t<35.9 or t>47.6 else RJ if t<38.3 else RP);gr=mix(.84,1.,ease(rng(t,7.,15.)));r.root.scale=(gr,)*3;r.scale=gr
    wear(m,KA if t<10.3 else KM) if mk else wear(m,MB if t<39.7 or t>47.6 else MA)
    away=Vector((0,0,-60))
    # ================================================================ HARD WORK
    r.feel('angry')
    if t<1.7: r.at(x,LY,90,z).pose('dribble_run',t,inplace=True);r.feel('happy')
    elif t<2.35: r.at(x,LY,90,z).pose('jog',.2,inplace=True,look=(0,-20));[r.reach(sd,(3.95,LY+g*.15,1.02),(-.5,g*.8,-.6)) for sd,g in(('L',1),('R',-1))];r.feel('shock')
    elif t<3.7: down(r,x,LY,z,out(rng(t,2.35,2.6))*(1-ease(rng(t,3.3,3.7))));r.feel('sad' if t>2.9 else 'shock')
    elif t<4.4: r.at(x,LY,90,z).pose('run',t,inplace=True,look=(0,-14)) if t<3.95 else r.at(x,LY,90,z).pose('jog',.2+t*.6,inplace=True,look=(0,-20));t>=3.95 and [r.reach(sd,(4.10,LY+g*.17,1.12),(-.5,g*.8,-.6)) for sd,g in(('L',1),('R',-1))]
    elif t<5.2: r.at(x,LY,90,z);over(r,x,LY,rng(t,4.4,5.2),1.1,4.,.7)
    elif t<7.0: r.at(x,LY,90,z).pose('run',t,inplace=True);r.feel('flat')
    elif 7.7<=t<12.6:
        bk=9.6<t<10.5;r.at(x,LY,90,z).pose('sprint' if not bk else 'jog_easy',t*(1.35 if not bk else .9),inplace=True,lean=9 if not bk else 26,look=(0,0 if not bk else 20));r.feel('sad' if bk else 'shout' if t>11 else 'angry')
    elif 13.1<=t<14.9:
        q=ease(rng(t,13.3,14.7));sh=.02*math.sin(t*45)*(t>13.35);r.at(x+.12,LY,90,z).pose('ready_shuffle',.1,inplace=True,lean=mix(58,-4,q)+60*sh,look=(0,mix(-20,-12,q)),plant=True);r.feel('shout')
        for sd,g in(('L',1),('R',-1)): r.reach(sd,(17.93,LY+g*.30,L2+mix(.10,1.40,q)+sh),(-.3,g*.8,-.6))
    elif 14.9<=t<15.5: r.at(x,LY,90,z).pose('run',t,inplace=True,lean=42*math.sin(3.1416*min(1,(t-14.9)/.55)),look=(0,-15))
    elif 17.25<=t<18.5: q=out(rng(t,17.25,17.5));down(r,x,LY,z+.35*math.sin(3.1416*rng(t,17.25,17.6)),q*(1-ease(rng(t,18.15,18.5))));r.feel('shock' if t<17.8 else 'angry')
    elif 19.4<=t<20.2: r.at(x,LY,90,z).pose('run',.18+.1*(t-19.4),inplace=True,lean=-6,look=(0,-8));[r.reach(sd,r.near('Spine02',(g*.36,-.36,.40)),(0,g,-.3)) for sd,g in(('L',1),('R',-1))];r.feel('shout')
    elif 20.7<=t<23.9: h=min(KICK,key=lambda q:abs(q-t));r.at(x,LY,96,z).pose('shot_r',max(0,.62+(t-h)*1.25),loop=False,inplace=True,plant=True);r.feel('shout' if abs(t-h)<.3 else 'angry')
    elif 25.3<=t<25.9: r.at(x,LY,90,z).pose('run',.2,inplace=True,look=(0,-26));r.reach('L',(35.3,LY+.62,L2+1.75),(0,0,-1));r.feel('shout')
    elif 25.9<=t<34.5: r.at(x,LY,90,z).pose('sprint',t*1.3,inplace=True,lean=13);r.feel('shout' if any(abs(t-a)<.25 for a,_ in SMASH) else 'angry')
    elif 34.5<=t<36.3: r.at(x-.2,LY,-90,z).pose('bicycle_kick',max(0,1.0+(t-35.05)*1.0),loop=False,inplace=True);r.feel('shout')
    elif 38.6<=t<46.0: hold=SLIP<t<43.3;climb(r,x,LY,z,SLIP if hold else t,1.05);r.feel('shock' if hold else 'shout' if t>44.6 else 'angry')
    elif 46.0<=t<46.8: r.at(x,LY,90,z);over(r,x,LY,rng(t,46.,46.8),TOP,WX)
    elif t>=46.8: q=ease(rng(t,46.8,47.3));r.at(x,mix(LY,.90,ease(rng(t,46.9,47.6))),90,z).pose('walk' if t<47.7 else 'idle',t*.9,inplace=True,lean=mix(40,5,q));k=ease(rng(t,47.9,50.6));r.reach('R',r.joint('RightHand').lerp(Vector((WX+1.50,.78,TOP+1.82)),k),(0,-.5,-.8));r.feel('stare' if t>47.8 else 'angry')
    else: r.at(x,LY,90,z).pose('sprint' if v>3.4 else 'run',t*1.15,inplace=True,lean=6)
    # ================================================================ TALENT
    gro=mix(.78,1.02,ease(rng(t,9.9,11.2)))
    if mk: w.km.root.scale=(gro,)*3;w.km.scale=gro
    m.feel('flat')
    if mk: ph=1.6<t<3.6 or 9.8<t<10.9;m.at(X,UY,90,Z).pose('juggle' if 1.6<t<3.6 else 'idle' if ph else 'dribble_run' if u>2.2 else 'walk',(t%1.2) if 1.6<t<3.6 else t*1.1,inplace=True,look=(0,-14 if 9.8<t<10.9 else 0),plant=1.6<t<3.6);m.feel('happy' if t<9 or t>10.2 else 'flat')
    elif 16.<=t<21.2:   # on Ronaldinho's back: he sits behind and above him, arm in the air
        m.at(X-.36,UY+.06,90,Z).pose('seated_idle',.3,inplace=True,lean=12);m.root.location.z=Z-.08;m.reach('L',(X+.10,UY+.16,Z+.86),(-.4,1,-.3));m.feel('laugh' if t>16.7 else 'grin');m.reach('R',(X-.25,UY-.38,Z+1.72) if t>17.4 else (X+.10,UY-.16,Z+.86),(0,-1,0))
    elif 23.7<=t<25.7: m.at(X,UY,90,Z).pose('idle',t,inplace=True,look=(0,-10));m.feel('smug')
    elif any(a-.35<t<a+.4 for a,_ in GIVE): m.at(X,UY,90,Z).pose('walk_relaxed',t*1.1,inplace=True);m.reach('R',Vector((X+.42,UY-.12,Z+1.22)),(0,-.4,-.9));m.feel('grin')
    elif 30.3<=t<33.95:   # three finals, three times nothing
        n=max(0,sum(t>=a for a in LOSE)-1);q=t-LOSE[n];m.at(X,UY,90,Z).pose('idle' if n<2 else 'slump_walk',t if n<2 else .3,inplace=True,look=(0,mix(0,30,ease(rng(q,.45,.7)))),lean=mix(6,16,n/2));k=math.sin(3.1416*min(1,max(0,q)/.72));m.reach('R',m.joint('RightHand').lerp(Vector((X+.78,UY,Z+1.25)),k),(0,-.4,-.9));m.feel('sad' if q>.45 or n==2 else 'oh')
    elif 33.95<=t<FALL: m.at(X,UY,90,Z).pose('slump_walk',t*1.2,inplace=True,look=(0,18));m.feel('sad')
    elif FALL<=t<39.4:
        m.at(X-.05,UY,90,Z).pose('jog',.2+(t*.9 if t>38. else .05*math.sin(t*3)),inplace=True,look=(0,-20))
        if t<36.85: m.feel('shock');[m.reach(sd,m.near('Spine02',(g*.40,-.20,.62)),(0,g,0)) for sd,g in(('L',1),('R',-1))]
        elif t<38.5: [m.reach(sd,(XC[1]+.06,UY+g*.22,U1+.03),(-.6,g*.7,-.6)) for sd,g in(('L',1),('R',-1))];m.feel('sad' if t<37.9 else 'angry')
        else: over(m,X,UY,rng(t,38.5,39.4),U1,XC[1]);m.feel('angry')
    elif 41.7<=t<46.0: hold=43.05<t<43.7;climb(m,X,UY,Z,43.05 if hold else t,1.);m.feel('shock' if hold else 'angry')
    elif 46.0<=t<46.8: m.at(X,UY,90,Z);over(m,X,UY,rng(t,46.,46.8),TOP,WX);m.feel('angry')
    elif t>=46.: q=ease(rng(t,46.8,47.2));b=ease(rng(t,48.0,48.45));yy=mix(mix(UY,2.35,ease(rng(t,46.8,47.3))),1.0,ease(rng(t,47.8,48.4)));m.at(X,yy,mix(90,-90,b),Z).pose('walk' if t<48.4 else 'idle',t*1.15,inplace=True,lean=mix(40,5,q));k=ease(rng(t,48.6,50.6));m.reach('R',m.joint('RightHand').lerp(Vector((WX+2.56,.88,TOP+1.82)),k),(0,.5,-.8));m.feel('stare' if t>47.8 else 'angry')
    else: f=u>3 or t>39.4;m.at(X,UY,90,Z).pose('run' if f else 'walk_relaxed',t*1.1,inplace=True,lean=5 if t>39 else 0);m.feel('smug' if 21<t<30.3 else 'angry' if t>39 else 'flat')
    # ---- his friends
    on=14.6<t<24.;w.di.see(on)
    if on:
        if t<16.: w.di.at(21.75,UY,-90 if t<15.5 else mix(-90,90,ease(rng(t,15.5,15.95))),U0).pose('wave' if t<15.5 else 'idle',t-14.6,inplace=True);w.di.feel('laugh')
        elif t<21.2: g=.14*abs(math.sin(t*9));w.di.at(X+.14,UY-.10,90,U0+(.10 if XG[0]<X<XG[1] else 0)+g*.4).pose('walk_confident',t*1.5,inplace=True,lean=20,look=(0,-16));[w.di.reach(sd,w.di.near('Spine',(g_*.27,.10,-.02)),(g_,.6,-.2)) for sd,g_ in(('L',1),('R',-1))];w.di.feel('laugh')
        else: w.di.at(27.75,UY+.72,60,U0).pose('applause',t-21.2,inplace=True);w.di.feel('laugh')
    on=20.8<t<31;w.xa.see(on);w.ini.see(on);CX=31.4
    if on:
        k=ease(rng(t,23.0,23.6));q=ease(rng(t,24.1,25.1))*(1-ease(rng(t,25.7,26.2)))
        for f_,dx_,fc in((w.xa,-.62,90),(w.ini,.62,-90)):
            f_.at(CX+dx_*(1+.5*(1-k)),UY-.05+(.55 if dx_<0 else 0)*(1-k),mix(-90,fc,k),U0).pose('idle',t,lean=mix(4,30,k*(1-q)),inplace=True,look=(0,mix(0,-20,q)),plant=True);hz=(Z if 23.6<t<25.7 else mix(U0+.45,U1-.1,q))-.03
            if k>.02 and t<26.2: [f_.reach(sd,f_.joint(('Left' if sd=='L' else 'Right')+'Hand').lerp(Vector((CX+dx_*.16,UY-.05+(g_ if dx_<0 else -g_)*.13,min(hz,U0+1.95))),k),(0,(g_ if dx_<0 else -g_),-.6)) for sd,g_ in(('L',1),('R',-1))]
            f_.feel('grin' if t<23.8 or t>25.6 else 'angry')
    for i,f_ in enumerate(w.fi):
        a,gx=GIVE[i] if i<5 else (LAST,WX-1.25);on=a-6<t<a+5;f_.see(on)
        if on:
            f_.at(gx+.62 if i<5 else gx,UY+(.12 if i<4 else .95) if i<5 else UY+.4,-90 if i<5 else 20,U1 if i<5 else 10.11).pose('idle',t+i,inplace=True);k=ease(rng(t,a-.7,a-.25))*(1-ease(rng(t,a+.1,a+.5)));T_=(gx-.02,UY-.05,U1+1.24) if i<5 else (WX-.62,UY-.20,Z+1.35);f_.reach('R',f_.joint('RightHand').lerp(Vector(T_),max(k,.0)),(0,-.4,-.9));f_.feel('grin' if t>a-.8 else 'happy')
        b_=w.bub[i];show(b_,on and t<a+.45);on and setattr(b_,'location',f_.joint('RightHand')+Vector((-.03 if i<5 else .05,-.10,.17)) if t<a else Vector((X+.42,UY-.14,Z+1.38)))
    # ---- his ball
    w.b.at(Vector((X+.50+.08*math.sin(t*7),UY-.14,Z+.11)) if 21.4<t<23. or 25.9<t<30.2 else Vector((X+.36,UY-.10,Z+.11+(.55*4*((t%.6)/.6)*(1-(t%.6)/.6) if 1.6<t<3.6 else 0))) if mk and not 9.7<t<11. else away,(0,1,0,X*7));w.b.o.location.z=w.b.o.location.z
    # ---- the boy's old ball, the free kicks, the bicycle kick
    B=Vector((x+.42,LY-.10,z+.10)) if t<1.75 else arc(Vector((3.7,LY-.1,.2)),Vector((2.0,LY-.4,.10)),.5,rng(t,1.75,2.5)) if t<5.2 else Vector((x+.42,LY-.10,z+.10)) if t<7 else away
    for h in KICK:
        if h-.9<t<h+.45: B=Vector((30.95,LY-.05,L2+.11)) if t<h else Vector((mix(30.95,31.40,min(1,(t-h)/.05)),LY-.1,L2+.11+.9*min(1,(t-h)/.05))) if t<h+.05 or h!=KICK[-1] else Vector((31.4+14*(t-h),LY-.1,L2+1.))
    if 34.5<t<36.: hb=35.07;B=arc(Vector((47.6,LY-.3,L2+2.1)),Vector((49.95,LY-.05,L2+1.85)),.8,rng(t,34.5,hb)) if t<hb else Vector((49.95+18*(t-hb),LY-.05,L2+1.85-1.*(t-hb)))
    w.b2.at(B,(0,1,0,B.x*8))
    # ---- the things in the way
    if 0<1:
        p=(t*(-2.2)/.40)%1
        for i,o in enumerate(w.belt[0]): s_=(i-1+p)*.40;o.location=(11.+s_,LY,1.1+s_*(L2-1.1)/5-.17) if -.1<s_<5.05 else away
        up=1.40*ease(rng(t,13.3,14.7)) if t<15.45 else 1.5*max(0,1-((t-15.45)/.2)**2);w.gate.location=(18.15,LY,L2+max(0,up)+(.02*math.sin(t*45) if 13.35<t<14.8 else 0))
    for i,o in enumerate(w.br): k=out(rng(t,15.4+i*.10,15.6+i*.10));o.location=(XG[0]+.30+i*.59,UY,U0+.05) if k>0 and t<21.6+i*.03 else away;o.scale=(max(.01,k),)*3
    for d_,(f_,a,dx) in enumerate(zip(w.df,(17.22,19.75),(24.9,28.45))):
        on=a-2.5<t<a+3;f_.see(on)
        if on: q=t-a;f_.at(dx+max(-2.4,min(2.4,-q*3.6 if q<0 else -q*1.6)),LY-.25,-90,L2).pose('sliding_tackle' if q>-.8 else 'run',max(0,.75+q) if q>-.8 else t,loop=None if q<=-.8 else False,inplace=True);f_.feel('angry')
    show(w.brick,t<KICK[2]+.05);w.brick.location.x=31.7+.05*max([math.exp(-(t-h)*9)*math.sin(t*70) for h in KICK if t>=h] or [0]);[show(o,t<a+(.02 if i<4 else .02)) for i,(o,(a,_)) in enumerate(zip(w.wall,SMASH))]
    ev=[(KICK[2]+.05,31.7,0)]+[(a+(.02 if i<4 else .02),b+.5,1) for i,(a,b) in enumerate(SMASH)];e=max([q for q in ev if q[0]<=t] or [(-9,0,0)],key=lambda q:q[0]);q=t-e[0]
    for i,(o,g) in enumerate(w.chunk):
        g.seed(i);p=(e[1]+g.uniform(-.2,.2)+g.uniform(1.5,8)*q,LY+g.uniform(-.8,.8)+g.uniform(-3.5,1.)*q,L2+1.3+g.uniform(-1.2,1.2)+g.uniform(-.5,4.5)*q-4.9*q*q);on=0<=q<1.3 and (i<34)==(e[2]==0) and p[2]>L2-(2 if q>.6 else 0);o.location=p if on else away;o.rotation_euler=(q*g.uniform(-7,7),q*g.uniform(-7,7),0)
    for i,o in enumerate(w.bub[6:9]): pass
    # his gold balls: one he jumps for, four he takes out of walls
    for i,(a,bx,bz) in enumerate([(25.45,35.3,5.07)]+[(a,b+.5,5.0) for a,b in SMASH[:0]]): w.gr_x=None
    G=w.bub[6];G.location=(35.3,LY+.62,L2+1.77) if t<25.5 else (r.joint('LeftHand')+Vector((0,0,.17)) if t<26.2 else away)
    a_=[a for a,_ in SMASH if a<=t<a+.55];w.bub[7].location=(x+.3,LY-.3,z+1.9+1.0*out((t-a_[-1])/.5)) if a_ else away
    n=sum(t>=a for a in LOSE)-1;lq=t-LOSE[max(n,0)];cz=U1-1.9*(ease(rng(lq,.38,.70))*(1-(ease(rng(lq,LOSE[n+1]-LOSE[n]-.28,LOSE[n+1]-LOSE[n])) if n<2 else 0)) if n>=0 else 0);w.cup.location=(44.95,UY+.1,cz);[setattr(o,'location',(45.5,UY-.7,U1+2.15) if i==n and .40<lq<1.25 else away) for i,o in enumerate(w.dark)]
    for i,(o,cx,cy) in enumerate(w.crumb): q=max(0,t-FALL+.12-.03*(i%3));o.location=(cx+.4*0,cy,U1-.23-4.9*q*q) if q<1.4 else away;o.rotation_euler=(q*(i-2),q*2,0)
    # gold light behind him once he is at full speed
    for i,o in enumerate(w.glow): b=t-i*.022;on=26.1<b and b<34.5 and t<35.;o.location=(key(RX,b)-.15,LY+.12*math.sin(i*2.4+t*9),rz(b)+.55+.85*((i*7)%10)/10) if on else away;o.scale=(.075*(1-i/50),)*3
    for o,dx,dy,p,s_ in w.rain: on=(t<8.5 or 15.<t<25.6 or 41.5<t<45.) and not intro;k=(t*s_*2.2+p)%1;o.location=(x+dx+.5,LY+dy-.6,z-.4+3.9*(1-k)) if on else away
    # ---- dust and sparks
    E_=[(1.9,(3.9,LY,.9),0),(2.4,(2.9,LY,.05),0),(5.1,(4.1,LY,1.1),0),(15.65,(18.15,LY,L2),0),(17.25,(24.7,LY,L2+.4),1),(20.2,(29.4,LY,L2),0),(SLIP,(WX-.1,LY,7.2),0),(35.07,(50.,LY,L2+1.85),1),(FALL,(XC[0]+.3,UY,U1-.4),0),(39.3,(XC[1],UY,U1),0),(46.72,(WX,UY,TOP),0),(46.7,(WX,LY,TOP),0),(10.3,(X,UY,U0+1.),2),(25.1,(31.4,UY,U1),2)]+[(h,(31.4,LY-.3,L2+1.),1) for h in KICK]+[(a,(b+.4,LY-.3,L2+1.3),1) for a,b in SMASH]+[(a,(gx-.1,UY-.2,U1+1.4),2) for a,gx in GIVE]+[(LAST,(WX-.6,UY-.2,Z+1.3),2)]+[(a,(x,LY,z+1.),3) for a in(7.0,26.1,35.9,38.3)]+[(a,(X,UY,Z+1.),3) for a in(39.7,)]+[(a,(WX+2.,.4,TOP+1.),4) for a in(47.6,)]+[(15.6,(x,LY,z+1.),4)]
    e=max([q for q in E_ if q[0]<=t],key=lambda q:q[0],default=(-9,(0,0,0),0));q=t-e[0]
    for i,(o,g) in enumerate(w.dust): g.seed(i);on=q<.8 and e[2]<2;o.location=(e[1][0]+g.uniform(-1.4,1.2)*(.15+out(q/.8)*.7),e[1][1]+g.uniform(-1.2,.4)*(.2+q),e[1][2]+.02+g.uniform(0,1.2)*out(q/.6)*.7) if on else away;o.scale=(max(.001,(.028+.09*q)*(1-q/.8)),)*3
    for i,(o,g) in enumerate(w.spk):
        g.seed(i);e=e if e[2]!=4 else (e[0],(X,UY if t<20 else .9,Z+1.) if i%2 else (x,LY if t<20 else .9,z+1.),4);a=g.uniform(0,6.283);on=q<.5 and e[2]>0;s_=g.uniform(1.5,6);o.location=(e[1][0]+math.cos(a)*s_*out(q/.5)*.42,e[1][1]-.4+g.uniform(-.8,.2)*q,e[1][2]+math.sin(a)*s_*out(q/.5)*.42) if on else away;o.scale=(max(.001,.06*(1-q/.5)),)*3
    bounce(w.rows,t,.05,2.);w.goat.rotation_euler=(0,0,math.radians(8*math.sin(t*.8)))
    # ---- names and how many gold balls each has
    cm,cr=count(t)
    for o,b,G_,n,C in((w.lm,m,w.gm,cm,w.cm),(w.lr,r,w.gr_,cr,w.cr)):
        h=b.joint('Head');hz=max(h.z+.36,(Z if b is m else z)+1.0*b.scale);o.location=(h.x-(1.0*ease(rng(t,40.2,41.2))*(1-ease(rng(t,46.6,47.0))) if b is r else .55*ease(rng(t,41.6,42.2))*(1-ease(rng(t,45.8,46.2)))),h.y-.45,hz);h=o.location.copy();o.rotation_euler=(math.radians(90),0,0);en_=t>47.;G_.location=(h.x-.16,h.y-.45,hz+.38) if n and not en_ else away
        ag=year(t)-(1987 if b is m else 1985);[(setattr(c,'location',(h.x,h.y,hz-.09) if ag==i+(6 if b is m else 8) and not en_ else away),setattr(c,'rotation_euler',(math.radians(90),0,0))) for i,c in enumerate(w.am if b is m else w.ar)];o.location.z+=0 if en_ else .33;hz+=.33;G_.location.z+=.33 if n and not en_ else 0
        for i,c in enumerate(C): c.location=(h.x+.20,h.y-.45,hz+.38) if i==n-1 and not en_ else away;c.rotation_euler=(math.radians(90),0,0)
    for o,f_,on in zip(w.nm,(w.di,w.xa,w.ini),(14.8<t<22.6,21.4<t<27.,21.4<t<27.)): h=f_.joint('Head');b_=16.<t<21.2 and f_ is w.di;o.location=(h.x+(1.0 if b_ else -.45 if f_ is w.xa else .45 if f_ is w.ini else 0),h.y-.5,h.z+(-.05 if b_ else .32)) if on else away;o.rotation_euler=(math.radians(90),0,0)
    # ---- the camera: it never cuts
    av=lambda K:sum(K(t+q) for q in(-.6,-.4,-.2,0,.2,.4,.6))/7;ax=av(lambda q:key(RX,q)*.5+key(MX,q)*.5);n=ease(rng(t,38.,45.5));en=ease(rng(t,46.4,50.2));zl=av(lambda q:min(rz(q),TOP-2.5));zu=av(lambda q:min(mz(q),TOP));az=(zl+zu)/2
    hits=(*KICK,*[a for a,_ in SMASH],15.65,17.25,SLIP,FALL);sh=max([math.exp(-(t-h)*7) for h in hits if t>=h] or [0]);gap=abs(key(MX,t)-key(RX,t));cx=mix(ax+.22,WX+2.03,max(en,n*.12));cz=mix(az+1.0,TOP+1.15,en);far=1-ease(rng(t,37.5,41.5));di=mix((10.9+1.7*max(0,gap-1.7))*(1+.20*far),6.9,en);cz+=(.36+.36*far)*(1-en)-(.45*RT/OPEN if intro else 0);w.fl.location=(cx-1,-7,cz+5)
    cam((cx-mix(1.5,.5,en),-di,cz+mix(.8,.35,en)),(cx,.95,cz),29,roll=mix(-1.,0,en),shake=.02+.13*sh,t=RT*(5 if sh>.05 else 1),f=16,focus=(cx,0,cz))
def s_race(d,t0=0.):
    w=World();return lambda t:race(w,OPEN+rt(t0+t))
def shots(T,word):
    N=14;R=[]
    for i in range(N): f=lambda d,i=i:s_race(d,i*LEN/N);R.append((f'r{i:02d}',f,i*LEN/N,(i+1)*LEN/N))
    return R

def cover():
    """the two of them and the golden goat, close"""
    kib.FOG[0]=None;sky('#0c1230','#2b3b78',.9);m=Man('toon-p6',**MB);r=realkit.head(Man('toon-p4',**RM),'por7r');box((14,9,.1),mat('#2f9444',.8,key='cg'),(0,0,-.05))
    R=terrace(-9,9,4.6,8,crowd=('crowd_blue_0','crowd_mixed_0','crowd_red_0','crowd_mixed_1'),z0=.8,c='#59627a',each=9.,step=(.62,.40));box((20,.02,8),flat('#0a1028',.6,.72),(0,4.2,3.6))
    g=goat((0,.10,1.12),.62);g.rotation_euler=(0,0,math.radians(26));cyl(.23,1.12,mat('#e9edf7',.5,key='pli'),(0,.10,.56),r2=.21)
    light('AREA',(-2.4,-3.2,3.4),(0,0,1.4),240,'#fff1dc',1.8);light('AREA',(2.6,-2.6,3.),(0,0,1.4),170,'#cfe0ff',1.8,shadow=False);light('SPOT',(0,-.4,6),(0,0,1.2),900,'#ffe2a0',.5,spot=46);light('AREA',(0,3,3),(0,0,1.5),200,'#9fb6ff',1.5,shadow=False)
    r.at(-.50,-.10,46).pose('idle',.3,inplace=True,look=(8,0));m.at(.50,-.10,-46).pose('idle',.3,inplace=True,look=(-8,0));r.feel('stare');m.feel('stare');cam((0,-3.7,1.50),(0,0,1.72),36,f=8,focus=(0,-.1,1.5))
