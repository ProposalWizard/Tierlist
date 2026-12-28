# 054 · Talent v Hard Work, version 2 (Harry, 27 Dec 2026): two real careers in two lanes, football grounds behind them, both reach the golden goat together.
# Messi (top): Barcelona as a small boy, Ronaldinho's back, Xavi and Iniesta's hands, a man from FIFA with gold balls, then lost finals and leaving. Ronaldo (below): Madeira, Lisbon, Manchester, Madrid.
# Cartoon only, our own drawings of badges and trophies. One take: the shots() pieces are only there so it can be drawn in parts.
from sets import *
import realkit,e053_race as O
L2=2.2;U0=5.6;U1=6.8;LEN=51.;WX=57.;TOP=13.2;UY=1.9;LY=0.;GO='#ffc93c';HD=.45
MB,MA,RM,RP=O.MB,O.MK,O.RM,O.RK
RS=dict(O.RK,shirt='#f3f5f2',second='#0c7a46',pattern='hoops:.085',trim='#0c7a46',shorts='#15171a',socks='#0c7a46',number=28,ink='#15171a',real=None)
RU=dict(O.RK,shirt='#c8102e',trim='#f4f4f4',shorts='#f4f4f4',socks='#17181c',boots='#e9e9ea',ink='#ffffff',real=None)
KM=dict(skin='#e6b48e',hair='#4b2e20',shirt='#a30d43',second='#0b4a94',pattern='stripes:.05',trim='#0b4a94',shorts='#0b4a94',socks='#0b4a94',boots='#f2d13a',number=30,ink='#f6cf2b',chest=None)
KR=dict(skin='#cb9067',hair='#150f0d',shirt='#8d8a7c',trim='#6f6b5e',shorts='#4d4a44',socks='#cb9067',boots='#7a5a40',chest=None)
DI=dict(MB,skin='#8a5a3c',hair='#120d0b',name='RONALDINHO',real=None);XA=dict(MB,skin='#dfae88',hair='#17110e',number=6,name='XAVI',real=None);IN=dict(MB,skin='#efc9ae',hair='#4a382c',bald='top',number=8,name='INIESTA',real=None)
FI=dict(suit='#1c2333')
DF=dict(skin='#e2b08a',hair='#5a3a22',shirt='#2b3f8f',trim='#ffffff',shorts='#ffffff',socks='#2b3f8f',boots='#17181b',chest=None,number=5,ink='#ffffff')
key=O.key
def LH(x): return 0. if x<4 else 1.1 if x<11 else 1.1+(L2-1.1)*(x-11)/5 if x<16 else L2
def UH(x): return U0 if x<25.3 else U1
# --------------------------------------------------------------------------- second by second
RX=[(0,-2.4),(1.7,3.2),(2.05,3.55),(2.5,3.1),(2.9,2.75),(3.7,2.9),(4.4,3.60),(5.2,4.35),(7.,9.2),(7.7,11.),(9.6,13.6),(10.5,12.4),(12.6,16.),(13.1,17.55),(14.9,17.7),(15.5,19.4),(17.0,24.0),(17.25,24.5),(17.55,25.2),(18.5,25.2),(19.4,27.4),(20.2,29.4),(20.7,30.0),(23.9,30.2),(24.7,33.4),(25.3,34.75),(25.9,35.7),(26.6,37.7),(27.93,40.8),(29.33,44.0),(30.73,47.2),(31.6,49.2),(33.0,49.8),(34.2,50.6),(35.6,54.6),(36.2,WX-.40),(46.0,WX-.38),(46.8,WX+.45),(47.6,WX+.9),(51,WX+1.05)]
MX=[(0,-1.9),(1.9,1.6),(3.6,1.9),(6.2,7.4),(7.6,10.2),(8.6,11.3),(9.2,11.7),(13.2,18.2),(13.9,18.7),(14.6,19.2),(16.6,23.6),(17.1,24.0),(18.9,24.3),(19.5,25.8),(20.4,27.6),(21.6,29.9),(22.8,32.2),(24.,34.5),(25.4,38.7),(26.55,42.2),(26.95,43.4),(28.6,43.8),(30.4,44.0),(32.2,49.0),(32.6,49.85),(35.3,49.95),(36.,50.75),(36.8,51.8),(39.4,56.0),(39.9,WX-.40),(45.2,WX-.38),(46.0,WX+.45),(46.7,WX+1.7),(47.5,WX+3.1),(48.,WX+3.15),(51,WX+2.98)]
KICK=(21.5,22.5,23.45);SMASH=((27.93,40.8),(29.33,44.0),(30.73,47.2),(33.02,51.6));SLIP=41.6;FALL=32.5
GIVE=((20.45,28.2),(21.65,30.5),(22.85,32.8),(24.05,35.1),(26.55,42.9));LAST=43.4
def count(t):
    m=sum(t>=a for a,_ in GIVE)+(t>=37.6)+(t>=38.6)+(t>=LAST);r=(t>=25.45)+sum(t>=a for a,_ in SMASH);return m,r
def rz(t):
    x=key(RX,t)
    if t<5.2: return key([(1.7,0),(1.88,.42),(2.1,.10),(2.35,0),(3.7,0),(3.95,.35),(4.4,.05),(5.2,1.1)],t)
    if 19.4<=t<20.2: q=(t-19.4)/.8;return L2+1.15*4*q*(1-q)
    if 25.3<=t<25.9: q=(t-25.3)/.6;return L2+1.05*4*q*(1-q)
    if t>=36.2: return key([(36.2,L2),(36.6,3.0),(38.2,4.2),(39.8,5.5),(41.5,6.9),(41.75,5.95),(42.4,5.95),(43.6,7.8),(44.8,9.6),(46.0,11.45),(46.8,TOP),(51,TOP)],t)
    return LH(x)
def mz(t):
    x=key(MX,t)
    if 8.6<=t<13.9: return key([(8.6,U0),(9.1,U0+.70),(13.4,U0+.70),(13.9,U0)],t)
    if 17.0<=t<19.5: return key([(17.,U0),(17.35,U0+.75),(17.6,U0+.70),(18.7,U1+.10),(19.5,U1)],t)
    if FALL<=t<36.: return key([(FALL,U1),(32.85,U1-1.75),(34.3,U1-1.75),(34.9,U1-1.35),(36.,U1)],t)
    if t>=39.9: return key([(39.9,U1),(40.3,7.4),(41.5,8.5),(41.8,8.05),(42.4,8.05),(43.6,9.4),(44.4,10.4),(45.2,11.45),(46.0,TOP),(51,TOP)],t)
    return UH(x)
def goat(loc,s=1.):
    """a golden goat on its plinth: our own little statue"""
    au=mat('#f2b52a',.2,.55,glow=.42,spec=.9,rim=(.8,'#fff2b0'),key='gold');o=[sph(.30,au,(0,0,.62),(1.35,.72,.80),seg=20),sph(.17,au,(-.40,0,1.02),(1.25,.72,.85),seg=16),sph(.085,au,(-.58,0,.97),(1.2,.8,.8),seg=12)]
    n=cyl(.12,.42,au,(-.30,0,.84),(0,-28,0),r2=.10);o.append(n);o+=[cyl(.05,.46,au,(x,y,.23),r2=.045) for x in(-.24,.25) for y in(-.11,.11)]
    for y in(-.07,.07): o.append(tube([(-.36+.16*math.sin(a*.42)+a*.030,y*(1+a*.12),1.12+.17*math.sin(a*.36)) for a in range(9)],.030,au));o.append(sph(.05,au,(-.33,y*2.2,1.02),(.7,1.7,.5),seg=8))
    o+=[cyl(.045,.20,au,(-.50,0,.83),(0,14,0),r2=.008),sph(.06,au,(.40,0,.84),(1,.7,1.3),seg=10)];g=under(o,loc=loc);g.scale=(s,)*3;return g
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
        floor(-12,12.2,U0,UY,s.gr);floor(17.4,25.3,U0,UY,s.gr);floor(25.3,50.0,U1,UY,s.gr);floor(50.7,WX,U1,UY,s.gr);box((.08,1.9,U1-U0),s.dk,(25.3,UY,(U0+U1)/2))
        s.crumb=[(box((.42,.6,.42),s.dk if i%2 else s.gr,(0,0,-50)),49.15+.42*(i%2),UY-.62+.62*(i//2)) for i in range(6)]
        def ground(x0,x1,z,y,crowd,board,ink,text,rows=6,wall='#28324a',dim=.62):
            b4=set(D.objects);R=terrace(x0,x1,y,rows,crowd=crowd,z0=.75,c='#59627a',each=9.,step=(.62,.40));k=max(1,round((x1-x0)/4.6));w=(x1-x0)/k
            for i in range(k): box((w-.06,.08,.62),mat(board,.5,glow=.5,key='bd'+board),(x0+(i+.5)*w,y-.35,.33));words3d(text[i%len(text)],.42,flat(ink,1.05),(x0+(i+.5)*w,y-.41,.33),depth=0)
            box((x1-x0,.3,rows*.4+3),mat(wall,.9,key='w'+wall),((x0+x1)/2,y+.9+rows*.62,rows*.2+1));box((x1-x0,.02,rows*.4+2.2),flat('#0a1028',.6,dim),((x0+x1)/2,y-.30,.70+(rows*.4+2.2)/2));g=under([o for o in D.objects if o not in b4 and o.parent is None],loc=(0,0,z));s.rows+=R
        bl,rd,gn,mx,sk_,ye=[(f'crowd_{c}_0',f'crowd_{c}_1') for c in('blue','red','green','mixed','sky','yellow')]
        ground(-8,50.4,U0+.1,UY+3.6,(bl[0],rd[0],bl[1],rd[1]),'#0b3f86','#ffd84a',('BARCELONA','KNOWITBALL'),9);ground(50.4,72,U1,UY+3.6,(sk_[0],sk_[1]),'#5aaee0','#ffffff',('QATAR 2022','KNOWITBALL'),9)
        ground(11,21.4,L2-.5,3.05,gn,'#0c6b3f','#ffffff',('LISBON','KNOWITBALL'),4);ground(21.4,36.6,L2,3.05,rd,'#a90f28','#ffffff',('MANCHESTER','KNOWITBALL'),4);ground(36.6,WX,L2,3.05,(mx[0],'crowd_mixed_1'),'#f2f4fa','#2b2560',('MADRID','KNOWITBALL'),4)
        # Madeira: a steep hill of small houses with tin and tile roofs, washing on a line, one street lamp
        q=random.Random(8);box((22,.4,8),mat('#31523f',.95,key='hill'),(0,5.6,1.2),(0,0,0))
        for i in range(30): x,r_=-10+i%10*2.05+q.uniform(-.3,.3),i//10;z=.55+r_*1.15+q.uniform(-.2,.2)+.05*x;y=3.2+r_*.75;w=q.uniform(1.2,1.7);h=q.uniform(.9,1.2);box((w,.7,h),mat(q.choice(('#d9d2c2','#cfae8e','#b9c3bd','#c99a83','#e4dccb')),.9,key='hs%d'%(i%5)),(x,y,z));box((w+.14,.84,.12),mat(q.choice(('#9c4a30','#7d7f84','#8a3f2a')),.9,key='rf%d'%(i%3)),(x,y,z+h/2+.05),(0,q.uniform(-5,5),0));box((.22,.05,.26),flat('#ffd98a',1.) if q.random()<.45 else mat('#3a4250',.6,key='wn'),(x+q.uniform(-.3,.3),y-.37,z+.05))
        box((24,.02,7),flat('#0a1420',.6,.34),(0,2.62,2.0));cyl(.03,2.6,s.dk,(-.4,1.1,1.3));sph(.13,flat('#ffd98a',1.4),(-.4,1.1,2.65),seg=10);light('POINT',(-.4,.6,2.5),(0,0,0),60,'#ffcf8a',.3)
        0
        # floodlights and the night behind everything
        for i in range(6): x=-10+i*10.;cyl(.12,12,mat('#6c7690',.6,key='pyl'),(x,13,10));box((2.4,.2,1.5),s.dk,(x,12.9,16.2));[sph(.17,flat('#fff7df',2.2),(x-.85+.42*(k%5),12.75,15.8+.42*(k//5)),seg=6) for k in range(15)]
        s.rain=[(box((.012,.012,.42),flat('#a9c4ea',.9,.5),(0,0,-50)),q.uniform(-4.5,4.5),q.uniform(-1.6,2.6),q.random(),q.uniform(.8,1.2)) for _ in range(150)]
        light('SUN',(-6,-9,10),(0,0,0),3.9,'#fff1dc',angle=.12);light('SUN',(9,-6,5),(0,0,0),1.5,'#a8c0ff',shadow=False);light('SUN',(0,10,8),(0,0,0),1.7,'#c3d2ff',shadow=False);s.fl=light('AREA',(0,-7,9),(0,0,3),800,'#fff3e0',4.,shadow=False)
        # ---- the people
        h7=lambda w: realkit.head(Man('toon-p4',**w),'por7r')
        s.m=Man('toon-p6',**MB);s.r=h7(RS);s.r.sets={};s.m.sets={};s.km=Man('toon-k1',**KM);s.kr=Man('toon-k2',**KR);s.di=Man('toon-p4',**DI);s.xa=Man('toon-p4',scale=.95,**XA);realkit.head(s.xa,'por7r');s.ini=Man('toon-p3',scale=.95,**IN);s.fi=[Man('toon-mgr',**FI) for _ in range(6)];s.df=[Man('toon-p6',**DF),Man('toon-p2',**{**DF,'number':4,'hair':'#17110f'})]
        for a,gx in GIVE: box((.62,.42,.86),mat('#1b3f8f',.5,key='lec'),(gx+.62,UY-.42,U1+.43));words3d('FIFA',.24,flat('#ffffff',1.1),(gx+.62,UY-.64,U1+.50),depth=0)
        s.nm=[words3d(n_,.36,flat('#ffffff',1.),(0,0,-50),depth=0) for n_ in('RONALDINHO','XAVI','INIESTA')]
        for i in range(10): box((.5,1.7,9),s.dk,(11.25+i*.5,LY+.05,1.1+(i+.2)*.5*(L2-1.1)/5-4.95))
        for tx_,x_,z_,c_ in(('MADEIRA',1.2,-.95,'#c9b48a'),('LISBON',18.2,L2-1.05,'#2fae72'),('MANCHESTER',26.6,L2-1.05,'#e2354c'),('MADRID',42.5,L2-1.05,'#f1f3fb')): words3d(tx_,1.15,flat(c_,.85),(x_,LY-.98,z_),depth=0)
        s.b=Ball('ball_classic');s.b2=Ball('ball_1937',r=.10)
        s.lm=words3d('TALENT',.36,flat('#ffe08a',1.2),(0,0,0),depth=0);s.lr=words3d('HARD WORK',.36,flat('#ffffff',1.1),(0,0,0),depth=0)
        s.cm=[words3d('x%d'%i,.36,flat('#ffc93c',1.3),(0,0,-50),depth=0) for i in range(1,9)];s.cr=[words3d('x%d'%i,.36,flat('#ffc93c',1.3),(0,0,-50),depth=0) for i in range(1,6)];s.gm=gold(.13);s.gr_=gold(.13)
        # ---- things in the way
        s.belt=[[box((.36,1.5,.34),mat('#59637f',.5,.3,key='esc'),(0,0,-50)) for _ in range(16)]];s.rl=[sph(.05,flat('#ff3a3a',1.7),(11.1+i*.42,LY-.86,1.1+(.1+i*.42)*(L2-1.1)/5-.32),seg=6) for i in range(12)]
        ir=mat('#3c4560',.45,.5,key='iron');s.gate=under([box((.5,1.7,1.9),ir,(0,0,1.0),bev=.05),box((.55,1.75,.15),flat('#ffd02e',1.),(0,0,.10))]);[box((.10,.10,2.8),s.dk,(18.15+k,LY+.9,L2+1.4)) for k in(-.3,.3)];s.glow=[sph(.05,flat(GO,1.7),(0,0,-50),seg=6) for _ in range(46)]
        s.br=[box((.60,1.2,.12),flat(GO,1.5),(0,0,-50),bev=.03) for _ in range(9)];s.brick=box((.55,1.8,2.6),mat('#a5503a',.9,key='brk'),(31.7,LY,L2+1.3))
        s.wall=[box((.30,1.8,2.7),mat('#dfe4f0',.8,key='wl'),(x+.5,LY,L2+1.35)) for _,x in SMASH];s.chunk=[(box([random.Random(i).uniform(.16,.44)]*3,mat('#dfe4f0',.8,key='wl') if i>=34 else mat('#8d3b2c',.9,key='bk2'),(0,0,-50),bev=.02),random.Random(i+99)) for i in range(68)]
        s.bub=[gold(.17) for _ in range(9)];s.pil=[cyl(.16,1.6,mat('#e9edf7',.5,key='pli'),(35.3,LY+.75,L2+.8),r2=.14)]
        # the final he lost: a cup that goes down into the ground
        import e011_headbutt as Z
        s.cup=Z.cup((44.9,UY+.1,0),1.15,.8);s.dark=[words3d(w_,.52,flat('#ff5a4a',1.2),(0,0,-50),depth=0) for w_ in('LOST 2014','LOST 2015','LOST 2016')]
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
    x,z=key(RX,t),rz(t);X,Z=key(MX,t),mz(t);sp=lambda K:(key(K,t+.05)-key(K,t-.05))/.1;v,u=sp(RX),sp(MX);kid=t<7.0
    r=w.kr if kid else w.r;m=w.km if t<6.4 else w.m;w.kr.see(kid);w.r.see(not kid);w.km.see(t<6.4);w.m.see(t>=6.4)
    if not kid: wear(r,RS if t<15.6 else RU if t<26.1 else RM if t<34.6 else RP)
    if t>=6.4: wear(m,MB if t<36.3 else MA)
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
    elif 25.9<=t<31.6: r.at(x,LY,90,z).pose('sprint',t*1.3,inplace=True,lean=13);r.feel('shout' if any(abs(t-a)<.25 for a,_ in SMASH) else 'angry')
    elif 31.9<=t<34.0: r.at(x-.2,LY,-90,z).pose('bicycle_kick',max(0,1.0+(t-33.02)*1.0),loop=False,inplace=True);r.feel('shout')
    elif 36.2<=t<46.0: hold=SLIP<t<42.35;climb(r,x,LY,z,SLIP if hold else t,1.05);r.feel('shock' if hold else 'shout' if t>44.6 else 'angry')
    elif 46.0<=t<46.8: r.at(x,LY,90,z);over(r,x,LY,rng(t,46.,46.8),TOP,WX)
    elif t>=46.8: q=ease(rng(t,46.8,47.3));r.at(x,mix(LY,.90,ease(rng(t,46.9,47.6))),90,z).pose('walk' if t<47.7 else 'idle',t*.9,inplace=True,lean=mix(40,5,q));k=ease(rng(t,47.9,50.6));r.reach('R',r.joint('RightHand').lerp(Vector((WX+1.50,.78,TOP+1.82)),k),(0,-.5,-.8));r.feel('stare' if t>47.8 else 'angry')
    else: r.at(x,LY,90,z).pose('sprint' if v>3.4 else 'run',t*1.15,inplace=True,lean=6)
    # ================================================================ TALENT
    gro=mix(.80,1.16,ease(rng(t,2.0,3.5)));w.km.root.scale=(gro,)*3 if t<6.4 else w.km.root.scale;w.km.scale=gro;m.feel('flat')
    if t<6.4: m.at(X,UY,90,Z).pose('walk' if u>.4 else 'idle',t*1.1,inplace=True,look=(0,0 if u>.4 else -8));m.feel('happy' if 1.9<t<4 else 'smug' if t>4 else 'flat')
    elif 8.6<=t<13.9:   # on Ronaldinho's back
        m.at(X-.16,UY,90,Z).pose('seated_idle',.3,inplace=True,lean=8);m.root.location.z=Z-.10;[m.reach(sd,(X+.16,UY+g*.16,Z+.86),(-.4,g,-.3)) for sd,g in(('L',1),('R',-1))];m.feel('laugh' if t>9.3 else 'grin')
        if t>10.4: m.reach('R',(X-.1,UY-.35,Z+1.62),(0,-1,0))
    elif 17.1<=t<19.3: m.at(X,UY,90,Z).pose('idle',t,inplace=True,look=(0,-10));m.feel('smug')
    elif any(a-.35<t<a+.4 for a,_ in GIVE): m.at(X,UY,90,Z).pose('walk_relaxed',t*1.1,inplace=True);m.reach('R',Vector((X+.42,UY-.12,Z+1.22)),(0,-.4,-.9));m.feel('grin')
    elif 26.95<=t<30.4:   # three finals, three times nothing
        n=int((t-26.95)/1.15);q=(t-26.95)%1.15;m.at(X,UY,90,Z).pose('idle' if n<2 else 'slump_walk',t if n<2 else .3,inplace=True,look=(0,mix(0,30,ease(rng(q,.5,.8)))),lean=mix(6,16,n/2));k=math.sin(3.1416*min(1,q/.75));m.reach('R',m.joint('RightHand').lerp(Vector((X+.78,UY,Z+1.25)),k),(0,-.4,-.9));m.feel('sad' if q>.5 or n==2 else 'oh')
    elif 30.4<=t<FALL: m.at(X,UY,90,Z).pose('slump_walk',t*1.2,inplace=True,look=(0,18));m.feel('sad')
    elif FALL<=t<36.:
        m.at(X-.05,UY,90,Z).pose('jog',.2+(t*.9 if t>34.3 else .05*math.sin(t*3)),inplace=True,look=(0,-20))
        if t<32.75: m.feel('shock');[m.reach(sd,m.near('Spine02',(g*.40,-.20,.62)),(0,g,0)) for sd,g in(('L',1),('R',-1))]
        elif t<34.9: [m.reach(sd,(50.76,UY+g*.22,U1+.03),(-.6,g*.7,-.6)) for sd,g in(('L',1),('R',-1))];m.feel('sad' if t<34.2 else 'angry')
        else: over(m,X,UY,rng(t,34.9,36.),U1,50.7);m.feel('angry')
    elif 39.9<=t<45.2: hold=41.6<t<42.35;climb(m,X,UY,Z,41.6 if hold else t,1.);m.feel('shock' if hold else 'angry')
    elif 45.2<=t<46.: m.at(X,UY,90,Z);over(m,X,UY,rng(t,45.2,46.),TOP,WX);m.feel('angry')
    elif t>=46.: q=ease(rng(t,46.,46.4));b=ease(rng(t,47.3,47.75));yy=mix(mix(UY,2.35,ease(rng(t,46.1,46.6))),1.0,ease(rng(t,47.,47.6)));m.at(X,yy,mix(90,-90,b),Z).pose('walk' if t<47.7 else 'idle',t*1.15,inplace=True,lean=mix(40,5,q));k=ease(rng(t,47.9,50.6));m.reach('R',m.joint('RightHand').lerp(Vector((WX+2.56,.88,TOP+1.82)),k),(0,.5,-.8));m.feel('stare' if t>47.8 else 'angry')
    else: f=u>3 or t>36.;m.at(X,UY,90,Z).pose('run' if f else 'walk_relaxed',t*1.1,inplace=True,lean=5 if t>36 else 0);m.feel('smug' if 14<t<26 else 'angry' if t>36 else 'flat')
    # ---- his friends
    on=6.5<t<18.5;w.di.see(on)
    if on:
        if t<8.6: w.di.at(12.0,UY,-90 if t<8.1 else mix(-90,90,ease(rng(t,8.1,8.6))),U0).pose('wave' if t<8.1 else 'idle',t-6.5,inplace=True);w.di.feel('laugh')
        elif t<13.9: g=.14*abs(math.sin(t*9));w.di.at(X+.16,UY-.02,90,U0+(.10 if 12.2<X<17.4 else 0)+g*.4).pose('walk_confident',t*1.5,inplace=True,lean=16,look=(0,-12));[w.di.reach(sd,w.di.near('Spine',(g_*.27,.05,-.02)),(g_,.6,-.2)) for sd,g_ in(('L',1),('R',-1))];w.di.feel('laugh')
        else: w.di.at(18.3,UY+.72,60,U0).pose('applause',t-13.9,inplace=True);w.di.feel('laugh')
    on=14<t<25;w.xa.see(on);w.ini.see(on)
    if on:
        k=ease(rng(t,16.6,17.1));q=ease(rng(t,17.6,18.7))*(1-ease(rng(t,19.3,19.8)))
        for f_,dx_,fc in((w.xa,-.62,90),(w.ini,.62,-90)):
            f_.at(24.30+dx_,UY-.05,mix(-90,fc,k),U0).pose('idle',t,lean=mix(4,30,k*(1-q)),inplace=True,look=(0,mix(0,-20,q)),plant=True);hz=(Z if 17.1<t<19.3 else mix(U0+.45,U1-.1,q))-.03
            if k>.02 and t<19.8: [f_.reach(sd,f_.joint(('Left' if sd=='L' else 'Right')+'Hand').lerp(Vector((24.30+dx_*.16,UY-.05+(g_ if dx_<0 else -g_)*.13,min(hz,U0+1.95))),k),(0,(g_ if dx_<0 else -g_),-.6)) for sd,g_ in(('L',1),('R',-1))]
            f_.feel('grin' if t<17.4 or t>19 else 'angry')
    for i,f_ in enumerate(w.fi):
        a,gx=GIVE[i] if i<5 else (LAST,WX-1.25);on=a-6<t<a+5;f_.see(on)
        if on:
            f_.at(gx+.62 if i<5 else gx,UY+.12 if i<5 else UY+.4,-90 if i<5 else 20,U1 if i<5 else 10.11).pose('idle',t+i,inplace=True);k=ease(rng(t,a-.7,a-.25))*(1-ease(rng(t,a+.1,a+.5)));T_=(gx-.02,UY-.05,U1+1.24) if i<5 else (WX-.62,UY-.20,Z+1.35);f_.reach('R',f_.joint('RightHand').lerp(Vector(T_),max(k,.0)),(0,-.4,-.9));f_.feel('grin' if t>a-.8 else 'happy')
        b_=w.bub[i];show(b_,on and t<a+.45);on and setattr(b_,'location',f_.joint('RightHand')+Vector((-.03 if i<5 else .05,-.10,.17)) if t<a else Vector((X+.42,UY-.14,Z+1.38)))
    # ---- his ball
    w.b.at(Vector((X+.50+.08*math.sin(t*7),UY-.14,Z+.11)) if 14.6<t<16.8 or 19.6<t<26.6 else Vector((X+.42,UY-.12,Z+.11)) if 4<t<8.2 else away,(0,1,0,X*7));w.b.o.location.z=w.b.o.location.z
    # ---- the boy's old ball, the free kicks, the bicycle kick
    B=Vector((x+.42,LY-.10,z+.10)) if t<1.75 else arc(Vector((3.7,LY-.1,.2)),Vector((2.0,LY-.4,.10)),.5,rng(t,1.75,2.5)) if t<5.2 else Vector((x+.42,LY-.10,z+.10)) if t<7 else away
    for h in KICK:
        if h-.9<t<h+.45: B=Vector((30.95,LY-.05,L2+.11)) if t<h else Vector((mix(30.95,31.40,min(1,(t-h)/.05)),LY-.1,L2+.11+.9*min(1,(t-h)/.05))) if t<h+.05 or h!=KICK[-1] else Vector((31.4+14*(t-h),LY-.1,L2+1.))
    if 31.9<t<34.: hb=33.02;B=arc(Vector((46.7,LY-.3,L2+2.1)),Vector((49.45,LY-.05,L2+1.85)),.8,rng(t,31.9,hb)) if t<hb else Vector((49.45+18*(t-hb),LY-.05,L2+1.85-1.*(t-hb)))
    w.b2.at(B,(0,1,0,B.x*8))
    # ---- the things in the way
    if 0<1:
        p=(t*(-2.2)/.40)%1
        for i,o in enumerate(w.belt[0]): s_=(i-1+p)*.40;o.location=(11.+s_,LY,1.1+s_*(L2-1.1)/5-.17) if -.1<s_<5.05 else away
        up=1.40*ease(rng(t,13.3,14.7)) if t<15.45 else 1.5*max(0,1-((t-15.45)/.2)**2);w.gate.location=(18.15,LY,L2+max(0,up)+(.02*math.sin(t*45) if 13.35<t<14.8 else 0))
    for i,o in enumerate(w.br): k=out(rng(t,8.0+i*.10,8.2+i*.10));o.location=(12.45+i*.60,UY,U0+.05) if k>0 and t<14.4+i*.03 else away;o.scale=(max(.01,k),)*3
    for d_,(f_,a,dx) in enumerate(zip(w.df,(17.22,19.75),(24.9,28.45))):
        on=a-2.5<t<a+3;f_.see(on)
        if on: q=t-a;f_.at(dx+max(-2.4,min(2.4,-q*3.6 if q<0 else -q*1.6)),LY-.25,-90,L2).pose('sliding_tackle' if q>-.8 else 'run',max(0,.75+q) if q>-.8 else t,loop=None if q<=-.8 else False,inplace=True);f_.feel('angry')
    show(w.brick,t<KICK[2]+.05);w.brick.location.x=31.7+.05*max([math.exp(-(t-h)*9)*math.sin(t*70) for h in KICK if t>=h] or [0]);[show(o,t<a+(.02 if i<3 else .14)) for i,(o,(a,_)) in enumerate(zip(w.wall,SMASH))]
    ev=[(KICK[2]+.05,31.7,0)]+[(a+(.02 if i<3 else .14),b+.5,1) for i,(a,b) in enumerate(SMASH)];e=max([q for q in ev if q[0]<=t] or [(-9,0,0)],key=lambda q:q[0]);q=t-e[0]
    for i,(o,g) in enumerate(w.chunk):
        g.seed(i);p=(e[1]+g.uniform(-.2,.2)+g.uniform(1.5,8)*q,LY+g.uniform(-.8,.8)+g.uniform(-3.5,1.)*q,L2+1.3+g.uniform(-1.2,1.2)+g.uniform(-.5,4.5)*q-4.9*q*q);on=0<=q<1.3 and (i<34)==(e[2]==0) and p[2]>L2-(2 if q>.6 else 0);o.location=p if on else away;o.rotation_euler=(q*g.uniform(-7,7),q*g.uniform(-7,7),0)
    for i,o in enumerate(w.bub[6:9]): pass
    # his gold balls: one he jumps for, four he takes out of walls
    for i,(a,bx,bz) in enumerate([(25.45,35.3,5.07)]+[(a,b+.5,5.0) for a,b in SMASH[:0]]): w.gr_x=None
    G=w.bub[6];G.location=(35.3,LY+.62,L2+1.77) if t<25.5 else (r.joint('LeftHand')+Vector((0,0,.17)) if t<26.2 else away)
    a_=[a for a,_ in SMASH if a<=t<a+.55];w.bub[7].location=(x+.3,LY-.3,z+1.9+1.0*out((t-a_[-1])/.5)) if a_ else away
    cz=U1+(-1.75*ease(rng(((t-26.95)%1.15),.38,.72)) if 26.95<=t<30.4 else 0)-(0 if t<30.4 else 1.9);w.cup.location=(44.9,UY+.1,cz);n=int((t-26.95)/1.15) if 26.95<=t<30.4 else -1;[setattr(o,'location',(46.1,UY-.7,U1+2.0) if i==n and (t-26.95)%1.15>.42 else away) for i,o in enumerate(w.dark)]
    for i,(o,cx,cy) in enumerate(w.crumb): q=max(0,t-FALL+.12-.03*(i%3));o.location=(cx+.4*0,cy,U1-.23-4.9*q*q) if q<1.4 else away;o.rotation_euler=(q*(i-2),q*2,0)
    # gold light behind him once he is at full speed
    for i,o in enumerate(w.glow): b=t-i*.022;on=26.1<b and b<31.7 and t<32.2;o.location=(key(RX,b)-.15,LY+.12*math.sin(i*2.4+t*9),rz(b)+.55+.85*((i*7)%10)/10) if on else away;o.scale=(.075*(1-i/50),)*3
    for o,dx,dy,p,s_ in w.rain: on=(t<8.5 or 15.<t<25.6 or 40.5<t<45.);k=(t*s_*2.2+p)%1;o.location=(x+dx+.5,LY+dy-.6,z-.4+3.9*(1-k)) if on else away
    # ---- dust and sparks
    E_=[(1.9,(3.9,LY,.9),0),(2.4,(2.9,LY,.05),0),(5.1,(4.1,LY,1.1),0),(15.65,(18.15,LY,L2),0),(17.25,(24.7,LY,L2+.4),1),(20.2,(29.4,LY,L2),0),(SLIP,(WX-.1,LY,8.6),0),(33.02,(49.5,LY,L2+1.85),1),(FALL,(49.6,UY,U1-.4),0),(35.9,(50.7,UY,U1),0),(46.,(WX,UY,TOP),0),(46.7,(WX,LY,TOP),0),(3.1,(1.9,UY,U0+1.),2),(18.6,(24.3,UY,U1),2)]+[(h,(31.4,LY-.3,L2+1.),1) for h in KICK]+[(a,(b+.4,LY-.3,L2+1.3),1) for a,b in SMASH]+[(a,(gx-.1,UY-.2,U1+1.4),2) for a,gx in GIVE]+[(LAST,(WX-.6,UY-.2,Z+1.3),2)]+[(a,(x if a>8 else x,LY,z+1.),3) for a in(7.0,15.6,26.1,34.6)]+[(6.4,(X,UY,Z+.9),3),(36.3,(X,UY,Z+1.),3)]
    e=max([q for q in E_ if q[0]<=t],key=lambda q:q[0],default=(-9,(0,0,0),0));q=t-e[0]
    for i,(o,g) in enumerate(w.dust): g.seed(i);on=q<.8 and e[2]<2;o.location=(e[1][0]+g.uniform(-1.4,1.2)*(.15+out(q/.8)*.7),e[1][1]+g.uniform(-1.2,.4)*(.2+q),e[1][2]+.02+g.uniform(0,1.2)*out(q/.6)*.7) if on else away;o.scale=(max(.001,(.028+.09*q)*(1-q/.8)),)*3
    for i,(o,g) in enumerate(w.spk): g.seed(i);a=g.uniform(0,6.283);on=q<.5 and e[2]>0;s_=g.uniform(1.5,6);o.location=(e[1][0]+math.cos(a)*s_*out(q/.5)*.42,e[1][1]-.4+g.uniform(-.8,.2)*q,e[1][2]+math.sin(a)*s_*out(q/.5)*.42) if on else away;o.scale=(max(.001,.06*(1-q/.5)),)*3
    bounce(w.rows,t,.05,2.);w.goat.rotation_euler=(0,0,math.radians(8*math.sin(t*.8)))
    # ---- names and how many gold balls each has
    cm,cr=count(t)
    for o,b,G_,n,C in((w.lm,m,w.gm,cm,w.cm),(w.lr,r,w.gr_,cr,w.cr)):
        h=b.joint('Head');hz=max(h.z+.36,(Z if b is m else z)+1.0*b.scale);o.location=(h.x-(1.0*ease(rng(t,38.6,39.4))*(1-ease(rng(t,46.6,47.0))) if b is r else .55*ease(rng(t,39.6,40.2))*(1-ease(rng(t,45.8,46.2)))),h.y-.45,hz);h=o.location.copy();o.rotation_euler=(math.radians(90),0,0);en_=t>47.;G_.location=(h.x-.16,h.y-.45,hz+.38) if n and not en_ else away
        for i,c in enumerate(C): c.location=(h.x+.20,h.y-.45,hz+.38) if i==n-1 and not en_ else away;c.rotation_euler=(math.radians(90),0,0)
    for o,f_,on in zip(w.nm,(w.di,w.xa,w.ini),(6.8<t<18,14.6<t<20.5,14.6<t<20.5)): h=f_.joint('Head');b_=9<t<13.9 and f_ is w.di;o.location=(h.x+(1.05 if b_ else -.45 if f_ is w.xa else .45 if f_ is w.ini else 0),h.y-.5,h.z+(-.05 if b_ else .32)) if on else away;o.rotation_euler=(math.radians(90),0,0)
    # ---- the camera: it never cuts
    av=lambda K:sum(K(t+q) for q in(-.6,-.4,-.2,0,.2,.4,.6))/7;ax=av(lambda q:key(RX,q)*.5+key(MX,q)*.5);n=ease(rng(t,36.,45.5));en=ease(rng(t,46.4,50.2));zl=av(lambda q:min(rz(q),TOP-2.5));zu=av(lambda q:min(mz(q),TOP));az=(zl+zu)/2
    hits=(*KICK,*[a for a,_ in SMASH],15.65,17.25,SLIP,FALL);sh=max([math.exp(-(t-h)*7) for h in hits if t>=h] or [0]);gap=abs(key(MX,t)-key(RX,t));cx=mix(ax+.30,WX+2.03,max(en,n*.12));cz=mix(az+.95,TOP+1.15,en);di=mix(12.6+.9*max(0,gap-2.4),6.9,en);w.fl.location=(cx-1,-7,cz+5)
    cam((cx-mix(1.5,.5,en),-di,cz+mix(.8,.35,en)),(cx,.95,cz),29,roll=mix(-1.,0,en),shake=.02+.13*sh,t=t*(5 if sh>.05 else 1),f=16,focus=(cx,0,cz))
def s_race(d,t0=0.):
    w=World();return lambda t:race(w,t0+t)
def shots(T,word):
    N=17;R=[]
    for i in range(N): f=lambda d,i=i:s_race(d,i*LEN/N);R.append((f'r{i:02d}',f,i*LEN/N,(i+1)*LEN/N))
    return R

def cover():
    """the two of them and the golden goat, close"""
    kib.FOG[0]=None;sky('#0c1230','#2b3b78',.9);m=Man('toon-p6',**MB);r=realkit.head(Man('toon-p4',**RM),'por7r');box((14,9,.1),mat('#2f9444',.8,key='cg'),(0,0,-.05))
    R=terrace(-9,9,4.6,8,crowd=('crowd_blue_0','crowd_mixed_0','crowd_red_0','crowd_mixed_1'),z0=.8,c='#59627a',each=9.,step=(.62,.40));box((20,.02,8),flat('#0a1028',.6,.72),(0,4.2,3.6))
    g=goat((0,-.10,.98),.86);g.rotation_euler=(0,0,math.radians(38));cyl(.30,.98,mat('#e9edf7',.5,key='pli'),(0,-.10,.49),r2=.27)
    light('AREA',(-2.4,-3.2,3.4),(0,0,1.4),240,'#fff1dc',1.8);light('AREA',(2.6,-2.6,3.),(0,0,1.4),170,'#cfe0ff',1.8,shadow=False);light('SPOT',(0,-.4,6),(0,0,1.2),900,'#ffe2a0',.5,spot=46);light('AREA',(0,3,3),(0,0,1.5),200,'#9fb6ff',1.5,shadow=False)
    r.at(-.74,.10,58).pose('idle',.3,inplace=True,look=(8,0));m.at(.74,.10,-58).pose('idle',.3,inplace=True,look=(-8,0));r.reach('R',(-.40,-.34,1.60),(0,-.6,-.8));m.reach('L',(.40,-.34,1.60),(0,-.6,-.8));r.feel('stare');m.feel('stare');cam((0,-4.6,1.45),(0,0,1.80),36,f=7,focus=(0,-.1,1.5))
