# 040 · The traffic light that made the cards (Wembley 1966, Kensington High Street, Mexico 1970). Facts in e040_trafficlight.json.
from sets import *
ARG=dict(shirt='#ffffff',pattern='stripes:.075',second='#6db7ea',trim='#17181b',shorts='#17181b',socks='#eceef2',boots='#17181b',ink='#17181b',chest=None)
REF=dict(shirt='#1b1c22',trim='#ffffff',shorts='#1b1c22',socks='#1b1c22',boots='#101114',chest=None)
def tall(): return Man('toon-p2',scale=1.10,skin='#dba67f',hair='#1d1410',number=10,**ARG)
def ref66(): return Man('toon-p7',scale=.93,skin='#e8b896',hair='#5a4a3c',bald='clean',long=True,**{**REF,'trim':'#1b1c22'})
def ref70(i=0): b,s,h=(('toon-p2','#c98f68','#1d1410'),('toon-p6','#7a4a2e','#120e0c'),('toon-p5','#e8b896','#6a4326'))[i];return Man(b,skin=s,hair=h,**REF)
def ken(): return Man('toon-mgr',skin='#e6b493',hair='#8a7a6a',suit='#3d4a63')
RD,YL,GR='#ff2a22','#ffc814','#28d860'
def card(c): return box((.21,.012,.29),flat(c,1.05),(0,0,-9),bev=0)
def old(st='N'):
    sky('#dfe9ee','#7fb0d6',.95);light('SUN',(-7,-11,14),(0,0,0),3.,'#fff3dc',angle=.08);light('SUN',(4,-10,4),(0,0,0),.9,'#ffeedd',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=9,crowd=('crowd37_0','crowd37_1','crowd37_2'),board='#1f5a3a')
    return R
def mex(st='N'):
    sky('#cdeeff','#2a8fe6',1.);light('SUN',(-7,-11,14),(0,0,0),3.4,'#fff3d6',angle=.05);light('SUN',(4,-10,4),(0,0,0),.9,'#fff0dd',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=11,crowd=('crowd_mixed_0','crowd_yellow_0','crowd_green_0','crowd_mixed_1'),board='#c23a2e',roof=False)
    return R
class Lights:
    """a street traffic light; its lamps look towards -y. at(i): 0 red, 1 yellow, 2 green, None dark"""
    def __init__(s,loc,rz=0,sc=1.):
        r=D.objects.new('tl',None);kib.S.collection.objects.link(r);s.r=r;r.location=loc;r.rotation_euler=(0,0,math.radians(rz));r.scale=(sc,)*3;b=mat('#1a1d22',.5,key='tlb');w=mat('#f0f0ee',.6,key='tlw')
        for k in range(8): cyl(.05,.27,w if k%2 else b,(0,.05,.135+k*.27),parent=r,seg=16)
        box((.36,.20,1.02),b,(0,0,2.55),bev=.04,parent=r);box((.52,.02,1.18),w,(0,.10,2.55),bev=.03,parent=r);s.on=[]
        for i,c in enumerate((RD,YL,GR)):
            z=2.86-i*.31;cyl(.125,.03,mat(('#4a100e','#4d3a08','#0d3d1c')[i],.3,key='off%d'%i),(0,-.105,z),(90,0,0),seg=32,parent=r);s.on.append(cyl(.125,.04,flat(c,1.35),(0,-.108,z),(90,0,0),seg=32,parent=r))
            h=tube([(math.cos(a/12*3.1416)*.14,-.18,z+math.sin(a/12*3.1416)*.14) for a in range(13)],.018,b);h.parent=r;tube_=box((.29,.17,.02),b,(0,-.18,z+.145),parent=r)
    def at(s,i): [show(o,k==i) for k,o in enumerate(s.on)]
class Car:
    """a little 1960s car, nose at y=0 of its handle, driving towards -y. the driver's seat: x=-.36 y=2.0"""
    def __init__(s,c='#7fc6b4'):
        r=D.objects.new('car',None);kib.S.collection.objects.link(r);s.r=r;m=mat(c,.3,spec=.6,key='car');cr=mat('#e8ecf0',.2,.6,glow=.1,key='chr');dk=mat('#22242b',.7,key='cdk');cm=mat('#f5efdc',.4,key='ccr');B=lambda sz,q,l,bev=0,rot=(0,0,0): box(sz,q,l,rot,bev=bev,parent=r)
        B((1.62,3.9,.42),m,(0,1.95,.50),.10);B((1.50,1.25,.30),m,(0,.66,.76),.10);B((1.54,.9,.30),m,(0,3.42,.76),.10);B((.07,2.0,.30),m,(-.76,2.1,.80),.02);B((.07,2.0,.30),m,(.76,2.1,.80),.02);B((1.46,1.55,.07),cm,(0,2.32,1.60),.03)
        for q in(-1,1): tube_=tube([(q*.70,1.25,.92),(q*.66,1.60,1.58)],.032,cm);tube_.parent=r;t2=tube([(q*.72,3.2,.92),(q*.66,3.05,1.58)],.045,cm);t2.parent=r;cyl(.15,.07,cr,(q*.56,-.0,.70),(90,0,0),parent=r);cyl(.12,.08,flat('#fff6d8',1.2),(q*.56,-.01,.70),(90,0,0),parent=r);B((.12,.02,.06),flat('#ffb020',1.),(q*.6,-.03,.48))
        B((1.7,.10,.10),cr,(0,-.05,.36),.03);B((.62,.03,.20),dk,(0,.02,.62));[B((.60,.04,.018),cr,(0,.0,.56+k*.04)) for k in range(4)];B((.36,.02,.10),mat('#f2c21c',.6,key='plt'),(0,-.11,.37));B((1.4,.06,.05),dk,(0,1.3,.92));B((1.3,.12,.55),mat('#8c3b34',.8,key='seat'),(0,2.5,1.0),.05)
        w=tube([(math.cos(a/24*6.2832)*.17,0,math.sin(a/24*6.2832)*.17) for a in range(24)],.014,dk,True);w.parent=r;w.location=(-.36,1.52,1.0);w.rotation_euler=(math.radians(-22),0,0);s.w=[]
        for y in(.75,3.15):
            for q in(-1,1):
                h=D.objects.new('wh',None);kib.S.collection.objects.link(h);h.parent=r;h.location=(q*.76,y,.31);cyl(.31,.18,mat('#17181c',.9,key='tyre'),(0,0,0),(0,90,0),seg=32,parent=h);cyl(.17,.20,cr,(0,0,0),(0,90,0),seg=24,parent=h);[cyl(.025,.215,dk,(0,.11*math.cos(k*1.57),.11*math.sin(k*1.57)),(0,90,0),seg=8,parent=h) for k in range(4)];s.w.append(h)
    def at(s,x,y,z=0.):
        s.r.location=(x,y,z);[setattr(h,'rotation_euler',(y/.31,0,0)) for h in s.w]
def drive(m,x,y,t,look=(0,0),wheel=True):
    m.at(x-.36,y+2.12,0,.10).pose('seated_idle',t,look=look)
    if wheel: m.reach('L',Vector((x-.22,y+1.56,1.05)),(1,0,-.6));m.reach('R',Vector((x-.50,y+1.56,1.05)),(-1,0,-.6))
def dusk(sides=(-1,1),y0=-30,y1=46,d=3.4):
    sky('#ffb98a','#4a57a8',.95);light('SUN',(-6,-9,9),(0,0,0),2.3,'#ffe0bd',angle=.06);light('SUN',(5,-9,4),(0,0,0),.8,'#c9d2ff',shadow=False);plane(80,120,mat('#4a4d58',.9,key='rd'),(0,0,0));[box((.12,1.6,.012),mat('#e8e8ea',.8,key='lane'),(1.45,y,.006)) for y in range(-30,46,4)];g=random.Random(4);V=([],[])
    for q in sides:
        box((7,y1-y0,.14),mat('#9a9296',.9,key='pv'),(q*(d+3.5),(y0+y1)/2,.07));y=y0
        while y<y1:
            w=g.uniform(5,7);h=g.uniform(6.5,10);x=q*(d+1.9);box((5,w-.08,h),mat(g.choice(['#a5543f','#c98d5e','#8d4a42','#b9a58c']),.9),(x+q*2.5,y+w/2,h/2));box((5.3,w,.3),mat('#efe6d6',.8,key='cor'),(x+q*2.5,y+w/2,h));box((.1,w-1.,2.),mat(g.choice(['#1f4a3a','#27365f','#6b1f28']),.6),(x,y+w/2,1.15))
            for i in range(int(w//1.6)):
                for j in range(int((h-3)//2.2)): v,f=V;n=len(v);a=y+.7+i*1.6;z=3.2+j*2.2;xx=x-q*.03;v+=[(xx,a,z),(xx,a+.8,z),(xx,a+.8,z+1.3),(xx,a,z+1.3)];f.append((n,n+1,n+2,n+3))
            y+=w
    obj(mesh(*V),flat('#ffe3a0',.95))
def bubble(c,kind,flip=1):
    """a speech bubble with squiggles for words: 'zig' sharp, 'curl' round. flip=1: the tail points down to the left"""
    r=D.objects.new('bub',None);kib.S.collection.objects.link(r);m=flat(c,1.);e=mat('#ffffff',.6,glow=.6,key='bube');w=flat('#ffffff',1.15)
    for q,k,y in((e,1.08,.03),(m,1.,0)): o=sph(1,q,(0,y,0),seg=20,parent=r);o.scale=(.50*k,.03,.33*k);v=[(-flip*.30,0,-.12),(-flip*.02,0,-.24),(-flip*(.44+.03*(k>1)),0,-.50-.05*(k>1))];obj(mesh([(a,y-.012,z) for a,_,z in v],[(0,1,2)]),q,parent=r)
    for j in range(3):
        L=(.30,.36,.24)[j];z=.14-j*.14;P=[(-L+2*L*i/24,-.05,z+(.045*(1 if (i//2)%2 else -1) if kind=='zig' else .04*math.sin(i*1.05))) for i in range(25)];tube(P[::2] if kind=='zig' else P,.016,w).parent=r
    return r
def fold(m,t):
    p=m.near('Spine01',(0,-.25,-.02));f=m.root.rotation_euler.z;s=Vector((math.cos(f),math.sin(f),0));m.reach('L',p-s*.13+Vector((0,0,.05)),tuple(s-Vector((0,0,.7))));m.reach('R',p+s*.13,tuple(-s-Vector((0,0,.7))))
def s_man(d):
    dusk();c=Car();k=ken();L=Lights((.80,1.0,-1.22),-10);rc=card(RD);light('POINT',(-.30,1.25,1.42),e=9,c=RD,size=.5,shadow=False)
    def fr(t):
        c.at(0,0);L.at(0);drive(k,0,0,t,look=(0,0));u=out(rng(t,.75,1.1));k.reach('L',Vector((-.22,1.56,1.05)).lerp(Vector((.06,1.28,1.20)),u),(1,.2,-.6));h=k.joint('LeftHand');rc.location=h+Vector((0,-.05,.19));rc.rotation_euler=(0,.12,0);show(rc,t>.78);k.feel('think' if t<.75 else 'grin');q=ease(t/d);cam(mix((.2,-2.45,1.55),(.17,-2.0,1.52),q),(.23,1.6,1.34),29,shake=.008,t=t,f=6,focus=(-.36,1.8,1.3))
    return fr
def s_lamp(d):
    dusk();c=Car();k=ken();L=Lights((.62,-1.3,0),-6)
    def fr(t): c.at(-.35,0);L.at(0);drive(k,-.35,0,t,look=(12,10));k.feel('think');q=ease(t/d);cam(mix((.1,-6.6,1.2),(.2,-5.6,1.5),q),mix((.0,0,1.55),(.1,0,1.75),q),28,shake=.01,t=t,f=8,focus=(.3,-.8,1.8))
    return fr
def s_sent(d):
    R=old();r=ref66();p=tall();o=[Man('toon-p5',skin='#dba67f',hair='#3a261a',number=6,**ARG)]
    def fr(t):
        bounce(R,t,.05);r.at(-.50,0,48).pose('idle_relaxed',t,look=(10,10));u=out(rng(t,.25,.6));r.reach('L',r.joint('LeftHand').lerp(Vector((.12,-.55,1.42)),0));r.reach('R',r.joint('RightHand').lerp(Vector((-.98,-.34,1.42)),u),(0,.3,-1));r.feel('shout');p.at(.52,.12,-38).pose('idle_relaxed',t,look=(-12,-10));p.feel('shock' if t>.35 else 'flat');o[0].at(1.0,2.6,-20).pose('idle_relaxed',t);o[0].feel('oh');q=ease(t/d);cam(mix((.15,-5.0,1.45),(-.08,-4.6,1.5),q),(-.12,0,1.28),28,shake=.012,t=t,f=5)
    return fr
def s_wide(d):
    R=old();r=ref66();p=tall();M_=[Man(b,skin='#dba67f',hair=h,number=n,**ARG) for b,h,n in(('toon-p5','#3a261a',6),('toon-p6','#1d1410',4))]
    def fr(t):
        bounce(R,t,.10,2.);r.at(-.55,24,70).pose('point',t,loop=True);r.feel('angry');p.at(.55,24,-70).pose('talk',t);p.feel('angry');[m.at((-1.5,1.55)[i],25.6,(25,-25)[i]).pose('idle_relaxed',t+i) for i,m in enumerate(M_)];q=ease(t/d);cam(mix((2.2,14.5,3.6),(.6,16.8,2.6),q),mix((0,26,2.5),(0,25,1.7),q),27,shake=.012,t=t,f=10)
    return fr
def s_wont(d):
    R=old();p=tall()
    def fr(t): bounce(R,t,.05);p.at(0,0,0).pose('idle_relaxed',t,look=(16*math.sin(t*11),0));fold(p,t);p.feel('angry');q=ease(t/d);cam(mix((.3,-2.9,1.45),(.05,-2.35,1.58),q),(0,0,1.50),28,shake=.012,t=t,f=4)
    return fr
def s_german(d):
    R=old();r=ref66();b=bubble('#2f6fe0','zig',1)
    def fr(t): bounce(R,t,.05);r.at(-.22,0,14).pose('talk',t*1.3,look=(4,4));r.reach('R',r.near('Spine01',(-.42,-.36,.12+.06*math.sin(t*12))),(-1,.2,-.7));r.feel('shout' if int(t*7)%2 else 'talk');b.location=(.36,-.1,2.0+.02*math.sin(t*6));pop(b,t,.45,s=.88);q=ease(t/d);cam(mix((.3,-3.7,1.5),(.08,-3.3,1.6),q),(.06,0,1.58),28,shake=.012,t=t,f=5)
    return fr
def s_spanish(d):
    R=old('S');p=tall();b=bubble('#f0762a','curl',1)
    def fr(t): bounce(R,t,.05);p.at(.24,0,166).pose('talk',t*1.3,look=(-4,-2));a=p.near('Spine01',(-.40,-.38,.10+.07*math.sin(t*11)));p.reach('R',a,(1,-.2,-.7));p.feel('shout' if int(t*7)%2 else 'angry');b.rotation_euler=(0,0,math.pi);b.location=(-.38,.1,2.20+.02*math.sin(t*6));pop(b,t,.60,s=.88);q=ease(t/d);cam(mix((-.35,3.9,1.6),(-.08,3.5,1.7),q),(-.05,0,1.70),28,shake=.012,t=t,f=5)
    return fr
def s_shout(d):
    R=old();r=ref66();p=tall();A=[bubble('#2f6fe0','zig',1),bubble('#f0762a','curl',-1),bubble('#2f6fe0','zig',1),bubble('#f0762a','curl',-1)]
    def fr(t):
        bounce(R,t,.05);j=.03*math.sin(t*14);r.at(-.46+j,0,74).pose('talk',t*1.5,look=(0,14),lean=6);p.at(.48+j,0,-74).pose('talk',t*1.5+1,look=(0,-14),lean=6);k=int(t*6)%2;r.feel('shout' if k else 'angry');p.feel('angry' if k else 'shout');r.reach('R',Vector((-.62,-.44,1.52+.09*math.sin(t*13))),(-.6,-.3,-.8));p.reach('L',Vector((.82,-.44,1.62-.09*math.sin(t*13))),(.6,-.3,-.8))
        for i,b in enumerate(A): b.location=((-.40,.42,-.36,.40)[i],(-.05,-.10,.25,.2)[i],(2.02,2.30,2.72,2.98)[i]+.02*math.sin(t*7+i));pop(b,t,(.12,.45,.85,1.15)[i],s=.80)
        q=ease(t/d);cam(mix((.4,-4.9,1.75),(-.15,-4.5,1.85),q),(0,0,1.85),28,shake=.015,t=t,f=6)
    return fr
def s_home(d):
    dusk((-1,));c=Car();k=ken()
    def fr(t): y=5.0-3.3*t;c.at(0,y,.012*math.sin(t*20));drive(k,0,y,t);k.feel('worry');cam((4.6,y-2.2,1.5),(0,y+1.55,1.12),27,shake=.012,t=t,f=8)
    return fr
def s_stop(d):
    dusk();c=Car();k=ken();L=Lights((.86,-.9,0),-8)
    def fr(t): y=1.7*(1-out(rng(t,0,.6)));c.at(-.25,y);L.at(2 if t<.22 else 1);drive(k,-.25,y,t,look=(10,6));k.feel('oh' if t>.5 else 'flat');cam((.15,-5.2,1.35),(.12,0,1.62),27,shake=.01,t=t,f=8,focus=(.2,0,1.5))
    return fr
def s_yellow(d):
    dusk();L=Lights((0,0,0),0);k=card(YL)
    def fr(t): L.at(1);u=ease(rng(t,.50,.85));k.scale=(max(.01,u*1.5),)*3;k.location=(0,-.16-.45*u,mix(2.55,2.50,u));k.rotation_euler=(0,.10*u+.02*math.sin(t*5),(1-u)*3.14);show(k,t>.5);q=ease(t/d);cam(mix((.35,-2.5,2.25),(.08,-2.0,2.40),q),(0,0,2.52),30,shake=.008,t=t,f=6,focus=(0,-.3,2.5))
    return fr
def s_red(d):
    dusk();L=Lights((0,0,0),0);k=card(RD)
    def fr(t): L.at(0);u=ease(rng(t,.42,.72));k.scale=(max(.01,u*1.6),)*3;k.location=(0,-.16-.45*u,mix(2.86,2.56,u));k.rotation_euler=(0,-.10*u+.02*math.sin(t*5),(1-u)*3.14);show(k,t>.42);q=ease(t/d);cam(mix((-.35,-2.4,2.35),(-.05,-1.95,2.48),q),(0,0,2.60),30,shake=.008,t=t,f=6,focus=(0,-.3,2.6))
    return fr
def s_idea(d):
    dusk();c=Car();k=ken();light('POINT',(-.30,1.25,1.42),e=7,c=RD,size=.5,shadow=False);A=[card(YL),card(RD)]
    def fr(t):
        c.at(0,0);u=out(rng(t,.05,.35));drive(k,0,0,t);k.reach('L',Vector((-.22,1.56,1.05)).lerp(Vector((-.02,1.30,1.17)),u),(1,.2,-.6));k.reach('R',Vector((-.50,1.56,1.05)).lerp(Vector((-.70,1.30,1.17)),u),(-1,.2,-.6))
        for o,s in zip(A,('Left','Right')): o.location=k.joint(s+'Hand')+Vector((0,-.05,.17));o.rotation_euler=(0,.12 if s=='Left' else -.12,0);show(o,t>.08)
        k.feel('grin');q=ease(t/d);cam(mix((-.2,-1.5,1.45),(-.32,-1.0,1.42),q),(-.36,1.7,1.27),30,shake=.008,t=t,f=5,focus=(-.36,1.8,1.3))
    return fr
def s_next(d):
    R=mex();r=ref70(0);b=Ball('ball_classic')
    def fr(t): bounce(R,t,.18,2.2);y=33-1.4*t;r.at(0,y,0).pose('walk',t,inplace=True);r.feel('smug');p=r.near('Spine01',(-.27,-.12,-.22));b.at(p);r.reach('R',p+Vector((-.06,.0,-.11)),(-1,.3,-.3));cam(mix((1.2,28.2,.9),(.5,27.6,1.2),ease(t/d)),(0,33,1.75),27,shake=.015,t=t,f=10,focus=(0,y,1.3))
    return fr
def s_every(d):
    R=mex();M_=[ref70(i) for i in range(3)];A=[(card(YL),card(RD)) for _ in M_]
    def fr(t):
        bounce(R,t,.12,2.)
        for i,m in enumerate(M_):
            x,y=((0,0),(-.92,1.1),(.95,1.2))[i];m.at(x,y,(0,12,-12)[i]).pose('idle_relaxed',t+i*.5);u=out(rng(t,.12+i*.22,.42+i*.22))
            for s,g,o in(('L',1,A[i][0]),('R',-1,A[i][1])): m.reach(s,m.joint(('Left' if g>0 else 'Right')+'Hand').lerp(m.near('Head',(g*.33,-.18,.10)),u),(g,.2,-.6));o.location=m.joint(('Left' if g>0 else 'Right')+'Hand')+Vector((0,-.05,.19));o.rotation_euler=(0,g*.10,0);show(o,u>.2)
            m.feel(('grin','happy','smug')[i])
        q=ease(t/d);cam(mix((.3,-4.3,1.6),(0,-3.8,1.65),q),(0,0,1.42),28,shake=.012,t=t,f=6,focus=(0,0,1.5))
    return fr
def s_pocket(d):
    R=mex();r=ref70(0);A=[card(YL),card(RD)];pk=box((.13,.012,.12),mat('#2a2c35',.8,key='pk'));fl=box((.135,.014,.018),mat('#ffffff',.8,key='pkw'))
    def fr(t):
        bounce(R,t,.08,2.);r.at(0,0,0).pose('idle_relaxed',t,look=(0,mix(-14,0,ease(rng(t,.5,.8)))));P=lambda a,b,c: r.near('Spine01',(a,b,c));u=ease(rng(t,.12,.50));r.on(pk,'Spine01',(.095,-.165,.20));r.on(fl,'Spine01',(.095,-.168,.255))
        for i,o in enumerate(A): r.on(o,'Spine01',(.085+.03*i,-.150+.006*i-.10*(1-u),mix(.54,.275,u)));o.scale=(.45,)*3
        w=ease(rng(t,.62,.85));r.reach('R',P(.05,-.24-.02*abs(math.sin(t*8))*(t>.9),mix(mix(.38,.15,u),.17,w)),(-1,.1,-.7));r.feel('think' if t<.6 else 'smug');q=ease(t/d);cam(mix((.25,-2.15,1.45),(.05,-2.45,1.40),q),mix((.03,0,1.36),(0,0,1.32),q),29,shake=.01,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#8ab4ff','#1c48b8',.85);cyc('#2257d6');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),170,'#ffe0d8',1.4,shadow=False);k=ken();L=Lights((.56,.25,-.80),-10,.78);L.at(0);A=[card(YL),card(RD)];k.at(-.20,0,6).pose('idle_relaxed',.3)
    for s,g,o in(('L',1,A[0]),('R',-1,A[1])): k.reach(s,k.near('Head',(g*.27,-.24,-.13)),(g,.2,-.8));o.location=k.joint(('Left' if g>0 else 'Right')+'Hand')+Vector((0,-.05,.18));o.rotation_euler=(0,g*.12,0)
    k.feel('grin');cam((.03,-3.8,1.40),(.05,0,1.52),35,f=6,focus=(0,-.1,1.4))
def shots(T,word):
    w=word;end=T['l8']['e']+1.35
    C=[('man',s_man,0),('lamp',s_lamp,w('l1','at')-.04),('sent',s_sent,w('l2','A')-.10),('wide',s_wide,w('l2','at')-.05),('wont',s_wont,w('l2','But')-.10),('german',s_german,w('l3','The')-.08),('spanish',s_spanish,w('l3','And')-.10),('shout',s_shout,w('l4','So')-.10),('home',s_home,w('l5','On')-.12),('stop',s_stop,w('l5','stopped')-.04),('yellow',s_yellow,w('l6','Yellow')-.08),('red',s_red,w('l7','Red')-.08),('idea',s_idea,w('l7',"You're")-.06),('next',s_next,w('l8','And')-.10),('every',s_every,w('l8','every')-.06),('pocket',s_pocket,w('l8','in')-.10)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
