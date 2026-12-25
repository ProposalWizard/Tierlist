# 016 · The corner nobody wanted to take (a pig's head on the pitch, November 2002). Words in e016_pig.json.
from sets import *
from mathutils import Euler
WHT=dict(shirt='#f6f6f4',trim='#2b2f6b',shorts='#f6f6f4',socks='#f6f6f4',boots='#17181b',ink='#2b2f6b',chest_ink='#2b2f6b')
BAR=dict(shirt='#a3173f',second='#1b3a8c',pattern='stripes:.085',trim='#ffcf3a',shorts='#1b3a8c',socks='#1b3a8c',boots='#17181b',ink='#ffcf3a')
REF=dict(shirt='#ffd21c',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#17181b',chest=None)
SK='#dfae86';HR='#1c1412';CX,CY=34.,52.5
def hero(kit,n=10,**k): return Man('toon-p2',skin=SK,hair=HR,**{**kit,'number':n,**k})
def fan(i,**k): b,s,h=[('toon-p6','#e8b78f','#2a1a12'),('toon-p5','#f0c6a0','#4a2f1c'),('toon-p3','#d9a47a','#17110f'),('toon-p1','#c98e62','#17110f')][i%4];return Man(b,skin=s,hair=h,**{**BAR,'chest':None,**k})
def night():
    sky('#24386e','#0a1130',1.);light('SUN',(-6,-13,8),(0,0,0),2.7,'#fbf6ea',angle=.05);light('SUN',(5,-12,4),(0,0,0),.7,'#ffe9d0',shadow=False);light('SUN',(9,10,9),(0,0,0),1.5,'#9fc0ff',shadow=False);pitch('pitch')
CR=('crowd_red_0','crowd_blue_0','crowd_red_1','crowd_blue_1')
def corner(rows=8,flag=True):
    """the corner at night, with the stand right behind it"""
    night();R=terrace(CX-14,CX+14,CY+3.6,rows,crowd=CR,z0=1.0,c='#3b4256',each=14.);box((30,.12,.95),mat('#8c1638',.5,glow=.25,key='brd'),(CX,CY+3.0,.48));box((30,.13,.16),mat('#ffcf3a',.5,glow=.3,key='brd2'),(CX,CY+2.99,.86))
    for x in(-5,4.5):
        for i in range(3):
            for j in range(3): cyl(.42,.2,flat('#fffbe8',1.8),(CX+x+i*1.0,CY+15,9.6+j),(90,0,0),seg=14)
    F=None
    if flag:
        cyl(.022,1.6,mat('#f4f4f2',.5,key='pole'),(CX,CY,.8),seg=10);F=D.objects.new('fl',None);kib.S.collection.objects.link(F);F.location=(CX,CY,1.42);m=mat('#ffcf3a',.8,glow=.15,key='flg');box((.42,.012,.30),m,(.22,0,0),parent=F)
    return R,F
def flap(F,t): F.rotation_euler=(.05*math.sin(t*7),0,math.radians(-14+11*math.sin(t*6)))
def pig(s=1.):
    """a clean cartoon pig's head, all round shapes, looking to -y. its handle sits on the ground"""
    r=D.objects.new('pig',None);kib.S.collection.objects.link(r);P=mat('#ff9fb8',.55,spec=.3,rim=.3,key='pig');Q=mat('#f77f9f',.5,spec=.3,key='pig2');K=mat('#5b2233',.6,key='pig3');z=.215
    sph(.235,P,(0,0,z),(1.,.94,.92),24,r);sph(.105,Q,(0,-.215,z-.035),(1.05,.55,.82),18,r);[sph(.021,K,(q*.042,-.274,z-.03),(.8,.4,1.25),10,r) for q in(-1,1)]
    for q in(-1,1):
        e=sph(.095,P,(q*.155,-.02,z+.20),(.80,.34,1.15),14,r);e.rotation_euler=(.35,q*.55,0);i=sph(.062,Q,(q*.158,-.053,z+.205),(.75,.25,1.1),12,r);i.rotation_euler=(.35,q*.55,0);sph(.045,mat('#ff7a98',.8,key='pig4'),(q*.150,-.158,z-.045),(1,.35,.75),10,r)
        tube([(q*.095+.043*math.cos(a),-.2135+.02*abs(math.cos(a)),z+.052+.036*math.sin(a)) for a in [k/8*3.1416 for k in range(9)]],.0095,K).parent=r
    tube([(.085*math.sin(a),-.195-.020*math.cos(a),z-.112-.028*math.cos(a)) for a in [(-1+k/5)*1.15 for k in range(11)]],.0085,K).parent=r;r.scale=(s,)*3;return r
def coin(s=1.):
    r=D.objects.new('coin',None);kib.S.collection.objects.link(r);cyl(.045*s,.012*s,mat('#ffc93a',.25,.75,glow=.25,key='gold'),(0,0,0),seg=22,parent=r);cyl(.032*s,.015*s,mat('#ffe08a',.3,.6,glow=.2,key='gold2'),(0,0,0),seg=20,parent=r);return r
def lighter(c='#ff3b30',s=1.):
    r=D.objects.new('lit',None);kib.S.collection.objects.link(r);box((.036*s,.020*s,.092*s),mat(c,.25,spec=.6,glow=.12,key='lt'+c),(0,0,0),bev=.004,parent=r);box((.034*s,.019*s,.024*s),mat('#d7dbe2',.25,.8,key='ltm'),(0,0,.058*s),parent=r);box((.015*s,.017*s,.012*s),mat('#22252c',.5,key='ltb'),(.008*s,0,.075*s),parent=r);return r
def bottle(s=1.):
    r=D.objects.new('bot',None);kib.S.collection.objects.link(r);g=mat('#b8651b',.12,spec=.8,glow=.12,key='whi');cyl(.045*s,.19*s,g,(0,0,0),parent=r);cyl(.045*s,.05*s,g,(0,0,.12*s),r2=.017*s,parent=r);cyl(.017*s,.07*s,g,(0,0,.18*s),parent=r);cyl(.020*s,.028*s,mat('#1b1d22',.4,key='cap'),(0,0,.225*s),parent=r);cyl(.0462*s,.10*s,mat('#f3e6c4',.8,key='lab'),(0,0,-.01*s),parent=r);cyl(.0466*s,.025*s,mat('#8c1d24',.7,key='lab2'),(0,0,.0),parent=r);return r
def grab(m,t,k=1.):
    """both hands on top of his head, the face stays free"""
    for sd,n,g in(('L','LeftHand',1),('R','RightHand',-1)): m.reach(sd,m.joint(n).lerp(m.near('Head',(g*.20,.06,.13)),k),(g*1.,.1,-.05))
def bowl(rows=8,y=54.4):
    """a stand on the far side, with a board in front"""
    R=terrace(-14,14,y+.8,rows,crowd=CR,z0=1.0,c='#3b4256',each=14.);box((30,.12,.95),mat('#8c1638',.5,glow=.25,key='brd'),(0,y,.48));box((30,.13,.16),mat('#ffcf3a',.5,glow=.3,key='brd2'),(0,y-.01,.86));return R
class Fly:
    """a thrown thing: from a to b in dur seconds, h high, then two small bounces and it lies still"""
    def __init__(s,o,a,b,t0,dur=.8,h=.8,rest=.02,turn=(1,.3,.2),flat_=(0,0,0),w=11,slide=.3): s.o,s.a,s.b,s.t0,s.d,s.h,s.r,s.ax,s.f,s.w=o,Vector(a),Vector(b),t0,dur,h,rest,Vector(turn).normalized(),Euler(flat_).to_quaternion(),w;v=(s.b-s.a);v.z=0;s.sl=v.normalized()*slide;o.rotation_mode='QUATERNION'
    def at(s,t):
        u=(t-s.t0)/s.d;show(s.o,u>0)
        if u<=0: return
        if u<1: p=arc(s.a,s.b,s.h,u);s.o.rotation_quaternion=s.f@Quaternion(s.ax,(1-u)*s.d*s.w)
        else:
            w=t-s.t0-s.d;k=1-math.exp(-w*5);p=s.b+s.sl*k;z=.16*abs(math.sin(w*9))*math.exp(-w*5.5);p.z=s.b.z+z;s.o.rotation_quaternion=s.f@Quaternion(s.ax,.9*math.sin(w*9)*math.exp(-w*6))
        s.o.location=p
def rain(n,seed,x=(-1.0,1.0),y=(-1.3,.5),t=(-.8,1.6),big=1.25):
    g=random.Random(seed);L=[]
    for i in range(n):
        k=i%4;o=coin(big) if k in(0,2) else lighter(['#ff3b30','#2fb8ff','#38d66b'][i//4%3],big) if k==1 else (bottle(1.1) if i%8==3 else coin(big));lie=(0,0,g.uniform(0,3)) if k in(0,2) or i%8==7 else (1.5708,0,g.uniform(0,3))
        L.append(Fly(o,(CX+g.uniform(-2.2,2.2),CY+g.uniform(4.2,6),g.uniform(2.4,3.6)),(CX+g.uniform(*x),CY+g.uniform(*y),.03 if k!=3 else .05),g.uniform(*t),g.uniform(.7,1.),g.uniform(.3,1.),turn=(g.uniform(-1,1),g.uniform(-1,1),.2),flat_=lie))
    return L
def fists(m,t,i=0,a=.0):
    """both fists shaken over his head"""
    for sd,g in(('L',1),('R',-1)): m.reach(sd,m.near('Head',(g*(.34+.03*math.sin(t*9+i)),-.16,.30+.10*math.sin(t*11+i*2+g))),(g*1.,.2,-.4))
def rage(W_,t,y=3.9,X=(-1.15,1.2,.1),z=.42):
    for i,m in enumerate(W_): m.at(CX+X[i],CY+y,(10,-10,0)[i],z+.05*abs(math.sin(t*8+i))).pose('idle',t+i,curl=1.,look=(-16,0));fists(m,t,i);m.feel(('shout','angry','shout')[i])
def shield(m,t,k,sd='R'):
    g=-1 if sd=='R' else 1;m.reach(sd,m.joint('RightHand' if g<0 else 'LeftHand').lerp(m.near('Head',(g*.16,-.30,.20)),k),(g*1.,-.1,-.5))
# ------------------------------------------------------------------ shots
def s_hook(d):
    R,F=corner();a=hero(WHT);W_=[fan(0),fan(1)];b=Ball('ball_classic');L=rain(14,4);p=pig(1.15);pf=Fly(p,(CX+1.35,CY+4.4,2.7),(CX+.10,CY-1.0,1.72),-.25,d+.25,.35,turn=(.12,1,.08),w=6.2)
    def fr(t):
        bounce(R,t,.12,2.4);flap(F,t);rage(W_,t);a.at(CX-.55,CY-.25,mix(4,-8,ease(t/d))).pose('idle',t,look=(mix(-20,-4,ease(rng(t,.3,.8))),0),lean=5);j=ease(rng(t,.25,.6));a.reach('R',a.joint('RightHand').lerp(a.near('Head',(-.30,-.18,.24)),j),(-1,.1,-.5));a.reach('L',a.joint('LeftHand').lerp(a.near('Head',(.40,-.12,.02)),j),(1,.1,-.6));a.feel('worry' if t<.5 else 'shock');b.at((CX-.12,CY-.75,.11),(1,0,0,.4))
        for o in L: o.at(t)
        pf.at(t);q=ease(t/d);cam(mix((CX-.15,CY-4.6,1.25),(CX-.10,CY-4.0,1.40),q),mix((CX-.18,CY,1.12),(CX-.12,CY,1.20),q),27,shake=.02,t=t,f=5,focus=(CX-.5,CY-.3,1.4))
    return fr
def s_land(d):
    R,F=corner();a=hero(WHT);W_=[fan(2),fan(3)];p=pig(1.2);pf=Fly(p,(CX+.14,CY-1.0,1.70),(CX+.12,CY-1.2,0),-.01,.84,.55,turn=(.05,1,.05),w=7.48,slide=.22,flat_=(0,0,-.06));L=rain(7,9,t=(-.6,1.5));b=Ball('ball_classic');blades(CX,CY-2,1.6,9000)
    def fr(t):
        bounce(R,t,.12,2.4);flap(F,t);rage(W_,t);a.at(CX-.62,CY-.1,-14).pose('idle',t,look=(0,16*ease(rng(t,.5,.85))),lean=8);grab(a,t,ease(rng(t,.85,1.15)));a.feel('oh' if t<.6 else 'shock');b.at((CX-.72,CY-1.0,.11),(1,0,0,.4))
        for o in L: o.at(t)
        pf.at(t);w=t-.83;hit=.05*math.exp(-w*7) if w>0 else 0;q=ease(t/d);cam(mix((CX-.05,CY-4.4,.75),(CX-.0,CY-3.75,.62),q),mix((CX-.16,CY-.6,.86),(CX-.14,CY-.8,.58),q),25,shake=.012+hit,t=t*2,f=7,focus=(CX,CY-1.2,.6))
    return fr
def s_hero(d):
    sky('#bfe6ff','#2f86de',.95);light('SUN',(-5,-13,8),(0,0,0),3.0,'#fff0d0',angle=.05);light('SUN',(9,8,8),(0,0,0),.9,'#ffd9a0',shadow=False);pitch('pitch');R=bowl();a=hero(BAR,7);W_=[fan(0,number=4,chest='KNOWITBALL'),fan(3,number=9,chest='KNOWITBALL')];g=random.Random(3);CF=[(box((.09,.012,.06),flat(g.choice(['#ffcf3a','#e0355f','#3f6be0']),1.),(0,0,0)),g.uniform(-1.8,1.8),g.uniform(-1.6,3),g.uniform(0,4),g.uniform(.6,1.2)) for _ in range(55)]
    def fr(t):
        bounce(R,t,.2,2.2);y=52.;a.at(0,y,4*math.sin(t*2),.04*abs(math.sin(t*6))).pose('idle',t,look=(-14+6*math.sin(t*3),-4),curl=.1)
        for sd,s_ in(('L',1),('R',-1)): a.reach(sd,a.near('Head',(s_*(.56+.02*math.sin(t*8)),-.02,.34+.03*math.sin(t*8))),(s_*1.,.1,-.3))
        a.feel('laugh')
        for i,m in enumerate(W_): m.at((-1.0,1.0)[i],y+1.1,(-14,14)[i]).pose(('applause','celebrate_fist')[i],(t+i*.5)%2,loop=False,inplace=True);m.feel(('grin','laugh')[i])
        for o,x,yy,z,v in CF: o.location=(x+.2*math.sin(t*2+z),y+yy,(z-t*v)%4);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam(mix((.5,y-4.6,.95),(.05,y-3.7,1.25),q),mix((0,y,1.25),(0,y,1.42),q),27,shake=.012,t=t,f=5,focus=(0,y,1.5))
    return fr
def s_swap(d,at=1.0):
    lab();a=hero(BAR,7);b=hero(WHT);W_=[fan(0),fan(1)]
    def fr(t):
        k=rng(t,at-.45,at+.35);an=360*ease(k);on=t>=at-.05
        for m,v in((a,not on),(b,on)):
            m.at(0,0,an,.10*math.sin(3.1416*k)).pose('idle',t,look=(-16,0));m.see(v);m.feel('happy' if not on else 'smug')
            if on:
                for sd,g in(('L',1),('R',-1)): m.reach(sd,m.joint('LeftHand' if g>0 else 'RightHand').lerp(m.near('Spine02',(g*.17,.02,.02)),ease(rng(t,at+.3,at+.55))),(g*1.,.3,0))
        for i,m in enumerate(W_):
            g=(-1,1)[i];m.at(g*.74,.85,-g*14).pose('applause' if not on else 'idle',t+i,look=(-14 if on else 0,0))
            if on: grab(m,t,ease(rng(t,at+.1,at+.35)))
            m.feel('grin' if not on else 'shock')
        q=ease(t/d);cam(mix((-.35,-3.8,1.38),(.15,-3.3,1.5),q),mix((0,.2,1.10),(0,.2,1.22),q),27,f=9)
    return fr
def s_walk(d):
    R,F=corner(10);a=hero(WHT);W_=[fan(0),fan(1),fan(2)];b=Ball('ball_classic');b.at((CX-.35,CY-.35,.11),(1,0,0,.4));L=rain(8,21,t=(-.2,d-.5))
    def fr(t):
        bounce(R,t,.14,2.4);flap(F,t);rage(W_,t,3.9,(-1.0,1.05,.05));y=CY-4.6+t*1.25;a.at(CX-.35,y,180).pose('walk',t)
        for o in L: o.at(t)
        cam((CX+.55,y-3.0,mix(1.75,1.6,t/d)),(CX-.05,y+2.4,1.35),27,shake=.018,t=t,f=6,focus=(CX-.35,y+.6,1.4))
    return fr
def s_throw(d):
    night();R=terrace(CX-14,CX+14,CY+4.4,8,crowd=CR,z0=1.2,c='#3b4256',each=14.);box((30,.12,.95),mat('#8c1638',.5,glow=.25,key='brd'),(CX,CY+3.0,.48));W_=[fan(0),fan(2),fan(1)];O=[coin(2.),bottle(1.),lighter('#2fb8ff',1.8)]
    def fr(t):
        bounce(R,t,.14,2.4)
        for i,m in enumerate(W_):
            t0=(.12,.55,.34)[i];k=ease(rng(t,t0,t0+.16));m.at(CX+(-.82,.02,.86)[i],CY+(3.9,3.7,3.9)[i],(8,0,-8)[i],.42).pose('idle',t+i,lean=mix(-6,12,k),curl=.8,look=(-16,0));H=m.near('Head',tuple(mix((-.30,.16,.30),(-.46,-.42,.10),k)));m.reach('R',H,(-1,.2,-.2));m.reach('L',m.near('Spine01',(.42,-.36,.22)),(1,.2,-.4));m.feel(('angry','shout','angry')[i]);u=(t-t0-.10)/.62;P=m.joint('RightHand')+Vector((0,-.03,.09));o=O[i];o.rotation_mode='QUATERNION'
            if u<=0: o.location=P;show(o,True);o.rotation_quaternion=Quaternion((1,0,0),.3)
            else: o.location=arc((CX+(-1.1,-.18,.60)[i],CY+3.2,2.25),(CX+(-.55,.25,.65)[i],CY-1.8,1.2),.25,min(1.2,u));o.rotation_quaternion=Quaternion((1,.2,.1),u*7);show(o,u<1.2)
        q=ease(t/d);cam(mix((CX-.15,CY-.5,1.55),(CX+.05,CY+.0,1.62),q),mix((CX,CY+3.8,1.86),(CX,CY+3.8,1.92),q),25,shake=.022,t=t,f=7,focus=(CX,CY+3.6,1.8))
    return fr
def _drop(d,kind):
    """by his boots: things land in the grass"""
    R,F=corner(5);a=hero(WHT);b=Ball('ball_classic');blades(CX-.1,CY-1.,1.3,11000);g=random.Random({'coin':1,'lit':2,'bot':3}[kind]);L=[]
    if kind=='bot': L=[Fly(bottle(1.75),(CX+.7,CY+3.2,2.3),(CX+.05,CY-1.15,.085),-.12,.5,.35,turn=(1,.1,.1),flat_=(1.5708,0,1.15),w=12,slide=.16)]
    n={'coin':13,'lit':7,'bot':0}[kind];C_=['#ff3b30','#2fb8ff','#38d66b','#ffd21c','#ff7ad1']
    for i in range(n): L.append(Fly(coin(1.7) if kind=='coin' else lighter(C_[i%5],1.9),(CX+g.uniform(-.8,.9),CY+2.6,g.uniform(1.8,2.6)),(CX-.05+g.uniform(-.42,.42),CY-1.15+g.uniform(-.42,.42),.03),g.uniform(-.5,.25) if i else -.3,.5,.3,turn=(g.uniform(.4,1),g.uniform(-1,1),.2),flat_=(g.uniform(.1,.35),0,g.uniform(0,3)) if kind=='coin' else (1.5708,0,g.uniform(0,3)),w=13,slide=.1))
    if kind!='coin':
        for i in range(6): L.append(Fly(coin(1.7),(CX,CY+3,2),(CX-.05+g.uniform(-.5,.5),CY-1.0+g.uniform(-.4,.5),.03),-3,.5,.3,flat_=(.2,0,i)))
    X=dict(coin=((-.35,-2.6,.42),(-.15,-2.45,.38)),lit=((.35,-2.55,.46),(.2,-2.4,.42)),bot=((-.12,-2.75,.40),(-.02,-2.5,.36)))[kind]
    def fr(t):
        bounce(R,t,.1,2.4);flap(F,t);a.at(CX-.30,CY-.25,-6).pose('idle',t+{'coin':0,'lit':.6,'bot':1.2}[kind],look=(0,20));a.feel('worry');b.at((CX+.42,CY-.62,.11),(1,0,0,.4));[o.at(t) for o in L];q=ease(t/d);p=mix(X[0],X[1],q);cam((CX+p[0],CY+p[1],p[2]),(CX+.0,CY-.8,.29),27,shake=.012,t=t,f=5,focus=(CX,CY-1.1,.05))
    return fr
def s_coins(d): return _drop(d,'coin')
def s_lits(d): return _drop(d,'lit')
def s_bott(d): return _drop(d,'bot')
def s_that(d):
    R,F=corner(6);a=hero(WHT);p=pig(1.25);p.location=(CX+.10,CY-1.35,0);blades(CX,CY-1.6,1.5,12000);C_=[coin(1.4) for _ in range(5)]
    for i,o in enumerate(C_): o.location=(CX+(-.5,.45,-.3,.6,-.62)[i],CY-1.4+(-.1,-.25,.25,.2,.35)[i],.03);o.rotation_euler=(.25,.1,i)
    def fr(t):
        bounce(R,t,.08,2.0);flap(F,t);k=ease(rng(t,.0,.5));a.at(CX-.42,CY-.35,-12).pose('idle',t,look=(2,mix(2,9,k)),lean=mix(5,10,k));a.feel('oh' if t<.35 else 'shock')
        for sd,g in(('L',1),('R',-1)): a.reach(sd,a.near('Spine02',(g*.24,-.10,-.20)),(g*1.,.5,.1))
        w=t;z=.05*abs(math.sin(w*8))*math.exp(-w*4);p.location.z=z;p.rotation_euler=(0,.10*math.sin(t*8)*math.exp(-t*3),math.radians(-4));q=ease(t/d);cam(mix((CX-.20,CY-3.9,.50),(CX-.08,CY-3.45,.42),q),mix((CX-.12,CY-.9,.70),(CX-.10,CY-.9,.56),q),26,shake=.008,t=t,f=6,focus=(CX,CY-1.2,.4))
    return fr
def s_ref(d):
    night();R=bowl();r=Man('toon-p3',skin='#dba67c',hair='#17110f',number=None,**REF);W_=[hero(WHT),fan(0,number=5,chest='KNOWITBALL')];wh=sph(.018,mat('#e9ecf2',.2,.6,key='whs'))
    def fr(t):
        bounce(R,t,.1,2.4);y=49.;r.at(0,y,3).pose('idle',t,look=(-16,-2));b=t<.75
        if b: r.reach('R',r.near('Head',(-.05,-.25,-.05)),(-1,.1,-1));r.reach('L',r.near('Head',(.34,-.12,.42)),(1,.2,-.2))
        else:
            s_=math.sin((t-.75)*8.5);[r.reach(sd,r.near('Head',(g*(.30-.24*s_),-.20-(.05 if g>0 else 0),.33)),(g*1.,.1,-.3)) for sd,g in(('L',1),('R',-1))]
        show(wh,b);wh.location=r.near('Head',(0,-.21,.045));r.feel('angry' if b else 'shout')
        for i,m in enumerate(W_): m.at((-.95,.95)[i],y+1.5,(20,-20)[i]).pose('idle_talk' if i else 'idle',t+i,look=((0,-14)[i],0));m.feel('worry')
        q=ease(t/d);cam(mix((-.45,y-3.9,1.2),(.1,y-3.3,1.42),q),mix((0,y,1.42),(0,y,1.58),q),27,shake=.012,t=t,f=4,focus=(0,y,1.5))
    return fr
def s_off(d):
    night();R=bowl();r=Man('toon-p3',skin='#dba67c',hair='#17110f',**REF);A=[hero(WHT),fan(3,number=9,chest='KNOWITBALL'),Man('toon-p6',skin='#e8b78f',hair='#3a2416',number=6,**WHT)]
    def fr(t):
        bounce(R,t,.1,2.4);y0=48.
        for i,m in enumerate(A): m.at((-.62,.55,1.35)[i],y0+(.2,.9,2.5)[i]-t*1.15,(-5,4,8)[i]).pose('slump_walk' if i==1 else 'walk',t+i*.37,look=((-12,14,0)[i],-4));m.feel(('worry','sad','worry')[i])
        r.at(-.04,y0+2.5-t*1.0,0).pose('walk',t);s_=math.sin(t*7);r.reach('L',r.near('Head',(.42+.16*s_,-.30,.30)),(1,.1,-.3));r.reach('R',r.near('Head',(-.42+.16*s_,-.30,.30)),(-1,.1,-.3));r.feel('shout');q=ease(t/d);cam(mix((.35,y0-4.6,1.35),(.1,y0-5.0,1.5),q),(-.02,y0+.5-t*.7,1.18),27,shake=.015,t=t,f=6)
    return fr
def dome(r=.30):
    """a silver lid with a round handle; its handle point is the rim"""
    g=D.objects.new('dome',None);kib.S.collection.objects.link(g);m=mat('#dfe5ee',.16,.55,glow=.10,spec=.9,rim=.5,key='silver');n=36;P=[(math.cos(a),math.sin(a)) for a in [k/10*1.5708 for k in range(11)]];v=[(math.cos(k/n*6.2832)*c*r,math.sin(k/n*6.2832)*c*r,s_*r*1.02) for c,s_ in P for k in range(n)];f=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(10) for k in range(n)];obj(mesh(v,f),m,parent=g,smooth=True);c=tube([(math.cos(k/36*6.2832)*r*1.02,math.sin(k/36*6.2832)*r*1.02,.008) for k in range(36)],.013,m,True);c.parent=g;cyl(.012,.05,m,(0,0,r*1.02+.02),parent=g);sph(.03,m,(0,0,r*1.02+.055),parent=g);return g
def knife():
    g=D.objects.new('kn',None);kib.S.collection.objects.link(g);s_=mat('#e6ebf2',.18,.6,glow=.12,spec=.9,key='stl');box((.12,.016,.022),s_,(0,0,0),bev=.004,parent=g);box((.15,.006,.032),s_,(.13,0,0),bev=.002,parent=g);return g
def fork():
    g=D.objects.new('fo',None);kib.S.collection.objects.link(g);s_=mat('#e6ebf2',.18,.6,glow=.12,spec=.9,key='stl');box((.18,.010,.016),s_,(.02,0,0),bev=.003,parent=g);box((.022,.008,.062),s_,(.12,0,0),parent=g);[box((.075,.007,.009),s_,(.165,0,k*.0175),parent=g) for k in(-1.5,-.5,.5,1.5)];return g
OLD=dict(shirt='#232a3d',trim='#232a3d',shorts='#232a3d',socks='#232a3d',legs='#232a3d',boots='#17181b',long=True,chest=None)
def table():
    kib.FOG[0]=None;sky('#ffe3b8','#c9702e',.75);cyc('#b5432f');light('AREA',(-2.4,-3.2,3.6),(0,0,1.2),185,'#fff0d8',2.);light('AREA',(2.6,1.2,2.8),(0,0,1.2),130,'#ffd29a',1.4,shadow=False);cl=mat('#fbf7ee',.85,key='clo');box((2.6,.95,.05),cl,(0,-.72,.77),bev=.02);box((2.56,.02,.72),cl,(0,-1.18,.40));cyl(.36,.018,mat('#ffffff',.25,spec=.6,key='pla'),(0,-.74,.806),seg=40);cyl(.27,.02,mat('#e8edf4',.25,spec=.6,key='pla2'),(0,-.74,.808),seg=40)
    for x in(.56,.74): cyl(.022,.26,mat('#f4ecd8',.6,key='cnd'),(x,-.62,.93));sph(.022,flat('#ffd873',1.6),(x,-.62,1.09),(1,1,1.8),10)
def s_dine(d,at=1.85):
    table();a=Man('toon-p2',skin=SK,hair='#4d4643',**OLD);w=Man('toon-mgr2',skin='#c98e62',hair='#17110f',suit='#17181b');p=pig(.74);p.location=(0,-.74,.82);l=dome(.30);l.scale=(1,1,1.40);K_,F_=knife(),fork()
    def fr(t):
        k=ease(rng(t,at,at+.42));a.at(0,.10,0,.29).pose('seated_idle',t,look=(-6,mix(8,2,k)),curl=1.);u=.025*math.sin(t*10)
        a.reach('R',a.near('Spine01',(-.36,-.30,.14+u)),(-1,.2,-.6));a.reach('L',a.near('Spine01',(.36,-.30,.14-u)),(1,.2,-.6));a.hold(K_,'R',(0,0,.02));a.hold(F_,'L',(0,0,.02));a.feel('smug' if t<at+.12 else 'laugh' if t>at+.5 else 'grin')
        L_=Vector((0,-.74,.825)).lerp(Vector((-.50,-.62,1.00)),k);L_.z+=.12*math.sin(3.1416*k);l.location=L_;l.rotation_euler=(0,math.radians(-14*k),0);w.at(-.70,.36,24).pose('idle',t,look=(6,-8));w.reach('L',L_+Vector((-.02,.03,.50)),(.2,.6,-.8));w.feel('happy' if k<.5 else 'oh')
        q=ease(t/d);p.rotation_euler=(0,math.radians(4*math.sin(t*6))*k,0);cam(mix((.40,-3.95,1.95),(.10,-3.25,1.80),q),mix((-.14,-.3,1.06),(-.06,-.3,1.08),q),27,shake=.006,t=t,f=8)
    return fr
def cover():
    kib.FOG[0]=None;sky('#8fb8ff','#1a48b0',.85);cyc('#2264dd');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),190,'#fffaf0',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),120,'#ffffff',1.4,shadow=False);a=hero(WHT);p=pig(1.25);a.at(-.24,.0,6).pose('idle',.3,look=(-6,0))
    for sd,g in(('L',1),('R',-1)): a.reach(sd,a.near('Head',(g*.20,.06,.13)),(g*1.,.1,-.05))
    a.feel('shock');p.location=(.20,-.80,1.00);p.rotation_euler=(.1,.14,-.12);cam((.05,-3.3,1.44),(.05,0,1.60),36,f=7,focus=(-.1,-.3,1.4))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word;sw=s('l3')-.08;di=s('l8')-.08
    C=[('hook',s_hook,0),('land',s_land,w('l1','and')-.05),('hero',s_hero,s('l2')-.1),('swap',s_swap,sw),('walk',s_walk,s('l4')-.1),('throw',s_throw,w('l4','they')-.08),('coins',s_coins,s('l5')-.08),('lits',s_lits,w('l5','Lighters')-.06),('bott',s_bott,w('l5','A')-.06),('that',s_that,s('l6')-.08),('ref',s_ref,s('l7')-.1),('off',s_off,w('l7','and')-.05),('dine',s_dine,di)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
