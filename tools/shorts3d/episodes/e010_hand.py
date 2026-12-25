# 010 · The hand and the goal, four minutes apart (Mexico City, June 1986, noon sun). Facts in e010_hand.json.
from sets import *
DB=dict(shirt='#1b3a86',trim='#ffffff',shorts='#14161c',socks='#f2f3f5',boots='#17181b',ink='#e9edf5')
WH=dict(shirt='#f4f5f7',trim='#9fb6dc',shorts='#f4f5f7',socks='#f4f5f7',boots='#17181b',ink='#26407c')
GK=dict(shirt='#9aa0a8',trim='#4a4f58',shorts='#17181b',socks='#9aa0a8',boots='#17181b',long=True,number=1,gloves='#e9e4d2')
RF=dict(shirt='#17181b',trim='#f4f4f2',shorts='#17181b',socks='#17181b',boots='#17181b',chest=None)
E_=[('toon-p6','#efc19a','#4a3018'),('toon-p5','#f0c6a2','#b98a4a'),('toon-p2','#efc19a','#2b1d14'),('toon-p3','#7d4c31','#15100e')]
A_=[('toon-p2','#d9a47c','#1b1310'),('toon-p6','#cf9870','#1b1310'),('toon-p5','#d9a47c','#2b1d14')]
class Curly(Man):
    """the same man under a big head of black curls"""
    def __init__(s,*a,**k):
        super().__init__(*a,**k);g=random.Random(4);s.hr=D.objects.new('hair',None);kib.S.collection.objects.link(s.hr);m=mat('#15100e',.85,spec=.12,key='curl');n=96
        for i in range(n):
            z=1-1.55*(i+.5)/n;a=i*2.39996;q=math.sqrt(1-z*z);x,y=q*math.cos(a),q*math.sin(a)
            if y<-.05 and z<(.29 if abs(x)<.75 else .08): continue
            if y<.25 and z<-.12: continue
            sph(g.uniform(.034,.046),m,(x*.128,.022+y*.135,.150+z*.128),seg=7,parent=s.hr)
    def pose(s,*a,**k): super().pose(*a,**k);s.on(s.hr,'Head');s.hr.scale=(s.scale,)*3;return s
def hero(s=.92): return Curly('toon-p1',scale=s,skin='#c98f66',hair='#120d0b',number=10,**DB)
def eng(i,n,s=1.06): b,sk,h=E_[i];return Man(b,scale=s,skin=sk,hair=h,number=n,**WH)
def mate(i,n): b,sk,h=A_[i];return Man(b,scale=1.02,skin=sk,hair=h,number=n,**DB)
def keep(s=1.1): return Man('toon-p6',scale=s,skin='#efc19a',hair='#5a4128',**GK)
def refe(): return Man('toon-p2',skin='#b97f57',hair='#15100e',**RF)
def hot(sun=(-8,-12,16),st='N',rows=15):
    sky('#ffeccb','#3f9fe6',1.);light('SUN',sun,(0,0,0),3.9,'#ffeabf',angle=.03);light('SUN',(-sun[0],sun[1]*.5,8),(0,0,0),.8,'#cfe4ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=rows,crowd=('crowd_sky_0','crowd_mixed_0','crowd_sky_1','crowd_mixed_1'),roof=False,board='#a5361f')
    for o in D.objects:
        if o.type=='MESH' and o.dimensions.z>13 and o.dimensions.z<15: o.hide_render=True
    return R
def spin(b,p,t,w=12): b.at(p,(1,.15,0,t*w));return b
def aloft(h,k,b,u,y=48.9):
    """the punch in the air. u: -1 before, 0 fist on the ball, +1 after"""
    a=1-.55*u*u;h.at(0,y,128,.50*a).pose('mocap_header_stand',.60+.06*u,loop=False,look=(0,-6));F=h.near('Head',(.25,-.12,.47-.05*abs(u)));h.reach('L',F,(-1,-.6,-.2));h.grip((1.,.3));h.feel('shout' if u<.5 else 'grin')
    k.at(-.05,y+1.06,42,.20*a).pose('mocap_header_stand',.56+.05*u,loop=False,look=(-6,-4));k.reach('R',k.near('Head',(-.40,-.30,-.06)),(-1,-.3,-.2));k.reach('L',k.near('Head',(.30,-.24,.34)),(1,.2,-.4));k.feel('oh')
    P=h.joint('LeftHand')+Vector((.02,.04,.20));q=u+.05
    if q<0: p=P+Vector((.25*-q,-.9*-q,.75*-q))
    else: p=P+Vector((.05*q,1.7*q,.95*q-.35*q*q))
    spin(b,p,u,5);return P
def s_punch(d):
    R=hot((9,-8,16),'W');goal(52.5,1);h=hero();k=keep();b=Ball('ball_classic',r=.125)
    def fr(t):
        bounce(R,t,.05);aloft(h,k,b,mix(-.14,.62,(t/d)**1.4));q=ease(t/d);cam(mix((3.9,48.3,1.35),(3.35,49.1,1.6),q),mix((0,49.38,1.95),(0,49.3,2.05),q),26,shake=.012,t=t,f=5,focus=(0,49.2,2))
    return fr
def s_net(d):
    R=hot((8,14,16),'S');goal(52.5,1,back=False);n=SoftNet();h=hero();k=keep();b=Ball('ball_classic');hx=Vector((.5,54.3,.75))
    def fr(t):
        bounce(R,t,.06);c=.34;w=t-c;h.at(-.72,50.0,172).pose('idle' if t<.4 else 'jog',t);h.feel('grin');k.at(.85,50.6,150).pose('idle',t,look=(-10,-6));k.feel('shock')
        p=Vector((.1,50.4,1.9)).lerp(hx,rng(t,0,c)) if w<0 else Vector((hx.x,hx.y,max(.11,hx.z-1.7*max(0,w-.1)**2)));kk=0 if w<0 else .55*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);n.at(hx.x,p.z if w>0 else .8,kk);p.y+=max(0,kk*.9-.05);spin(b,p,min(t,c+.3),10)
        cam(mix((.7,57.7,1.2),(.25,57.1,1.4),ease(t/d)),(.05,50,1.25),28,shake=.012,t=t,f=6,focus=(.2,51.5,1.1))
    return fr
def s_nobody(d):
    R=hot((-8,-12,16),'N');goal(52.5,1);r=refe();k=keep();e=eng(0,6)
    def fr(t):
        bounce(R,t,.06);r.at(.05,40,6).pose('idle',t,look=(0,2));j=ease(rng(t,.05,.3));r.reach('R',r.joint('RightHand').lerp(r.near('Head',(-.09,-.21,-.25)),j),(-.6,-.3,-1));r.feel('think' if t<.8 else 'shock')
        for m,x,y,f,s in((k,-.86,41.3,20,1),(e,.88,41.4,-20,0)): m.at(x,y,f).pose('talk',t*1.2+s);g=m.near('Head',(.34,-.22,.20+.04*math.sin(t*12)));m.reach('L',g,(1,.2,-.5));m.feel('shout')
        q=ease(t/d);cam(mix((-.5,35.9,1.5),(.1,36.3,1.55),q),(0,40.4,1.38),28,shake=.014,t=t,f=5,focus=(0,40.2,1.5))
    return fr
def s_small(d):
    R=hot((-8,-12,16),'N');goal(52.5,1);h=hero(.88);A=[eng(0,6,1.1),eng(2,14,1.12)];C=[eng(1,5,1.08)]
    def fr(t):
        bounce(R,t,.05);h.at(0,44,2).pose('idle',t,look=(mix(26,-26,ease(rng(t,.5,1.2))),-7));h.feel('worry')
        for i,m in enumerate(A): m.at((-.72,.72)[i],(44.2,44.25)[i],(10,-10)[i]).pose('idle',t+i,look=((14,-14)[i],8));m.feel(('smug','flat')[i])
        C[0].at(-.05,46.2,0).pose('ready_shuffle',t);q=ease(t/d);cam(mix((.5,39.2,1.25),(-.1,40.1,1.45),q),mix((0,44,1.15),(0,44,1.32),q),28,shake=.012,t=t,f=4,focus=(0,44,1.4))
    return fr
def s_reach(d):
    lab();h=hero(.88);k=keep(1.12);ln=flat('#ffe14a',1.15);L=[box((.17,.03,.045),ln,(-1.3+i*.29,.35,2.40)) for i in range(10)];b=Ball('ball_classic',r=.14)
    def fr(t):
        k.at(.55,0,-6).pose('idle',t,look=(0,-6));j=ease(rng(t,.05,.45))
        for s,g in(('L',1),('R',-1)): k.reach(s,k.joint('LeftHand' if g>0 else 'RightHand').lerp(k.near('Head',(g*.13,-.08,.50)),j),(g,0,-.2))
        k.feel('smug');u=max(0,math.sin((max(0,t-.45)*4.6)%3.6));h.at(-.55,-.1,8,.34*u).pose('idle' if u<=0 else 'mocap_header_stand',t if u<=0 else .58,loop=u<=0,look=(8,-8));h.feel('shout' if u>0 else 'worry');spin(b,(.55,-.1,2.62+.05*math.sin(t*4)),t,2)
        for i,o in enumerate(L): show(o,t>.2+i*.03)
        q=ease(t/d);cam(mix((-.5,-5.9,1.45),(.3,-5.4,1.55),q),(0,0,1.68),29,f=9)
    return fr
def s_hand(d):
    R=hot((-7,12,16),'S');h=hero();b=Ball('ball_classic',r=.125);k=keep()
    def fr(t):
        bounce(R,t,.04);u=mix(-.5,.16,ease(t/d));h.at(0,48,172,.55).pose('mocap_header_stand',.60+.05*u,loop=False,look=(12,-2));h.reach('L',h.near('Head',(.24,-.13,mix(.12,.43,ease(rng(t,.0,.55))))),(-1,-.2,-.5));h.grip((1.,.3));h.feel('look_l' if t<.35 else 'grin');P=h.joint('LeftHand');v=max(0,1-t/.6);spin(b,P+Vector((-.02,.04,.20+.55*v)),u,5)
        k.at(1.05,47.2,185,.1).pose('mocap_header_stand',.55,loop=False);k.feel('oh');q=ease(t/d);cam(mix((-.5,51.0,2.0),(-.2,50.35,2.12),q),mix((-.08,48,2.22),(-.10,48,2.32),q),30,shake=.012,t=t,f=4,focus=(0,48.1,2.2))
    return fr
def s_mates(d):
    R=hot((-8,-12,16),'N');M_=[mate(0,7),mate(1,9),mate(2,11)]
    def fr(t):
        bounce(R,t,.05)
        for i,m in enumerate(M_): a=(1,-1,-1)[i];m.at((-.82,.0,.84)[i],(20.3,20,20.4)[i],(10,0,-10)[i]).pose('idle',t+i*.8,look=(mix(0,a*32,ease(rng(t,.5+i*.12,.95+i*.12))),0));m.feel(('worry','oh','think')[i])
        q=ease(t/d);cam(mix((.5,15.1,1.5),(-.1,15.7,1.55),q),(0,20,1.38),29,shake=.012,t=t,f=5)
    return fr
def s_shout(d):
    R=hot((-8,-12,16),'N');goal(52.5,1);h=hero();M_=[mate(0,7),mate(1,9)]
    def fr(t):
        bounce(R,t,.07);h.at(0,20,0).pose('jog',t*.9,inplace=True,lean=6);w=.5+.5*math.sin(t*9)
        for s,g in(('L',1),('R',-1)): h.reach(s,h.near('Head',(g*mix(.50,.26,w),mix(-.42,-.12,w),mix(-.02,.14,w))),(g,.1,-.8))
        h.feel('shout' if int(t*6)%3 else 'talk')
        for i,m in enumerate(M_): m.at((-1.0,1.0)[i],23.2,(14,-14)[i]).pose('idle',t+i);m.feel(('oh','worry')[i])
        q=ease(t/d);cam(mix((-.55,16.6,1.25),(.1,17.3,1.5),q),mix((0,20,1.3),(0,20,1.42),q),29,shake=.02,t=t,f=4,focus=(0,19.9,1.5))
    return fr
def s_hug(d):
    R=hot((-8,-12,16),'N');h=hero();M_=[mate(0,7),mate(1,9)]
    def fr(t):
        bounce(R,t,.09);z=.05*abs(math.sin(t*7));h.at(-.28,20,4,z).pose('idle',t,look=(-20,-3));h.feel('grin')
        for i,m in enumerate(M_): g=(-1,1)[i];m.at(-.28+g*mix(1.2,.49,ease(rng(t,0,.4))),20.18,(26,-26)[i]).pose('idle',t+i,lean=4,look=((-8,-22)[i],4));S=h.joint('RightArm' if g<0 else 'LeftArm');m.reach('L' if g<0 else 'R',S+Vector((-g*.02,-.15,-.09)),(0,-.6,-1));m.feel(('laugh','grin')[i])
        q=ease(t/d);cam(mix((-.7,15.6,1.5),(-.2,16.1,1.55),q),(-.28,20,1.34),28,shake=.012,t=t,f=5,focus=(-.28,20,1.5))
    return fr
def s_clock(d):
    lab();r=D.objects.new('ck',None);kib.S.collection.objects.link(r);r.location=(0,0,1.62);wh=mat('#fbfaf4',.6,key='ckw');dk=mat('#1b3a86',.5,key='ckd');cyl(1.16,.2,dk,(0,.06,0),(90,0,0),seg=48,parent=r);cyl(1.03,.22,wh,(0,.03,0),(90,0,0),seg=48,parent=r)
    for i in range(12): a=i/12*6.2832;box((.05 if i%3 else .09,.03,.13 if i%3 else .22),dk,(math.sin(a)*.86,-.09,math.cos(a)*.86),(0,math.degrees(a),0),parent=r)
    hp=D.objects.new('hp',None);kib.S.collection.objects.link(hp);hp.parent=r;hp.location=(0,-.13,0);box((.085,.04,.80),mat('#e0342b',.5,glow=.3,key='ckr'),(0,0,.33),parent=hp);sph(.09,dk,(0,-.12,0),parent=r);W=[box((.10,.05,.10),flat('#ffb400',1.1),(math.sin(a)*1.095,-.08,math.cos(a)*1.095),(0,math.degrees(a),0),parent=r) for a in [i/24*4/60*0+i/24*6.2832*(4/12) for i in range(25)]]
    T1=title3d('4 MINUTES',.62,(0,-.1,3.25),'#ffffff','#0b2f4a',.1)
    def fr(t):
        q=ease(rng(t,.1,d*.8));hp.rotation_euler=(0,q*6.2832*4/12,0);pop(T1,t,.02,.18)
        for i,o in enumerate(W): show(o,q>=i/24-.001)
        k=ease(t/d);cam(mix((-1.0,-6.9,1.9),(.4,-6.1,2.1),k),(0,0,2.08),28,f=9)
    return fr
def s_half(d):
    R=hot((-8,12,16),'S');h=hero();b=Ball('ball_classic');A=[eng(1,8),eng(2,16)]
    def fr(t):
        bounce(R,t,.06);c=.42;y=-9.5+max(0,t-c)*3.0;f=mix(20,180,ease(rng(t,.25,.95)));h.at(0,y,f).pose('dribble_run' if t>c else 'jog',t);h.feel('look_l' if t<.8 else 'happy');p=Vector((-3.2,-9.3,.11)).lerp(Vector((.12,-9.0,.11)),rng(t,0,c)) if t<c else Vector((.12,y+.55+.12*math.sin(t*9),.11));spin(b,p,t,13)
        for i,m in enumerate(A): m.at((-1.25,1.15)[i]*mix(1.,.82,t/d),(-13.0,-12.4)[i]+t*1.6,180).pose('run',t+i*.3);m.feel(('shout','angry')[i])
        q=ease(t/d);cam((mix(.8,.25,q),y+mix(4.7,3.9,q),mix(1.0,1.2,q)),(0,y,1.12),28,shake=.02,t=t,f=6,focus=(0,y,1.2))
    return fr
def s_one(d):
    R=hot((-8,12,16),'S');h=hero();b=Ball('ball_classic');A=[eng(0,6),eng(3,14)]
    def fr(t):
        bounce(R,t,.06);y=2+t*5.6;x=.34*math.sin(t*4.2);h.at(x,y,180-12*math.cos(t*4.2)).pose('sprint',t);h.feel('happy');spin(b,(x+.12,y+.8+.18*math.sin(t*10),.11),t,18)
        A[0].at(-1.25,mix(5.4,5.1,t/d),25).pose('mocap_sliding_tackle',.40+t*.8,loop=False,inplace=True);A[0].feel('shout');A[1].at(1.45,1.0+t*4.7,178).pose('sprint',t+.3);A[1].feel('angry');cam((mix(.75,-.3,t/d),y+4.2,.8),(x*.6,y,1.08),27,shake=.03,t=t,f=5,focus=(x,y,1.2))
    return fr
def s_two(d):
    R=hot((-8,-12,16),'N');goal(52.5,1);h=hero();b=Ball('ball_classic');e=eng(2,5);blades(0,14,3.4,11000)
    def fr(t):
        bounce(R,t,.06);y=14+t*5.4;x=-.55*ease(rng(t,.0,.5));h.at(x,y,180+8).pose('sprint',t+.2);spin(b,(x+.12,y+.8,.11),t,18);e.at(.62+.25*t,mix(17.6,17.2,t/d),mix(-6,-55,ease(rng(t,.2,.6)))).pose('ready_shuffle',t*1.4,lean=10);e.feel('shock');cam((.35,y-3.4,.34),(x*.4,y+1.5,1.02),25,shake=.03,t=t,f=6,focus=(x,y,1))
    return fr
def s_above(d,t3=0.,t4=.6):
    R=hot((-10,-8,18),'');goal(52.5,1);h=hero();b=Ball('ball_classic',r=.16);A=[eng(0,6),eng(3,14),eng(2,5),eng(1,8)];P=[Vector((-1.7,17,.09))]
    n=60;Y0,Y1=17.,41.;X=lambda y:1.55*math.sin((y-17)/24*6.2832*1.0+ -1.2)
    P=[Vector((X(mix(Y0,Y1,i/n)),mix(Y0,Y1,i/n),.10)) for i in range(n+1)];Tr=Trail(P,.13,'#ffe14a');E=[(21.5,1),(27,-1),(32.3,1),(37.2,-1)]
    def fr(t):
        u=mix(.42,.93,rng(t,0,d));y=mix(Y0,Y1,u);x=X(y);dx=X(y+.3)-x;h.at(x,y,180-math.degrees(math.atan2(dx,.3))).pose('sprint',t);spin(b,(X(y+.8),y+.8,.16),t,18);Tr.at(max(.01,u-.015))
        for i,m in enumerate(A): yy,g=E[i];ps=y>yy;m.at(X(yy)+g*1.15,yy,(180 if ps else 0)+g*(-30 if ps else -30)).pose('mocap_sliding_tackle' if i==3 else 'jog' if ps else 'ready_shuffle',.35+t*.6 if i==3 else t+i,loop=i!=3,inplace=True)
        q=t/d;cam(mix((-1.2,17.5,13.5),(.6,24.5,12.),ease(q)),mix((0,29.5,0),(0,35,0),ease(q)),25,f=12)
    return fr
def s_keeper(d):
    R=hot((8,12,16),'S');h=hero();k=keep();b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.07);u=ease(rng(t,0,d));y=mix(43.6,48.6,t/d);x=mix(0,1.0,ease(rng(t,.05,.6)));h.at(x,y,180-10*math.sin(3.14*rng(t,0,.7))).pose('sprint',t);h.feel('happy');spin(b,(x+.14,y+.8,.11),t,18)
        k.at(-.75,47.0,-35).pose('mocap_dive_left',.35+t*.65,loop=False,inplace=True);k.feel('shock');cam(mix((.75,51.9,1.0),(.7,52.7,1.15),u),(mix(-.1,.62,u),y,1.08),28,shake=.02,t=t,f=6,focus=(x,y,1.2))
    return fr
def s_cheat(d):
    kib.FOG[0]=None;sky('#c83a3a','#7a1622',.9);cyc('#a81f2d');light('AREA',(-2.4,-3.4,4.2),(0,0,1.6),330,'#fff0dc',1.6);light('AREA',(2.6,1.4,3.0),(0,0,1.6),180,'#ffc6b0',1.4,shadow=False);h=hero();b=Ball('ball_classic',r=.13)
    def fr(t):
        h.at(.0,0,-6).pose('idle',t,look=(-18,-2));j=out(rng(t,0,.3));h.reach('L',h.joint('LeftHand').lerp(h.near('Head',(.30,-.16,.24)),j),(1,-.1,-.6));h.grip((1.,.3));h.feel('smug' if t<1.1 else 'blink' if t<1.2 else 'grin');spin(b,h.joint('LeftHand')+Vector((.02,-.02,.24+.10*abs(math.sin(t*5)))),t,3);q=ease(t/d);cam(mix((-.5,-3.7,1.45),(.1,-3.05,1.55),q),(.08,0,1.56),30,shake=.01,t=t,f=5)
    return fr
def s_best(d):
    R=hot((8,14,16),'S');goal(52.5,1,back=False);h=hero();b=Ball('ball_classic');k=keep();e=eng(0,6)
    def fr(t):
        bounce(R,t,.17,2.4);y=mix(47.9,50.3,t/d);h.at(.05,y,180).pose('run',t,lean=-4);w=.04*math.sin(t*14)
        for g,sd in((1,'L'),(-1,'R')): h.reach(sd,h.near('Head',(g*.36,-.02,.32+g*w)),(g,.1,-.3))
        h.grip((1.,1.));h.feel('shout' if int(t*5)%3 else 'laugh');v=1-math.exp(-t*1.6);spin(b,(-.05-.55*v,mix(50.6,52.3,v),.11),v,22)
        k.at(-1.15,46.6,170).pose('dejected',t);k.feel('sad');e.at(1.3,46.0,190).pose('dejected',t+1);e.feel('worry');cam(mix((-.35,54.2,1.0),(.15,53.95,1.2),ease(t/d)),(0,y,1.28),27,shake=.016,t=t,f=5,focus=(.05,y,1.3))
    return fr
def s_same(d,mt=1.):
    lab();a=hero();c=hero();b=Ball('ball_classic',r=.13);b2=Ball('ball_classic',r=.13);T1=title3d('4 MINUTES',.50,(0,.2,2.42),'#ffe14a','#5b4300',.1);ar=mat('#ffffff',.5,glow=.5,key='arw');A1=arrow(.62,.14,.30,ar,.06);A2=arrow(.62,.14,.30,ar,.06)
    def fr(t):
        z=.03*abs(math.sin(t*5));a.at(-.52,0,10).pose('idle',t,look=(-14,0));a.reach('R',Vector((-.88,-.22,1.70)),(-1,-.1,-.6));a.grip((.3,1.));spin(b,a.joint('RightHand')+Vector((-.02,-.02,.22+z)),t,2);a.feel('smug')
        c.at(.52,0,-10).pose('idle',t+1.3,look=(-10,0));g=c.near('Spine01',(.26,-.24,-.02));c.reach('L',g+Vector((0,0,-.06)),(1,.2,-.8));c.reach('R',c.near('Spine01',(-.05,-.27,.03)),(-1,.2,-.8));spin(b2,g+Vector((-.13,-.10,.03)),0,0);c.feel('grin' if t>mt else 'happy');pop(T1,t,mt)
        for o,s_ in((A1,-1),(A2,1)): o.location=(s_*.12,-.1,2.0);o.rotation_euler=(math.radians(90),0,0 if s_>0 else math.pi);j=out(rng(t,mt+.12,mt+.32));o.scale=(max(.01,j),)*3;show(o,t>mt+.12)
        q=ease(t/d);cam(mix((-.45,-5.2,1.45),(.1,-4.8,1.45),q),(-.07,0,1.38),28,f=9)
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffe9a8','#f0a020',.85);cyc('#f2a516');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#fff0c8',1.4,shadow=False)
    h=hero();k=keep(1.02);b=Ball('ball_classic',r=.11);h.at(.03,-.25,8).pose('idle',.3,look=(-22,0));h.reach('R',Vector((-.31,-.40,1.50)),(-.6,.2,-1));h.grip((.3,1.));h.feel('grin');b.at(h.joint('RightHand')+Vector((-.02,-.03,.205)),(.3,.2,1,.8));k.at(.58,.6,-14).pose('idle',.6,look=(-34,0));k.feel('shock');cam((.05,-3.3,1.50),(.05,0,1.62),36,f=6,focus=(-.1,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('punch',s_punch,0),('net',s_net,w('l1','net')-.05),('small',s_small,s('l2')-.1),('reach',s_reach,w('l2','had')-.12),('hand',s_hand,s('l3')-.1),('mates',s_mates,s('l4')-.1),('shout',s_shout,w('l4','So')-.08),('hug',s_hug,w('l4','come')-.05),('ref',s_nobody,w('l4','referee')-.14),('clock',s_clock,s('l5')-.1),('half',s_half,w('l5','he')-.06),('one',s_one,s('l6')-.1),('two',s_two,w('l6','Two')-.08),('above',s_above,w('l6','Three')-.08),('keeper',s_keeper,w('l6','Then')-.08),('cheat',s_cheat,s('l7')-.1),('best',s_best,w('l7','and')-.05),('same',lambda d:s_same(d,w('l8','Four')-s('l8')+.05),s('l8')-.1)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
