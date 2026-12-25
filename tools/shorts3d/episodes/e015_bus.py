# 015 · The cup that fell under the bus (Madrid, April 2011). Facts in e015_bus.json.
from sets import *
WH=dict(shirt='#f6f6f8',trim='#5a3f96',shorts='#f6f6f8',socks='#f6f6f8',boots='#17181b',ink='#2b2550')
P_=[('toon-p6','#c98f68','#1c1310'),('toon-d1','#7a4a2e','#120e0c'),('toon-p5','#e0b08c','#5a3b22'),('toon-p1','#d29c74','#1c1310')]
def hero(hair='#4a2d1a'): return Man('toon-p2',skin='#d8a17a',hair=hair,number=4,**WH)
def mate(i): b,s,h=P_[i];return Man(b,skin=s,hair=h,number=(10,12,8,7)[i],**WH)
def silver(): return mat('#dfe5ee',.24,.72,glow=.17,spec=.8,rim=(.5,'#ffffff'),key='silver')
def cup(sc=1.15):
    """the big silver cup, its middle at its handle's zero; squash it along its own y to make a pancake"""
    r=D.objects.new('cup',None);kib.S.collection.objects.link(r);m=silver();P=[(0,-.38),(.15,-.38),(.15,-.33),(.115,-.30),(.05,-.24),(.036,-.15),(.06,-.11),(.15,-.05),(.205,.05),(.215,.18),(.20,.34),(.225,.38),(.205,.375),(.18,.2),(.12,.02),(0,0)];n=36;v=[];f=[]
    for q,z in P: v+=[(math.cos(k/n*6.2832)*q,math.sin(k/n*6.2832)*q,z) for k in range(n)]
    for i in range(len(P)-1): f+=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for k in range(n)]
    obj(mesh(v,f),m,parent=r,smooth=True);cyl(.158,.07,mat('#1d2238',.4,key='cupb'),(0,0,-.385),parent=r);g_=tube([(math.cos(k/36*6.2832)*.214,math.sin(k/36*6.2832)*.214,.17) for k in range(36)],.016,mat('#e9b93a',.3,.5,glow=.12,key='cupg'),True);g_.parent=r
    for s in(-1,1): h=tube([(s*(.19+.17*math.sin(a/12*3.1416)),0,.30-.30*a/12) for a in range(13)],.02,m);h.parent=r
    r.scale=(sc,)*3;return r
def put(c,p,rot=(0,0,0),flat_=1.,sc=1.15): c.location=p;c.rotation_euler=[math.radians(a) for a in rot];c.scale=(sc,sc*flat_,sc)
def hold(m,c,p,w=.15,dz=-.30,rot=(0,0,0),pole=.9,sc=.95):
    put(c,p,rot,1.,sc);p=Vector(p);m.reach('L',p+Vector((w,.0,dz)),(pole,.1,-.5));m.reach('R',p+Vector((-w,.0,dz)),(-pole,.1,-.5))
class Bus:
    """a white open-top bus; its nose at y=0 of its handle, driving towards -y. floor of the top deck: 2.3"""
    def __init__(s):
        r=D.objects.new('bus',None);kib.S.collection.objects.link(r);s.r=r;w=mat('#f3f5f9',.35,spec=.5,key='busw');n=mat('#5a3f96',.45,key='busn');dk=mat('#20242e',.5,key='busd');gl=mat('#ffe6a8',.4,glow=.32,key='busl');wn=mat('#9fc4e8',.05,alpha=.16,spec=1.,key='busg');B=lambda sz,m,l,bev=0,rot=(0,0,0): box(sz,m,l,rot,bev=bev,parent=r)
        B((2.5,.10,.86),w,(0,.05,.80),.03);B((2.5,.12,.30),w,(0,.06,2.17));B((2.56,.16,.20),dk,(0,0,.42),.03);B((2.44,.04,.92),wn,(0,.06,1.63));B((2.3,.05,2.),mat('#46506a',.8,glow=.35,key='busi'),(0,2.0,1.2));B((2.4,9.7,.06),dk,(0,5,.42));B((2.3,1.9,.04),dk,(0,1.05,1.08))
        for q in(-1,1):
            B((.12,.12,1.2),w,(q*1.19,.07,1.65));B((.10,9.9,.86),w,(q*1.2,5.0,.80));B((.10,9.9,.30),w,(q*1.2,5.,2.17));B((.05,9.8,.8),gl,(q*1.17,5.,1.63));B((.11,9.9,.10),n,(q*1.21,5.,1.22))
            for k in range(7): B((.11,.13,.85),w,(q*1.2,.2+k*1.6,1.63))
            B((.08,9.95,.95),w,(q*1.21,5.,2.78),.02);B((.13,9.95,.07),n,(q*1.21,5.,3.27));words3d('KNOWITBALL',.66,mat('#5a3f96',.5,glow=.15,key='bust'),(q*1.265,1.85,2.76),(90,0,q*90),.01,parent=r);words3d('KNOWITBALL',.86,mat('#5a3f96',.5,glow=.15,key='bust'),(q*1.265,7.6,2.76),(90,0,q*90),.01,parent=r)
            cyl(.13,.06,flat('#fff6d0',1.5),(q*.95,-.02,.78),(90,0,0),parent=r)
        B((2.5,.08,.95),w,(0,.04,2.78),.02);B((2.5,.13,.07),n,(0,.04,3.27));words3d('KNOWITBALL',.56,mat('#5a3f96',.5,glow=.15,key='bust'),(0,-.015,2.76),(90,0,0),.01,parent=r);B((1.7,.04,.24),dk,(0,-.02,2.17));words3d('CHAMPIONS',.20,flat('#ffc83a',1.2),(0,-.05,2.17),depth=0,parent=r)
        B((2.4,9.8,.08),mat('#7d8494',.8,key='busf'),(0,5,2.29));B((2.5,.08,.95),w,(0,9.95,2.78));s.w=[]
        for y in(1.5,8.):
            for q in(-1,1):
                cyl(.60,.02,dk,(q*1.252,y,.55),(0,90,0),seg=32,parent=r);h=D.objects.new('wh',None);kib.S.collection.objects.link(h);h.parent=r;h.location=(q*1.17,y,.5);cyl(.5,.30,mat('#15161a',.9,key='tyre'),(0,0,0),(0,90,0),seg=40,parent=h);cyl(.30,.33,mat('#c6cbd6',.4,.4,key='hubc'),(0,0,0),(0,90,0),seg=28,parent=h);cyl(.09,.37,mat('#5a3f96',.4,key='hubn'),(0,0,0),(0,90,0),parent=h)
                for k in range(6): a=k*1.0472;cyl(.035,.35,dk,(0,.2*math.cos(a),.2*math.sin(a)),(0,90,0),seg=10,parent=h)
                s.w.append(h)
    def at(s,y,z=0,tilt=0):
        s.r.location=(0,y,z);s.r.rotation_euler=(0,math.radians(tilt),0)
        for h in s.w: h.rotation_euler=(y/.5,0,0)
def night(e=2.9):
    sky('#2a3f86','#0b1440',1.);light('SUN',(-6,-11,12),(0,0,0),e,'#ffe9c8',angle=.06);light('SUN',(1.5,-10,2.5),(0,0,0),.9,'#ffe2c4',shadow=False);light('SUN',(9,4,9),(0,0,0),.9,'#7ea0ff',shadow=False)
def street(sides=(-1,1),y0=-42,y1=44,front=None,rows=4,d=2.75,look=-1):
    """look=-1: the crowd faces a camera that looks up the street, 1: down the street, 0: straight across"""
    plane(90,120,mat('#3c4254',.85,key='road'),(0,0,0));[box((.13,1.7,.012),mat('#e8e8ea',.8,key='lane'),(0,y,.006)) for y in range(-40,44,4)];R=[]
    g=random.Random(5);V={c:([],[]) for c in('#ffd98a','#ffbf5e','#31406f')};walls=[mat(c,.9,key='bl'+c) for c in('#6f5b6e','#7a6652','#56618a','#83606a')]
    lm=flat('#fff0bd',1.7);lm.shadow_method='NONE'
    for q in sides:
        b4=set(D.objects);L=(y1-y0)/2;g2=random.Random(q+7)
        for k in range(int((y1-y0)/1.0) if look else 0):
            y=y0+k*1.0;t_=('crowd_mixed_0','crowd_yellow_0','crowd_mixed_1','crowd_blue_0','crowd_sky_0')[k%5];u=g2.random();w=3.9;o=plane(w,w/4*.5*.98,mat(tex=tx(t_),alpha='tex',clip=True,rough=1,spec=0,key=t_),(q*(d+.25+w*.44),y,1.12),(90,0,(q*28 if look<0 else 180-q*28)),uv=(u,0,u+w/15.6,1));R.append((o,1.12,k*1.7+q))
        if look: [box((.08,2.3,.95),mat('#5a3f96',.6,glow=.1,key='bar'),(q*d,y0+1.2+k*2.4,.5)) for k in range(int((y1-y0)/2.4))];box((4.6,y1-y0,.18),mat('#59617a',.9,key='pav'),(q*(d+2.3),(y0+y1)/2,.05));b4=set(D.objects)
        if not look: R+=terrace(-L,L,d,rows,crowd=('crowd_mixed_0','crowd_yellow_0','crowd_mixed_1','crowd_blue_0'),step=(.75,.30),z0=.18,c='#59617a',each=13.);under([o for o in D.objects if o not in b4 and o.parent is None],-90*q,(0,(y0+y1)/2,0))
        y=y0
        while y<y1:
            w=g.uniform(6,9);h=g.uniform(9,15);x=q*(d+4.2);box((5,w-.15,h),g.choice(walls),(x+q*2.5,y+w/2,h/2))
            for i in range(int(w//1.5)):
                for j in range(int((h-3)//2.1)):
                    v,f=V[g.choice(list(V))];n=len(v);yy=y+.7+i*1.5;zz=3.4+j*2.1;v+=[(x-q*.03,yy,zz),(x-q*.03,yy+.75,zz),(x-q*.03,yy+.75,zz+1.2),(x-q*.03,yy,zz+1.2)];f.append((n,n+1,n+2,n+3))
            y+=w
        for y in range(int(y0)+4,int(y1),9):
            pm=mat('#23283a',.6,key='lp');cyl(.07,5.6,pm,(q*(d-.25),y,2.8),seg=10);cyl(.045,1.0,pm,(q*(d-.7),y,5.55),(0,90,0),seg=8);sph(.17,lm,(q*(d-1.1),y,5.42),seg=10)
    for c,(v,f) in V.items():
        if f: obj(mesh(v,f),flat(c,.95 if c!='#31406f' else .6))
    if front is not None: R+=terrace(-d,d,front,5,face=1 if front<0 else -1,crowd=('crowd_mixed_0','crowd_yellow_0','crowd_mixed_1'),step=(.75,.42),z0=.2,c='#59617a',each=6.2)
    return R
class Confetti:
    def __init__(s,n,area,z=(0,6),seed=2): g=random.Random(seed);s.z=z;s.o=[(box((.07,.010,.05),flat(g.choice(['#ffd21c','#ffffff','#b49bff','#ff6a8a']),1.),(0,0,-9)),g.uniform(*area[:2]),g.uniform(*area[2:]),g.uniform(0,9),g.uniform(.5,1.)) for _ in range(n)]
    def at(s,t):
        H=s.z[1]-s.z[0]
        for o,x,y,z,v in s.o: o.location=(x+.2*math.sin(t*2+z),y,s.z[0]+(z-t*v)%H);o.rotation_euler=(t*5+z,t*3+x,0)
DECK=2.33
def CLAP(t): return [('applause',t%2.2,1.,('Arm','Hand','Shoulder'))]
XY=((-.84,.72),(.86,.78),(-.42,1.55),(.50,1.62))
def team(ms,t,f='celebrate_jump',y=0,face='grin'):
    for i,m in enumerate(ms):
        x,yy=XY[i];m.at(x,yy+y,(14,-14,6,-6)[i],DECK+.06*abs(math.sin(t*5+i))).pose('idle_relaxed',t+i*.4,mixin=CLAP(t+i*.3) if i in(0,2) else None)
        if i in(1,3): m.reach('L',m.near('Head',(.34,-.05,.40)),(1,.2,-.3));m.reach('R',m.near('Head',(-.34,-.05,.38+.05*math.sin(t*9))),(-1,.2,-.3))
        m.feel(face if isinstance(face,str) else face[i])
def s_hook(d):
    night();R=street();B=Bus();h=hero();M_=[mate(i) for i in range(4)];c=cup();C=Confetti(40,(-2.4,2.4,-2.2,1.5),(2.2,7))
    def fr(t):
        bounce(R,t,.06);B.at(0);C.at(t);team(M_,t,face='grin' if t<1.0 else 'shock');s=ease(rng(t,.75,d));h.at(0,.42,0,DECK).pose('idle_relaxed',t,lean=14*s,look=(0,mix(10,-14,s)));p=Vector((.42*s,mix(.32,-.45,s),mix(4.62,4.40,s)))
        hold(h,c,p,rot=(mix(0,40,s),mix(0,48,s),0));h.feel('laugh' if t<.95 else 'shock');q=ease(t/d);cam(mix((.75,-3.7,3.5),(.35,-3.3,3.75),q),mix((0,.2,3.9),(.04,.1,3.88),q),28,shake=.015,t=t,f=5,focus=(0,.3,3.9))
    return fr
def s_drop(d):
    night();R=street();B=Bus();h=hero();M_=[mate(0),mate(1)];g=Man('toon-mgr3',skin='#c98f68',hair='#1b1310',suit='#2c4a8a');c=cup();box((2.2,.05,.40),mat('#0c0f18',1.,spec=0,key='under'),(0,.32,.20));light('POINT',(0,.35,2.05),e=16,c='#fff0d0',size=.6,shadow=False)
    def fr(t):
        bounce(R,t,.06);B.at(0);u=t/d;z=mix(3.75,.75,u**1.35);put(c,(.42,-.55,z),(40+230*u,60*u,30));h.at(0,.42,0,DECK).pose('idle_relaxed',t,lean=34,look=(-8,-16));h.reach('L',Vector((.42,-.42,3.25)),(1,0,.2));h.reach('R',Vector((-.02,-.42,3.2)),(-1,0,.2));h.feel('shock')
        for i,m in enumerate(M_): m.at(XY[i][0],.60,(20,-20)[i],DECK).pose('idle_relaxed',t+i,lean=18,look=((14,-14)[i],-14));m.feel(('oh','shock')[i])
        g.at(-.42,.75,0,.12).pose('idle_relaxed',t,look=(18,mix(14,-12,u)));g.feel('shock');cam(mix((.55,-5.7,1.7),(.4,-5.4,1.45),u),(.05,0,2.22),29,shake=.015,t=t,f=7,focus=(.2,-.2,2))
    return fr
def s_under(d):
    night(3.);R=street(y0=-6,y1=60);B=Bus();c=cup();blip=.22
    def fr(t):
        bounce(R,t,.05);B.at(mix(1.7,.35,t/d));u=rng(t,0,blip);w=max(0,t-blip);z=mix(1.0,.26,u*u) if t<blip else .26+.22*abs(math.sin(min(w/.34,1)*3.1416));put(c,(.86,-.25-.25*rng(w,0,.4),z),(90,0,mix(-30,38,ease(rng(t,0,.6)))));cam(mix((1.85,-3.1,.42),(1.65,-2.85,.36),t/d),(.72,0,.86),26,shake=.02,t=t,f=6,focus=(.86,-.4,.4))
    return fr
def s_years(d):
    lab();w=mat('#f4f7fb',.5,key='plw');cyl(.52,.9,w,(-.66,0,.45),seg=40);cyl(.60,.09,w,(-.66,0,.92),seg=40);web=mat('#ffffff',.8,glow=.3,key='web');o=Vector((-.66,-.30,.97))
    for a in range(6): an=a/5*3.1416;tube([o,o+Vector((math.cos(an)*.40,0,math.sin(an)*.40))],.006,web)
    for k in(.13,.25,.37): tube([o+Vector((math.cos(a/10*3.1416)*k,0,math.sin(a/10*3.1416)*k*(.93 if a%2 else 1))) for a in range(11)],.005,web)
    N=[title3d(str(i),1.55,(0,.3,3.10),'#ffffff' if i<18 else '#ffe14a','#0b2f4a' if i<18 else '#5b4300',.2) for i in range(1,19)];Y=title3d('YEARS',.62,(0,.1,2.10),'#ffffff','#0b2f4a',.1);a=hero();b=hero('#d9dce2')
    def fr(t):
        i=min(17,int(18*rng(t,.15,1.28)));[show(n,k==i) for k,n in enumerate(N)];g=1+.12*math.exp(-max(0,t-1.28)*6)*(t>1.28);N[17].scale=(g,)*3;pop(Y,t,1.42);old=t>1.28
        for m,on in((a,not old),(b,old)): m.at(.62,-.05,-38).pose('dejected' if False else 'idle_relaxed',t,look=(-10,-6),lean=0 if not old else 10);m.see(on);m.feel(('flat' if t<.7 else 'worry') if not old else ('sad' if t<2.35 else 'blink' if t<2.5 else 'sad'))
        q=ease(t/d);cam(mix((-.5,-6.0,1.9),(.3,-5.4,1.85),q),(-.05,0,1.80),27,f=9)
    return fr
def s_city(d):
    night();R=street(y0=-22,y1=60,rows=6);B=Bus();h=hero();M_=[mate(i) for i in(0,1)];c=cup();C=Confetti(60,(-3,3,-12,2),(1,9))
    def fr(t):
        bounce(R,t,.12,2.);y=mix(3.2,-.6,t/d);B.at(y);C.at(t);team(M_,t,y=y);h.at(0,.42+y,0,DECK).pose('idle_relaxed',t);hold(h,c,(0,.32+y,4.62+.05*math.sin(t*5)));h.feel('laugh');q=ease(t/d);cam(mix((1.3,-14.0,8.0),(.4,-9.6,5.6),q),mix((0,1,2.2),(0,0,3.0),q),30,shake=.015,t=t,f=12)
    return fr
def s_held(d):
    night();R=street();B=Bus();h=hero();M_=[mate(i) for i in range(4)];c=cup();C=Confetti(50,(-2.4,2.4,-2.,1.5),(2.2,7))
    def fr(t):
        bounce(R,t,.08,2.);B.at(0);C.at(t);team(M_,t);u=out(rng(t,.12,.62));h.at(0,.42,0,DECK).pose('idle_relaxed',t,look=(0,6*u));hold(h,c,(0,mix(-.12,.32,u),mix(3.80,4.62,u)));h.feel('laugh' if t>.3 else 'grin');q=ease(t/d);cam(mix((-.7,-3.3,2.9),(-.3,-3.0,3.2),q),(0,.2,3.92),26,shake=.012,t=t,f=5,focus=(0,.3,3.9))
    return fr
def s_side(d):
    night(3.);light('SUN',(10,-4,6),(0,0,0),1.9,'#ffe9c8',shadow=False);R=street((-1,),look=0);B=Bus();h=hero();M_=[mate(i) for i in range(3)];c=cup();C=Confetti(40,(0,4,-3,6),(1,7))
    def fr(t):
        bounce(R,t,.08,2.);y=mix(.7,-.5,t/d);B.at(y);C.at(t);team(M_,t,y=y);h.at(.25,.42+y,20,DECK).pose('idle_relaxed',t);hold(h,c,(.28,.32+y,4.62+.05*math.sin(t*6)));h.feel('laugh');cam(mix((7.2,-2.6,2.7),(6.9,-3.1,2.9),t/d),(.55,1.6,3.3),30,shake=.012,t=t,f=9)
    return fr
def s_every(d):
    night(2.2);light('SUN',(3,9,8),(0,0,0),1.3,'#ffe9c8',shadow=False);R=street(y0=-40,y1=6,front=-15,look=1);B=Bus();h=hero();M_=[mate(i) for i in range(2)];c=cup();C=Confetti(60,(-3,3,-9,0),(1,8))
    def fr(t):
        bounce(R,t,.16,2.4);B.at(0);C.at(t);h.at(0,.5,0,DECK).pose('idle_relaxed',t);hold(h,c,(0,.40,4.62+.06*math.sin(t*6)))
        for i,m in enumerate(M_): m.at((-.86,.86)[i],.6,(-6,6)[i],DECK+.05*abs(math.sin(t*6+i))).pose('idle_relaxed',t+i,mixin=CLAP(t+i))
        q=ease(t/d);cam(mix((.7,4.0,4.5),(.25,3.6,4.85),q),(0,-4,3.35),25,shake=.012,t=t,f=9,focus=(0,-2,3.6))
    return fr
def s_slip(d):
    night();R=street();B=Bus();h=hero();M_=[mate(0),mate(1)];c=cup();C=Confetti(40,(-2.4,2.4,-1.2,1.5),(2.2,7))
    def fr(t):
        v=t*.35;bounce(R,v,.05);B.at(0);C.at(v);s=ease(rng(t,.12,.62));f=rng(t,.5,d);h.at(0,.42,0,DECK).pose('idle_relaxed',v,lean=10*s,look=(mix(0,10,s),mix(6,-10,s)));team(M_,v,face='grin' if t<.7 else 'oh');p=Vector((.44*s,mix(.32,-.36,s)-.2*f,mix(4.62,4.40,s)-1.0*f*f));q=Vector((.20*s,mix(.32,-.10,s),4.62-.12*s))
        put(c,p,(30*s+45*f,24*s+60*f,0),1.,.95);h.reach('L',q+Vector((.17+.12*s,0,-.30)),(1,.1,-.5));h.reach('R',q+Vector((-.17-.1*s,0,-.30)),(-1,.1,-.5));h.feel('laugh' if t<.42 else 'oh' if t<.7 else 'shock');k=ease(t/d);cam(mix((-.35,-3.2,3.75),(-.15,-2.95,3.85),k),mix((.08,.2,4.02),(.22,.1,3.90),k),27,shake=.01,t=t,f=4,focus=(0,.25,4.0))
    return fr
def s_wheel(d,over=1.32):
    night(3.);light('AREA',(4.5,-1.5,2.2),(1.2,0,.4),95,'#fff0d8',1.6);R=street((-1,),rows=5,look=0);B=Bus();c=cup()
    def fr(t):
        w=(over-t)*(.95 if t<over else 1.15);s=ease(rng(w,.52,.04));bounce(R,t,.05);B.at(w-1.5,.05*math.exp(-(w/.22)**2),0);put(c,(1.20,0,mix(.235,.018,s)),(90,0,64),mix(1,.045,s));k=t-over
        q=ease(t/d);cam(mix((4.6,-1.0,.55),(4.2,-.7,.75),q),mix((1.2,.1,.72),(1.2,-.05,.55),q),29,shake=.008+.05*math.exp(-abs(k)*7),t=t*2,f=6,focus=(1.3,0,.4))
    return fr
def s_pancake(d):
    night(3.);light('AREA',(1.8,-2.2,3.2),(0,0,.2),150,'#fff0d8',1.5);R=street(y0=-4,y1=44);h=hero();a=mate(0);b=mate(2);c=cup()
    def fr(t):
        bounce(R,t,.03);put(c,(0,-.95,.03),(90,0,8+6*t),.045,1.55)
        for i,(m,x,y,f) in enumerate(((h,0,.15,0),(a,-.74,.35,22),(b,.76,.40,-22))): m.at(x,y,f).pose('idle_relaxed',t+i*.6,lean=24,look=(0,-24));m.feel(('shock','worry','oh')[i])
        for s in('L','R'): g=1 if s=='L' else -1;h.reach(s,h.near('Head',(g*.20,.0,.13)),(g*1.,-.1,.1))
        q=ease(t/d);cam(mix((.35,-3.9,2.75),(.0,-3.5,2.95),q),mix((0,-.55,.55),(0,-.6,.50),q),25,shake=.01,t=t,f=7,focus=(0,-.4,.8))
    return fr
def s_flat(d,turn=.52):
    night();R=street(y0=-4,y1=44);h=hero();a=mate(0);b=mate(1);c=cup()
    def fr(t):
        bounce(R,t,.03);h.at(0,0,0).pose('idle_relaxed',t,look=(0,-6 if t<.8 else 0));p=Vector((0,-.48,1.0));r=90*ease(rng(t,turn-.12,turn+.16));put(c,p,(0,0,r),.045,1.0);x=.17*math.cos(math.radians(r))+.03;y=.17*math.sin(math.radians(r));h.reach('L',p+Vector((x,y+.03,-.20)),(1,.2,-.8));h.reach('R',p+Vector((-x,-y+.08,-.20)),(-1,.2,-.8));h.feel('worry' if t<turn+.2 else 'stare')
        for i,m in enumerate((a,b)): m.at((-.74,.76)[i],.7,(18,-18)[i]).pose('idle_relaxed',t+i,look=((12,-12)[i],-6));m.feel(('oh','shock')[i])
        q=ease(t/d);cam(mix((.3,-3.0,1.62),(.05,-2.6,1.6),q),(0,0,1.32),28,shake=.01,t=t,f=5,focus=(0,-.2,1.4))
    return fr
def shop(n=5):
    kib.FOG[0]=None;sky('#8a5a3a',strength=.7);wd=mat(tex=tx('wood'),uvscale=(2,1),rough=.6,key='shw');box((8,.2,5),mat('#7b2f3c',.85,key='shwall'),(0,1.35,2.5));plane(8,8,wd,(0,-1,0));light('AREA',(-2.2,-2.8,3.4),(0,.1,1.3),190,'#ffe6bf',1.8);light('AREA',(2.6,-1.5,2.4),(0,0,1.4),90,'#ffd0a0',1.3,shadow=False)
    for z in(1.12,2.18): box((5,.5,.07),wd,(0,1.0,z))
    for i,x in enumerate((-1.3,-.45,.45,1.3)): put(cup(),(x,1.0,2.18+.50),(0,0,20*i),1.,1.0)
    [put(cup(),(x,1.0,1.12+.42),(0,0,30*x),1.,.85) for x in(-1.15,1.2)]
def s_shop(d,take=1.0):
    shop();j=Man('toon-mgr',skin='#e2b492',hair='#d9d9d6',suit='#3b2f52');c=cup()
    def fr(t):
        u=ease(rng(t,.45,1.15));f=mix(-118,0,ease(rng(t,.5,1.1)));j.at(-.12,.12,f).pose('idle_relaxed',t,look=(0,4));p=Vector((.42,.92,1.60)).lerp(Vector((.02,-.45,.95)),u);p.x+=.32*math.sin(3.1416*u);p.z+=.10*math.sin(3.1416*u);put(c,p,(0,0,t*22),1.,.95);k=ease(rng(t,.0,.35))
        side=Vector((math.cos(math.radians(f)),math.sin(math.radians(f)),0))
        for s,g in(('L',1),('R',-1)): j.reach(s,j.joint(('Left' if s=='L' else 'Right')+'Hand').lerp(p+side*g*.17+Vector((0,0,-.24)),k),tuple(side*g+Vector((0,0,-.8))))
        j.feel('happy' if t<1.2 else 'smug')
        q=ease(t/d);cam(mix((.55,-3.4,1.75),(.1,-2.95,1.72),q),mix((.1,.2,1.42),(0,0,1.28),q),28,shake=.008,t=t,f=5,focus=(0,-.1,1.5))
    return fr
def s_hug(d):
    shop();j=Man('toon-mgr',skin='#e2b492',hair='#d9d9d6',suit='#3b2f52');h=hero();c=cup()
    def fr(t):
        sq=.03*math.sin(t*5);h.at(.14,-.55,6+4*math.sin(t*2.4)).pose('idle_relaxed',t,look=(16,-4));p=h.near('Spine01',(.05,-.34,-.06));put(c,p,(0,4,6),1.,1.);h.reach('L',p+Vector((-.10,-.25,.02+sq)),(1,-.2,-.6));h.reach('R',p+Vector((.10,-.25,-.12+sq)),(-1,-.2,-.6));h.feel('happy');j.at(-.62,.30,14).pose('idle_relaxed',t,look=(8,0),mixin=CLAP(t));j.feel('laugh');q=ease(t/d);cam(mix((.05,-3.7,1.55),(.0,-3.35,1.5),q),(-.10,-.2,1.16),28,shake=.008,t=t,f=5,focus=(0,-.4,1.4))
    return fr
def cover():
    kib.FOG[0]=None;sky('#c9a8ff','#4b2fa0',.8);cyc('#6a3fd0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),170,'#e4d8ff',1.4,shadow=False);h=hero();c=cup()
    h.at(-.05,0,0).pose('idle_relaxed',.3,look=(6,-4))
    for s,g in(('L',1),('R',-1)): h.reach(s,h.near('Head',(g*.215,.0,.11)),(g*1.,-.1,.0))
    h.feel('shock');put(c,(.02,-.75,1.08),(12,14,0),.05,.68);cam((.05,-3.1,1.42),(.02,0,1.52),35,f=6,focus=(0,-.3,1.4))
def shots(T,word):
    w=word;end=T['l8']['e']+1.35
    C=[('hook',s_hook,0),('drop',s_drop,w('l1','And')-.05),('under',s_under,w('l1','under')-.04),('years',s_years,w('l2','They')-.10),('city',s_city,w('l3','So')-.12),('held',s_held,w('l4','He')-.10),('side',s_side,w('l4','on')-.05),('every',s_every,w('l4','in')-.07),('slip',s_slip,w('l5','And')-.10),('wheel',s_wheel,w('l6','The')-.10),('pancake',s_pancake,w('l7','Fifteen')-.10),('flat',s_flat,w('l7','completely')-.05),('shop',s_shop,w('l8','Luckily')-.12),('hug',s_hug,T['l8']['e']-.02)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
