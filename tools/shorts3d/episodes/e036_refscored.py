# 036 · The referee scored (Dutch fourth tier, June 2019; the rule changed days later).
from sets import *
import sys
REF=dict(skin='#e8b08e',hair='#3a2a20',bald='clean',shirt='#17191e',trim='#36d6e8',shorts='#17191e',socks='#17191e',boots='#17181b',sleeves='#36d6e8',chest=None)
ORG=dict(shirt='#ff7a14',trim='#17181b',shorts='#17181b',socks='#ff7a14',boots='#f4f4f2',ink='#ffffff')
BLU=dict(shirt='#f4f5f7',trim='#2458c9',shorts='#2458c9',socks='#f4f5f7',boots='#17181b',ink='#2458c9')
KO=dict(shirt='#b8e62e',trim='#17181b',shorts='#17181b',socks='#b8e62e',boots='#17181b',long=True,number=1)
P_=[('toon-p2','#e8b592','#c79a55'),('toon-p5','#e3ab88','#3a2517'),('toon-p1','#c98f6a','#1f1510'),('toon-p6','#dca27e','#6b4024'),('toon-d1','#7d4c31','#120e0c')]
def man(i,kit,n): b,s,h=P_[i%5];return Man(b,skin=s,hair=h,**kit,number=n)
def ref(): return Man('toon-p3',**REF)
def keeper(): return Man('toon-p5',skin='#e3ab88',hair='#a8763c',**KO)
def tree(x,y,h=6.,seed=1):
    g=random.Random(seed);cyl(.22,h*.5,mat('#6b4a30',.9,key='trk'),(x,y,h*.25),seg=8)
    for k in range(5): c=g.choice(['#2f8a3c','#3b9c47','#287a35']);sph(h*g.uniform(.20,.28),mat(c,.9,spec=.05,key='tr'+c),(x+g.uniform(-1,1)*h*.16,y+g.uniform(-.5,.5),h*g.uniform(.55,.85)),seg=8)
def field(st='N'):
    """a small village ground: a low stand, trees behind"""
    sky('#dff2ff','#4aa3ea',.95);light('SUN',(-8,-11,14),(0,0,0),3.1,'#fff3d8',angle=.05);light('SUN',(9,8,8),(0,0,0),1.0,'#c4e0ff',shadow=False);pitch('pitch');R=[]
    for s in st:
        R+=stand(s,rows=4,crowd=('crowd_mixed_0','crowd_yellow_0','crowd_mixed_1','crowd_blue_0'),board='#1b6e8f',roof=False);q=1 if s=='N' else -1
        for i in range(13): tree(-30+i*5+(i%3)*.8,q*(67+(i%2)*2.5),8.5+(i*7%4),i+3)
    w=mat('#2b3442',.9,key='bkw')
    for o in list(D.objects):
        if o.type=='MESH' and o.data.materials and o.data.materials[0]==w: D.objects.remove(o)
    return R
def shrug(m,k=1.,wide=.46,z=.0):
    for sd,n,g in(('L','LeftHand',1),('R','RightHand',-1)): m.reach(sd,m.joint(n).lerp(m.near('Spine01',(g*wide,-.24,z)),k),(g*1.,.2,-.8))
def heads(m,k=1.):
    for sd,n,g in(('L','LeftHand',1),('R','RightHand',-1)): m.reach(sd,m.joint(n).lerp(m.near('Head',(g*.19,-.06,.12)),k),(g*1.,-.1,-.2))
def up(m,t,i=0):
    for sd,g in(('L',1),('R',-1)): m.reach(sd,m.near('Spine01',(g*.38,-.18,.66+.07*math.sin(t*11+i+g))),(g*1.,-.1,-.4))
# ---------------------------------------------------------------- the shots
def s_shin(d):
    R=field('S');goal(52.5,1,back=False);n=SoftNet();r=ref();k=keeper();b=Ball('ball_classic');A=[man(0,ORG,4),man(1,BLU,9)];c=.42;hit=.98;P0=Vector((2.6,49.0,.75));P1=Vector((.30,51.2,.34));P2=Vector((-.35,54.35,.95))
    def fr(t):
        bounce(R,t,.06);r.at(.18,50.7,180).pose('idle',t,look=(0,mix(0,18,ease(rng(t,c-.1,c+.15))) if t<1.1 else 0),plant=True);r.feel('stare' if t<c else 'shock');shrug(r,ease(rng(t,c+.05,c+.35)),.50,.12);k.at(1.55,52.0,-130).pose('idle',t,look=(30*rng(t,c,hit),0));k.feel('shock' if t>c else 'worry')
        for i,m in enumerate(A): m.at((-1.35,1.55)[i],(48.9,48.2)[i],180).pose('idle',t+i);m.feel('shock' if t>c+.1 else 'shout')
        w=t-hit;p=P0.lerp(P1,rng(t,0,c)) if t<c else P1.lerp(P2,rng(t,c,hit)) if w<0 else Vector((P2.x,P2.y,max(.11,P2.z-1.8*max(0,w-.15)**2)));kk=0 if w<0 else .6*out(min(1,w/.14))*math.exp(-max(0,w-.14)*2.2);n.at(P2.x,p.z if w>0 else 1,kk);p.y+=max(0,kk*.9-.05);b.at(p,(1,.3,.1,t*13))
        q=ease(t/d);cam(mix((-.6,57.2,1.15),(-.15,56.7,1.35),q),mix((.12,50.7,1.22),(.12,50.7,1.30),q),32,shake=.012+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=6,focus=(.1,50.7,1.2))
    return fr
def s_oops(d):
    R=field('N');goal(52.5,1);r=ref();A=[man(0,ORG,4),man(3,ORG,6)];b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.12);r.at(0,46,0).pose('idle',t,look=(mix(0,0,1),0));k=ease(rng(t,.05,.3));k2=ease(rng(t,.62,.9));heads(r,k) if t<.62 else (shrug(r,1.) if k2>=1 else heads(r,1-k2));r.feel('shock' if t<.75 else 'worry')
        for i,m in enumerate(A): m.at((-1.05,1.1)[i],(48.6,49.2)[i],(20,-20)[i]).pose('idle',t+i);heads(m,1.);m.feel('shock')
        b.at((.35,53.6,.11));q=ease(t/d);cam(mix((.25,42.7,1.55),(.02,43.4,1.62),q),mix((0,46,1.38),(0,46,1.46),q),29,shake=.012,t=t,f=5)
    return fr
Z_=[(-3.2,34.5),(2.4,38.5),(-2.6,41.6),(3.0,43.6),(-.9,45.4),(2.2,47.6),(-2.2,48.6)]
def s_pin(d):
    R=field('N');goal(52.5,1);A=[man(i,ORG if i%2 else BLU,n) for i,n in((0,9),(1,4),(2,10),(3,6),(4,7))];k=keeper();b=Ball('ball_classic',r=.42);r=ref();T_=Trail([(x,y,.35) for x,y in Z_],.13);L=[0.]
    for i in range(len(Z_)-1): L.append(L[-1]+math.dist(Z_[i],Z_[i+1]))
    def fr(t):
        u=rng(t,.05,d*.95);s_=u*L[-1];i=min(len(Z_)-2,max(j for j in range(len(L)) if L[j]<=s_+1e-6));v=(s_-L[i])/(L[i+1]-L[i]);x,y=mix(Z_[i],Z_[i+1],v);b.at((x,y,.45+.5*math.sin(3.1416*v)),(1,.4,0,t*12));T_.at(u)
        for j,m in enumerate(A): X,Y=Z_[j+1];sg=1 if X>0 else -1;m.root.scale=(1.9,)*3;m.at(X+sg*1.0,Y,-90*sg+180*0).pose('ready_shuffle',t+j*.3,look=(0,14))
        k.root.scale=(1.9,)*3;k.at(-.4+1.0*math.sin(t*5),51.4,0).pose('ready_shuffle',t);r.root.scale=(1.9,)*3;r.at(-.1,43.4+.2*math.sin(t*3),180).pose('ready_shuffle',t);q=ease(t/d);cam(mix((0,22,21),(0,25,22),q),mix((0,42.2,0),(0,42.8,0),q),27,shake=.02,t=t,f=14)
    return fr
def s_swing(d):
    R=field('N');goal(52.5,1);A=[man(0,ORG,4),man(1,BLU,9),man(3,ORG,6)];b=Ball('ball_classic');blades(0,41.3,1.8,8000);K=[.35,.95,1.6]
    def fr(t):
        bounce(R,t,.08)
        for i,m in enumerate(A): m.at((-.95,.95,.02)[i],(43.0,42.9,44.4)[i],(48,-48,4)[i]).pose('mocap_kick_l',min(2.2,max(.75,1.40+(t-K[i])*1.15)),loop=False,inplace=True);m.feel('shout' if abs(t-K[i])<.35 else 'angry' if t<K[i] else 'oh')
        j=[(0,(-.3,42.1,.25)),(.35,(-.15,42.0,.35)),(.95,(.35,41.9,.45)),(1.6,(-.2,42.1,.6)),(2.6,(-1.5,40.6,1.5))]
        for (t0,p0),(t1,p1) in zip(j,j[1:]):
            if t0<=t<=t1: v=(t-t0)/(t1-t0);p=Vector(p0).lerp(Vector(p1),v);p.z+=.5*4*v*(1-v);b.at(p,(1,.4,0,t*14))
        q=ease(t/d);cam(mix((.55,38.3,.75),(-.3,38.6,.95),q),mix((0,43,1.08),(0,43,1.14),q),26,shake=.025,t=t*1.3,f=6)
    return fr
def s_leg(d):
    R=field('N');r=ref();b=Ball('ball_classic');A=[man(0,ORG,4),man(1,BLU,9)];blades(.1,44.6,1.5,9000);c=1.12;P0=Vector((-3.2,42.3,1.3));P1=Vector((-.02,44.55,.36))
    def fr(t):
        bounce(R,t,.06);w=t-c;r.at(.15,45,-8,.0 if w<0 else .16*max(0,math.sin(min(3.1416,w*7)))).pose('idle',t,look=(-26*(1-rng(t,.6,c)),10*rng(t,.5,c)+14*rng(w,0,.2)));r.feel('look_r' if t<.5 else 'stare' if w<0 else 'shock');shrug(r,ease(rng(w,0,.18)),.48,.16)
        p=P0.lerp(P1,rng(t,.15,c)) if w<0 else P1+Vector((3.0*w,1.8*w,1.3*w-2.2*w*w));p.z=max(.11,p.z+(.35*math.sin(3.1416*rng(t,.15,c)) if w<0 else 0));b.at(p,(1,.4,0,t*13))
        for i,m in enumerate(A): m.at((-1.0,1.35)[i],(48.2,48.8)[i],(18,-18)[i]).pose('idle',t+i);m.feel('shock' if w>0 else 'shout')
        q=ease(t/d);cam(mix((-.55,41.3,.62),(-.2,41.6,.80),q),mix((.05,45,.92),(.08,45,1.04),q),27,shake=.012+(.05*math.exp(-w*7) if w>0 else 0),t=t,f=5)
    return fr
def s_in(d):
    R=field('N');goal(52.5,1,back=False);n=SoftNet();k=keeper();r=ref();b=Ball('ball_classic');P1=Vector((.35,47.7,.35));P2=Vector((1.2,54.35,.8));hit=.62;A=[man(3,ORG,6)]
    def fr(t):
        bounce(R,t,.08 if t<hit else .22,2.);r.at(-.42,46.9,168).pose('idle',t,look=(-12,0));shrug(r,1.,.46,.10);k.at(-.7,51.4,0).pose('mocap_dive_left',.25+min(t,1.2)*.9,loop=False,inplace=True);k.feel('shock');A[0].at(1.65,50.2,-60).pose('idle',t);heads(A[0],ease(rng(t,.6,.85)));A[0].feel('shock')
        w=t-hit;p=P1.lerp(P2,rng(t,0,hit)) if w<0 else Vector((P2.x,P2.y,max(.11,P2.z-1.6*max(0,w-.15)**2)));kk=0 if w<0 else .65*out(min(1,w/.13))*math.exp(-max(0,w-.13)*2.2);n.at(P2.x,p.z if w>0 else .8,kk);p.y+=max(0,kk*.9-.05);b.at(p,(1,.2,0,min(t,hit)*16))
        q=ease(t/d);cam(mix((.55,42.9,1.75),(.25,43.6,1.7),q),mix((.25,50,1.10),(.3,50,1.12),q),27,shake=.015+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=7)
    return fr
def s_equal(d):
    lab();r=ref();w=mat('#f4f4f2',.45,key='postw');cyl(.09,2.9,w,(-.85,0,1.45));E=title3d('=',1.5,(.02,-.2,1.62),'#ffffff','#0b2f4a',.18);B=[Ball('ball_classic',r=.15) for _ in(0,1)]
    def fr(t):
        r.at(.88,0,-4).pose('idle_relaxed',t,look=(0,0));r.feel('flat' if not .7<t<.8 else 'blink');pop(E,t,.95)
        for i,b in enumerate(B):
            x=(-.85,.88)[i];c=.55;v=t-c;p=Vector((x-.5,-3.4,1.0)).lerp(Vector((x-.02,-.26,.45)),rng(t,.05,c)) if v<0 else Vector((x-.02-.75*v,-.26-2.2*v,max(.15,.45+1.5*v-3.2*v*v)));b.at(p,(1,.2,0,t*10))
        q=ease(t/d);cam(mix((-.45,-5.9,1.5),(.25,-5.4,1.6),q),mix((0,0,1.42),(0,0,1.48),q),27,f=9)
    return fr
def s_bar(d):
    lab();r=ref();w=mat('#f4f4f2',.45,key='postw');x=1.25;cyl(.07,1.93,w,(x,0,.965));o=cyl(.07,2.45,w,(.18,0,1.93),(0,90,0));nm=_net();b=Ball('ball_classic')
    def fr(t):
        r.at(-.72,0,0).pose('idle_relaxed',t*.5,look=(0,0));r.feel('look_l' if .3<t<.75 else 'look_r' if .75<=t<1.1 else 'smug');h=r.joint('Head').z;o.location.z=h+.33;s_=h+.33
        for sd,g in(('L',1),('R',-1)): r.reach(sd,Vector((-.72+g*.30,-.06,s_-.10)),(g*1.,-.1,-.4))
        b.at((.35,-.7,.11),(1,0,0,0));q=ease(t/d);cam(mix((.3,-5.7,1.35),(-.05,-5.3,1.45),q),mix((.12,0,1.30),(.08,0,1.36),q),27,f=9)
    return fr
def _net():
    m=sys.modules['sets']._MATS_net();return obj(mesh([(-.72,.9,0),(1.25,.9,0),(1.25,.5,1.93),(-.72,.5,1.93)],[(0,1,2,3)],[(0,0),(2.2,0),(2.2,2.2),(0,2.2)]),m)
def s_give(d):
    R=field('S');r=ref();A=[man(1,BLU,9),man(2,BLU,10)]
    def fr(t):
        bounce(R,t,.15);r.at(-.05,20,0).pose('idle',t,look=(-14,0));k=ease(rng(t,.05,.3));r.reach('R',r.joint('RightHand').lerp(r.near('Spine01',(-.62,-.30,.36)),k),(-.4,0,-1));r.reach('L',r.joint('LeftHand').lerp(r.near('Spine01',(.44,-.24,.02)),k),(1,.2,-.8));r.feel('worry')
        for i,m in enumerate(A): m.at((-.95,1.0)[i],(22.4,22.9)[i],(10,-10)[i],.12*abs(math.sin(t*7+i))).pose('celebrate_jump',(t+.3+i*.2)%1.6,loop=False,inplace=True);m.feel('laugh')
        q=ease(t/d);cam(mix((.3,16.5,1.5),(.05,16.9,1.58),q),mix((-.05,20,1.38),(-.05,20,1.44),q),28,shake=.012,t=t,f=5)
    return fr
def s_mad(d):
    R=field('N');r=ref();A=[man(0,ORG,4),man(1,ORG,5),man(3,ORG,6),man(4,ORG,7)]
    def fr(t):
        bounce(R,t,.20,2.2);r.at(0,40.2,0).pose('idle',t,lean=-3,look=(16*math.sin(t*5),0));shrug(r,1.,.32,.16);r.feel('worry' if t<.9 else 'shock')
        for i,m in enumerate(A): m.at((-.84,.84,-.62,.66)[i],(39.9,39.9,41.4,41.5)[i],(52,-52,22,-22)[i],.09*abs(math.sin(t*8+i*1.4))).pose('idle',t+i,lean=6);up(m,t,i*1.7);m.feel('shout' if math.sin(t*12+i*2)>0 else 'shock')
        q=ease(t/d);cam(mix((.45,35.6,1.95),(-.2,35.9,1.8),q),mix((0,40.4,1.42),(0,40.4,1.46),q),27,shake=.028,t=t*1.4,f=6)
    return fr
def s_none(d):
    R=field('N');goal(52.5,1);r=ref();A=[man(0,ORG,4),man(3,ORG,6)]
    def fr(t):
        bounce(R,t,.08);r.at(.0,46,0).pose('idle',t+1,look=(9*math.sin(t*7) if t<.9 else 0,2));shrug(r,ease(rng(t,.1,.35)),.44,.14);r.feel('sad' if t>.25 else 'worry')
        A[0].at(-1.0,48.2,25).pose('dejected',t+1);A[0].feel('sad');A[1].at(1.05,48.8,-20).pose('idle',t);heads(A[1],1.);A[1].feel('angry');q=ease(t/d);cam(mix((-.25,43.0,1.55),(0,43.6,1.62),q),mix((0,46,1.42),(0,46,1.50),q),29,shake=.012,t=t,f=5)
    return fr
def s_book(d):
    kib.FOG[0]=None;sky('#ffd9b0','#e0671a',.9);cyc('#ee6f1c');light('AREA',(-3.5,-4,5),(0,0,1.8),400,'#ffffff',2.4);light('AREA',(4,-2,2.5),(0,0,1.8),120,'#fff0d0',2.,shadow=False);box((3.05,.16,4.5),mat('#12305f',.6,key='cov'),(0,.12,2.55),bev=.06);box((2.8,.1,4.25),mat('#fbf6e6',.85,key='pag'),(0,.02,2.55),bev=.03);dk=flat('#1b2436',1.)
    [words3d(*a,depth=0) for a in(('RULES',.55,dk,(0,-.04,4.28)),('BALL HITS REF',.40,dk,(0,-.04,3.55)))];o=words3d('GOAL',.80,dk,(0,-.04,2.80),depth=0);ln=box((2.0,.05,.13),flat('#ff2b2b',1.1),(0,-.10,2.80),(0,-6,0));N=title3d('NO GOAL',.68,(0,-.10,1.85),'#1fae52','#0c3d1f',.05)
    def fr(t):
        k=ease(rng(t,.55,.8));show(ln,k>0);ln.scale=(max(.01,k),1,1);ln.location.x=-1.0*(1-k);pop(N,t,1.02);q=ease(t/d);cam(mix((.8,-7.6,3.3),(-.2,-6.8,2.9),q),mix((0,0,2.85),(0,0,2.75),q),27,f=9,shake=.012,t=t)
    return fr
def s_dodge(d):
    R=field('N');goal(52.5,1);r=ref();b=Ball('ball_classic');A=[man(0,ORG,4),man(1,BLU,9)]
    def fr(t):
        bounce(R,t,.08);j=max(0,math.sin(3.1416*rng(t,.38,.92)));r.at(.02,45,0,.42*j).pose('idle',t,look=(0,16-20*rng(t,.8,1.0)));up(r,t) if .3<t<.95 else shrug(r,.6,.4,.1);r.feel('shock' if t<.95 else 'grin');b.at((mix(-2.6,2.9,t/1.3) if t<1.3 else 2.9+(t-1.3)*3,44.8,.11),(0,1,0,t*22))
        for i,m in enumerate(A): m.at((-1.15,1.2)[i],(48,48.6)[i],(16,-16)[i]).pose('idle' if i else 'applause',t+i);m.feel('laugh')
        q=ease(t/d);cam(mix((.3,41.2,1.3),(.05,41.5,1.42),q),mix((0,45,1.28),(0,45,1.32),q),27,shake=.012,t=t,f=6)
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffffff','#e8eefc',.75);cyc('#ff8a1c');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#ffe9cc',1.4,shadow=False);r=ref();b=Ball('ball_classic',r=.15);a=man(0,BLU,9);r.at(-.22,-.1,6).pose('idle',.3,look=(-4,2));shrug(r,1.,.42,.12);r.feel('shock');a.at(.52,.7,-14).pose('idle',.6,look=(-10,0));a.feel('laugh');b.at((.30,-.95,1.02),(.3,.2,1,.8));cam((.05,-3.2,1.46),(.05,0,1.60),35,f=5,focus=(-.1,-.1,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word
    C=[('shin',s_shin,0),('oops',s_oops,w('l1','And')-.05),('pin',s_pin,s('l2')-.08),('swing',s_swing,w('l2','and')-.05),('leg',s_leg,s('l3')-.08),('in',s_in,s('l4')-.08),('equal',s_equal,s('l5')-.08),('bar',s_bar,14.15),('give',s_give,s('l6')-.08),('mad',s_mad,s('l7')-.05),('none',s_none,w('l7','And')-.05),('book',s_book,s('l8')-.05),('dodge',s_dodge,22.12)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
