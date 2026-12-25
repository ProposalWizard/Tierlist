# 006 · The man who wasn't in the team (Munich, April 2001). A fan stood in the team photo. Names are never on screen.
from sets import *
WH=dict(shirt='#f7f7f4',trim='#17181b',shorts='#17181b',socks='#f7f7f4',boots='#17181b',ink='#17181b')
P_=[('toon-p3','#6b4029','#15100e'),('toon-p5','#f0c3a0','#c99a4c'),('toon-p1','#8f5a3a','#17110f'),('toon-p6','#eab893','#3a2418'),('toon-d2','#5c3521','#120e0c'),('toon-p1','#e9b48f','#2b1a12'),('toon-p5','#f3c8a8','#d9b15f'),('toon-p3','#e8b592','#4a2f1e'),('toon-d1','#7d4c31','#17110f'),('toon-p6','#f0c3a0','#a4562a'),('toon-p1','#e2ab84','#22150f')]
HB=dict(skin='#f2bd9b',hair='#5a3620')
def mate(i,**k): b,s,h=P_[i%11];return Man(b,skin=s,hair=h,**{**WH,**k})
def him(): return Man('toon-p2',**HB,**WH)
CT=dict(shirt='#8a6239',trim='#8a6239',shorts='#8a6239',socks='#f7f7f4',boots='#17181b',long=True,chest=None)
def hcoat(): return Man('toon-p2',**HB,**CT)
class Skirt:
    """the lower half of a long coat, with buttons, hung on his hips"""
    def __init__(s,c='#8a6239'):
        r=D.objects.new('skirt',None);kib.S.collection.objects.link(r);s.r=r;m=mat(c,.85,key='coat'+c);v=[];f=[];n=26;P=[(.20,.150,.112),(.10,.180,.142),(.0,.225,.190),(-.20,.262,.235),(-.52,.285,.265)]
        for z,a,b in P:
            for k in range(n): u=k/n*6.2832;v.append((math.cos(u)*a,math.sin(u)*b,z))
        for i in range(len(P)-1):
            for k in range(n): f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
        obj(mesh(v,f),m,parent=r,smooth=True);bt=mat('#2b1c10',.4,key='btn');dk=mat('#5d3f22',.8,key='belt');[sph(.017,bt,(.035,-(.150,.200,.232,.254)[i],.09-.13*i),seg=8,parent=r) for i in range(4)]
        q=D.objects.new('collar',None);kib.S.collection.objects.link(q);s.q=q;o=tube([(math.cos(u/24*6.2832)*.105,math.sin(u/24*6.2832)*.095,.0-.03*math.sin(u/24*6.2832+3.1416)) for u in range(24)],.026,dk,True);o.parent=q;s.lp=[box((.075,.02,.22),dk,(g*.055,-.128,-.11),(-14,g*20,0),bev=.006,parent=q) for g in(-1,1)]
    def at(s,m,on=True): s.r.hide_render=False;[show(o,on) for o in list(s.r.children)+list(s.q.children)];m.on(s.r,'Hips',(0,.0,.03));m.on(s.q,'neck',(0,-.005,.01));return s
def gaze(m,clip,t,tgt,dn=0,**k):
    """pose him with his face turned to a spot, whatever the clip does with his head"""
    m.pose(clip,t,**k);a=m.near('Head',(0,0,0));f=m.near('Head',(0,-1,0))-a;w=Vector(tgt)-a;y=math.degrees(math.atan2(w.y,w.x)-math.atan2(f.y,f.x));y=(y+180)%360-180;e=math.degrees(math.asin(max(-1,min(1,f.normalized().z)))-math.asin(max(-1,min(1,w.normalized().z))));return m.pose(clip,t,look=(max(-60,min(60,y)),max(-25,min(25,e))+dn),**k)
def fold(m,k=1.):
    """arms folded over the chest"""
    l,r=m.joint('LeftHand'),m.joint('RightHand');m.reach('L',l.lerp(m.near('Spine',(-.115,-.165,.045)),k),(1,-.15,-.75));m.reach('R',r.lerp(m.near('Spine',(.125,-.225,.055)),k),(-1,-.15,-.75));m.grip(.35+.25*k)
def night(st='N',key=True,crowd=('crowd_red_0','crowd_mixed_0','crowd_red_1','crowd_red_2') and ('crowd_red_0','crowd_mixed_0','crowd_red_1')):
    sky('#5a74b8','#1a2550',.95);light('SUN',(-5,-14,11),(0,0,0),3.1,'#fff6e6',angle=.05);light('SUN',(9,9,10),(0,0,0),1.5,'#a9c4ff',shadow=False);pitch('pitch');lamps();R=[]
    for s in st: R+=stand(s,rows=18,crowd=crowd,board='#7a1020')
    return R
def shutter(loc,rot=0,size=1.):
    """a press camera, lens towards -y"""
    k=mat('#17181d',.4,key='pcam');g=mat('#9fb4d8',.1,spec=1.,key='plens');return under([box((.17*size,.08*size,.12*size),k,(0,0,0),bev=.01),cyl(.045*size,.16*size,k,(0,-.10*size,0),(90,0,0)),cyl(.037*size,.01,g,(0,-.182*size,0),(90,0,0)),box((.09*size,.06*size,.06*size),mat('#24262e',.4,key='pfl'),(0,0,.09*size),bev=.006)],rot,loc)
def star(size=.5):
    """a camera flash: a white star that is only there for a moment"""
    m=flat('#ffffff',3.);o=[sph(size*.16,m,(0,0,0),seg=10)];v=[];f=[]
    for i in range(16): a=i/16*6.2832;r=size*(1. if i%4==0 else .5 if i%2==0 else .10);v.append((math.cos(a)*r,0,math.sin(a)*r))
    o.append(obj(mesh(v+[(0,0,0)],[(i,(i+1)%16,16) for i in range(16)]),m));return under(o)
def flick(o,t,ts,d=.10):
    on=max([1-(t-x)/d for x in ts if 0<=t-x<d] or [0]);[show(c,on>0) for c in o.children];o.scale=(max(.01,.5+.6*on),)*3;return on
def rows(H,front=True,gap=.50,x0=0,y=48.):
    """five men and him standing, six on a bench in front: twelve"""
    B=[mate(i) for i in range(5)];F=[mate(i+5) for i in range(6)] if front else [];xs=[x0+(k-2.5)*gap for k in range(6)];k_=[0];Z=.42 if front else 0
    if front: box((3.3,.6,.42),mat('#39424f',.8,key='tn'),(x0,y+.05,.21));box((3.3,.30,.07),mat('#c9ccd4',.5,key='bench'),(x0,y-.62,.42),bev=.01);[box((.06,.26,.40),mat('#777d88',.5,key='bleg'),(x0+q,y-.62,.2)) for q in(-1.4,0,1.4)]
    slot=[0,1,2,3,5]
    def put(t):
        if k_[0]: return
        k_[0]=1
        for i,m in enumerate(B): gaze(m.at(xs[slot[i]],y+.02*(i%2),(8,5,2,-3,-7)[i],Z),'idle',i*1.3,((-.5,.3,0,.3,.2)[i],42,1.7));m.feel((None,'happy','flat',None,'happy')[i])
        for i,m in enumerate(F): m.at(xs[i]+.0,y-.62,(6,4,1,-1,-4,-6)[i]).pose('seated_idle',i*.9,loop=True,look=((3,-3,2,0,-2,3)[i],0));m.feel(('happy',None,'flat','happy',None,'flat')[i])
    return put,(xs[4],y-.02),B,F
def s_photo(d):
    R=night();h=him();put,(hx,hy),B,F=rows(h);[cyl(.012,.62,mat('#17181d',.4,key='pcam'),(x+a*.10,44.6+b*.1,z-.30),(b*18,-a*18,0),seg=8) for x,z in((-.8,.62),(.05,.5),(.85,.60)) for a,b in((-1,-.5),(1,-.5),(0,1))];L=light('AREA',(0,43,2.6),(0,48,1.2),0,'#ffffff',2.,shadow=False);C=[(shutter((x,44.6,z),0+180),star(.55),x,z,ts) for x,z,ts in((-.8,.62,(.25,1.1,1.9)),(.05,.5,(.62,1.5)),(.85,.60,(.05,.95,2.2)))]
    def fr(t):
        bounce(R,t,.04);put(t);gaze(h.at(hx,hy,-4,.42),'idle',t*.6,(.3,42,1.9));fold(h);h.feel('smug');e=0
        for c,s_,x,z,ts in C: s_.location=(x,44.45,z+.14);e=max(e,flick(s_,t,ts))
        L.data.energy=260*e;q=ease(t/d);cam(mix((.05,41.6,1.75),(.30,42.7,1.75),q),mix((.03,48,1.16),(.34,48,1.34),q),24,shake=.012,t=t,f=9)
    return fr
def s_him(d):
    R=night();h=him();put,(hx,hy),B,F=rows(h,False);ar=mat('#ffe14a',.5,glow=.6,key='arY');A=arrow(.36,.10,.19,ar,.05)
    def fr(t):
        bounce(R,t,.04);put(t);gaze(h.at(hx,hy-.10,-4),'idle',t*.6,(hx,45,1.55));fold(h);h.feel('blink' if .95<t<1.05 else 'smug')
        A.location=(hx,hy-.1,2.26+.03*math.sin(t*9));A.rotation_euler=(math.radians(90),math.radians(90),0);j=out(rng(t,.12,.34));A.scale=(max(.01,j),)*3
        q=ease(t/d);cam(mix((hx+.25,44.7,1.62),(hx-.05,45.2,1.60),q),(hx-.02,hy,1.52),33,shake=.012,t=t,f=3.6,focus=(hx,hy-.1,1.5))
    return fr
def tvcam():
    k=mat('#23262e',.45,key='tvc');g=mat('#8fb0e6',.1,spec=1.,key='plens');return under([box((.17,.42,.22),k,(0,0,0),bev=.015),cyl(.062,.24,mat('#101218',.4,key='tvl'),(0,-.31,.01),(90,0,0)),cyl(.052,.01,g,(0,-.435,.01),(90,0,0)),box((.05,.05,.03),mat('#101218',.4,key='tvl'),(0,.0,.135)),box((.04,.30,.03),k,(0,0,.165),bev=.008),sph(.016,flat('#ff3b30',1.6),(.05,-.215,.08),seg=8),words3d('TV',.15,flat('#ffffff',1.),(-.087,.0,-.05),(90,0,-90),0)])
GD=dict(shirt='#f2e21c',trim='#f2e21c',shorts='#17181b',socks='#17181b',legs='#1a1d25',boots='#17181b',long=True,chest='SECURITY',ink='#17181b',chest_ink='#17181b')
def s_guards(d):
    sky('#c9d6ea','#6f86ad',.8);light('AREA',(-2.5,-4,4.2),(0,0,1.3),300,'#fff2dc',2.4);light('AREA',(3,-1,3),(0,0,1.3),130,'#cfe0ff',1.6,shadow=False);w=mat('#7d8aa0',.9,key='wallg');plane(20,20,mat('#59616f',.9,key='flrg'));box((3.2,.3,5),w,(-2.75,2.2,2.5));box((3.2,.3,5),w,(2.75,2.2,2.5));box((8,.3,1.9),w,(0,2.2,3.75));box((2.3,.1,2.8),mat('#1b2333',.9,key='dkd'),(0,2.5,1.4));box((2.1,.08,.5),mat('#12305f',.5,glow=.3,key='sgn'),(0,2.0,3.2));words3d('PITCH',.42,flat('#ffffff',1.1),(0,1.94,3.2),depth=0)
    h=hcoat();S_=Skirt();T_=tvcam();A=Man('toon-p3',skin='#8f5a3a',hair='#17110f',**GD);B=Man('toon-p6',skin='#eab893',hair='#4a2f1e',**GD)
    def fr(t):
        go=ease(rng(t,.0,d));y=mix(-.75,-.45,go);gaze(h.at(0,y,0),'idle',t,(0,-4.4,1.6),mixin=[('idle_talk',t,1.,('Arm','Hand','Shoulder'),True)]);T_.location=(0,0,0);p=h.near('Head',(-.30,-.02,.01));T_.location=p;T_.rotation_euler=(0,0,0);h.reach('R',p+Vector((-.02,-.17,-.16)),(-1,.1,-1));k=ease(rng(t,.35,.65));h.reach('L',h.joint('LeftHand').lerp(h.near('Spine01',(.34,-.34,.16)),k),(1,.2,-1));h.feel('grin' if t>1.5 else ('talk','talk2')[int(t*8)%2]);S_.at(h)
        gaze(A.at(-.88,.55,30),'idle',t,(-.05,-1,1.6));A.feel('think');gaze(B.at(.88,.55,-30),'idle',t+1,(.05,-1,1.6),0 if t<1.3 else 7*math.sin(t*9));B.feel('flat' if t<1.3 else 'happy')
        q=ease(t/d);cam(mix((.45,-4.75,1.55),(.05,-4.2,1.6),q),(0,0,1.42),28,shake=.012,t=t,f=6)
    return fr
def s_wait(d):
    R=night();h=hcoat();S_=Skirt();blades(0,45.2,1.3,9000);b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.04);gaze(h.at(0,45.5,mix(12,0,ease(t/d))),'idle',t,(1.5*math.sin(t*4),42.5,1.45));h.feel('look_l' if math.sin(t*4)>.35 else 'look_r' if math.sin(t*4)<-.35 else 'flat');S_.at(h);h.reach('L',h.near('Hips',(.27,-.12,.02)),(1,.5,0));h.reach('R',h.near('Hips',(-.27,-.12,.02)),(-1,.5,0));b.at((.62,45.1,.11))
        q=ease(t/d);cam(mix((.5,41.6,1.35),(.15,42.1,1.4),q),(0,45.5,1.12),28,shake=.012,t=t,f=5)
    return fr
def s_boots(d):
    R=night();h=hcoat();S_=Skirt();blades(0,45.0,1.5,14000);ar=mat('#ffe14a',.5,glow=.6,key='arY');A=[arrow(.22,.07,.13,ar,.04) for _ in(0,1)]
    def fr(t):
        bounce(R,t,.04);gaze(h.at(0,45.5,0),'idle',t,(0,42,1.2));S_.at(h);h.reach('L',h.near('Hips',(.27,-.12,.02)),(1,.5,0));h.reach('R',h.near('Hips',(-.27,-.12,.02)),(-1,.5,0));h.feel('smug')
        for o,s_ in zip(A,(1,-1)): j=out(rng(t,.3,.5));o.scale=(max(.01,j),)*3;o.location=(s_*(.43+.02*math.sin(t*9)),45.3,.34);o.rotation_euler=(math.radians(90),0,0 if s_<0 else math.pi)
        q=ease(rng(t,.75,d));cam(mix((.25,43.55,.38),(.1,42.6,.95),q),mix((0,45.5,.36),(0,45.5,1.12),q),mix(28,27,q),shake=.012,t=t,f=5)
    return fr
RD=dict(shirt='#c8142b',trim='#ffffff',shorts='#c8142b',socks='#c8142b',boots='#17181b',ink='#ffffff')
def tunnel():
    box((2.0,3.0,.3),mat('#39424f',.8,key='tn'),(0,57.6,2.75));[box((.25,3.0,2.7),mat('#39424f',.8,key='tn'),(q*1.9,57.6,1.35)) for q in(-1,1)];box((3.6,.1,2.6),mat('#0d111c',1,key='tnd'),(0,58.9,1.3));box((4.05,3.0,.3),mat('#39424f',.8,key='tn'),(0,57.6,2.75))
def s_out(d):
    R=night();tunnel();h=hcoat();S_=Skirt();A=[mate(i) for i in(0,1,3)];B=[Man(b,skin=s,hair=k,**RD) for b,s,k in(('toon-p6','#eab893','#2b1a12'),('toon-p2','#f0c3a0','#c99a4c'))]
    def fr(t):
        bounce(R,t,.10,2.)
        for i,m in enumerate(A): m.at(-.30,51.4+i*1.35-t*1.15,0).pose('walk',t+i*.31)
        for i,m in enumerate(B): m.at(-1.25,51.8+i*1.35-t*1.15,0).pose('walk',t+i*.4)
        gaze(h.at(.72,49.5,-38),'idle',t,mix((-.6,49.0,1.6),(.3,45.8,1.6),ease(rng(t,.45,.75))));h.reach('L',h.near('Hips',(.27,-.12,.02)),(1,.5,0));h.feel('flat' if t<.6 else 'smug');S_.at(h);q=ease(t/d);cam(mix((.25,45.3,1.6),(.15,45.7,1.65),q),(.02,51,1.3),24,shake=.015,t=t,f=7,focus=(.6,50,1.4))
    return fr
def cloth(c='#8a6239'):
    """the coat on its own: body, two sleeves, a collar"""
    m=mat(c,.85,key='coat'+c);dk=mat('#5d3f22',.8,key='belt');a=cyl(.27,.95,m,(0,0,-.30),r2=.20,seg=22);a.scale=(1,.42,1);S_=[cyl(.075,.62,m,(q*.34,0,-.10),(0,-q*28,0),r2=.09,seg=14) for q in(-1,1)];k=tube([(math.cos(u/20*6.2832)*.13,math.sin(u/20*6.2832)*.075,.19) for u in range(20)],.03,dk,True);return under([a,k]+S_)
def s_off(d):
    R=night();h=him();c=hcoat();S_=Skirt();K=cloth();t0=.42
    def fr(t):
        bounce(R,t,.06);off=t>t0
        for m in(h,c):
            gaze(m.at(.22,46,0),'idle',t,(0,42.5,1.45));k=ease(rng(t,0,t0))
            if not off: [m.reach(sd,m.joint(sd=='L' and 'LeftHand' or 'RightHand').lerp(m.near('Spine01',(g*.13,-.24,.08)),k),(g,.0,-.4)) for sd,g in(('L',1),('R',-1))]
            else: j=out(rng(t,t0,t0+.25));m.reach('R',m.near('Spine01',(-.13,-.24,.08)).lerp(m.near('Spine01',(-.62,-.10,.42)),j),(-1,.2,-.6));m.reach('L',m.near('Spine01',(.13,-.24,.08)).lerp(m.near('Hips',(.27,-.03,.10)),j),(1,.6,0))
        c.see(not off);h.see(off);S_.at(c,not off);h.feel('grin');c.feel('smug');[show(o,off) for o in K.children]
        w=max(0,t-t0);p=Vector((0,45.85,1.40)).lerp(Vector((-.50,45.95,1.95)),out(w/.3));p.z+=.3*w;K.location=(p.x,p.y,max(.12,p.z));K.rotation_euler=(.4+w,-.5-w*2.2,w*1.2);q=ease(t/d);cam(mix((.3,42.35,1.4),(-.05,42.8,1.5),q),(-.12,46,1.32),27,shake=.015,t=t,f=5)
    return fr
def s_walk(d):
    R=night();h=him();A=[mate(i) for i in(0,1,3,4)]
    def fr(t):
        bounce(R,t,.10,2.);y=-1.2*t
        for i,m in enumerate(A): m.at((-.42,-.50,.42,.36)[i],(48.2,49.8,49.3,50.9)[i]+y,0).pose('walk',t+i*.33);m.feel((None,'flat',None,None)[i])
        gaze(h.at(.38,47.4+y,0),'walk',t+.5,(-.1,43.6+y,1.45));h.feel('grin' if t>.5 else 'happy');cam((-.25+.2*t/d,43.6+y,1.42),(.02,48+y,1.36),27,shake=.018,t=t,f=5,focus=(.3,47.3+y,1.5))
    return fr
def s_spot(d):
    R=night();h=him();a=mate(1);b=mate(4)
    def fr(t):
        bounce(R,t,.04);gaze(h.at(.52,48,-6),'idle',t,(.1,44.4,1.6));h.feel('look_r' if .75<t<1.3 else 'smug');h.reach('L',h.near('Hips',(.27,-.03,.10)),(1,.6,0));gaze(a.at(-.55,47.75,mix(8,42,ease(rng(t,.05,.35)))),'idle',t,mix((-.2,44.5,1.6),(.75,46.6,1.6),ease(rng(t,.05,.35))));k=ease(rng(t,.3,.55));a.reach('R',a.joint('RightHand').lerp(Vector((-.02,47.42,1.40+.02*math.sin(t*16))),k),(-.6,-.3,-1));a.grip((.35,.75));a.feel('happy' if t<.2 else 'shock' if t<1.1 else ('shout','angry')[int(t*5)%2]);gaze(b.at(-.02,49.0,10),'idle',t+2,(.5,47.6,1.6));b.feel('oh')
        q=ease(t/d);cam(mix((-.35,44.15,1.58),(.05,44.5,1.58),q),(.0,48,1.42),29,shake=.012,t=t,f=5)
    return fr
PR=dict(shirt='#2b62c4',trim='#2b62c4',shorts='#23262e',socks='#23262e',legs='#23262e',boots='#17181b',long=True,chest='PRESS',ink='#ffffff',chest_ink='#ffffff')
def s_press(d):
    R=night('N');M_=[Man(b,skin=s,hair=k,**PR) for b,s,k in(('toon-p6','#eab893','#4a2f1e'),('toon-d1','#7d4c31','#17110f'),('toon-p2','#f0c3a0','#c99a4c'),('toon-p3','#8f5a3a','#15100e'))];P=[(-.62,46.2,.0),(.55,46.3,.0),(-.12,47.3,.22),(.98,47.4,.2)];C=[(shutter((0,0,0),0,1.35),star(.95)) for _ in M_];TS=[(.12,.95,1.7),(.45,1.25,2.),(.28,.78,1.5),(.62,1.42)];box((3.6,.8,.2),mat('#39424f',.8,key='tn'),(.4,47.4,.1))
    def fr(t):
        bounce(R,t,.04)
        for i,m in enumerate(M_):
            x,y,z=P[i];m.at(x,y,(4,-6,2,-8)[i],z).pose('idle',t+i,lean=6);p=m.near('Head',(0,-.27,.03));c,s_=C[i];c.location=p;c.rotation_euler=(0,0,m.root.rotation_euler.z);[m.reach(sd,p+Vector((g*.13,.02,-.07)),(g,.1,-1)) for sd,g in(('L',1),('R',-1))];s_.location=p+Vector((0,-.10,.16));flick(s_,t,TS[i],.13)
        q=ease(t/d);cam(mix((-.15,42.7,1.45),(.15,43.2,1.55),q),(.1,46.6,1.42),27,shake=.02,t=t,f=6)
    return fr
def s_fold(d):
    R=night();h=him();a=mate(1);b=mate(4);c=mate(3);L=light('AREA',(0,43,2.4),(0,48,1.4),0,'#ffffff',2.,shadow=False)
    def fr(t):
        bounce(R,t,.04);gaze(h.at(.05,47.8,0),'idle',t*.5,(0,44.5,1.6));k=ease(rng(t,.18,.55));fold(h,k);h.feel('flat' if t<.5 else 'blink' if 1.3<t<1.4 else 'smug')
        gaze(a.at(-.62,48.05,14),'idle',t,(0,47.2,1.6));a.feel('angry');gaze(b.at(.70,48.1,-14),'idle',t+1,mix((.4,44.5,1.6),(.1,47.2,1.6),ease(rng(t,.5,.75))));b.feel('worry' if t>.6 else 'flat');L.data.energy=300*max([1-(t-x)/.12 for x in(.7,1.15,1.9) if 0<=t-x<.12] or [0]);gaze(c.at(-.25,49.1,0),'idle',t+2,(0,44,1.6));c.feel('flat')
        q=ease(t/d);cam(mix((.2,44.1,1.55),(.03,45.05,1.6),q),mix((.03,48,1.40),(.04,48,1.52),q),30,shake=.01,t=t,f=5)
    return fr
def pie():
    c=mat('#d9983f',.6,key='pie1');k=mat('#b87428',.7,key='pie2');return under([cyl(.062,.055,k,(0,0,0),r2=.08,seg=20),sph(.079,c,(0,0,.026),(1,1,.34),seg=16),tube([(math.cos(u/18*6.2832)*.08,math.sin(u/18*6.2832)*.08,.028) for u in range(18)],.012,c,True)]+[sph(.018,mat('#7a3d1c',.5,key='pie3'),(0,0,.052),seg=8)])
FN=dict(trim='#ffffff',shorts='#2a3140',socks='#2a3140',legs='#2a3140',boots='#17181b',long=True,chest=None)
def s_pie(d):
    sky('#4a64a8','#131c44',.75);kib.FOG[0]=None;light('SUN',(-6,-12,12),(0,0,0),2.7,'#fff6e6',angle=.05);light('SUN',(9,6,9),(0,0,0),1.2,'#a9c4ff',shadow=False);R=terrace(-9,9,3.0,11,crowd=('crowd_red_0','crowd_mixed_0','crowd_red_1'),z0=.75,c='#5d6675',each=15.);st=mat('#c8142b',.5,key='seat')
    for x in(-1.4,-.7,0,.7,1.4): box((.52,.46,.06),st,(x,.02,.42),bev=.02);box((.52,.06,.50),st,(x,.29,.72),bev=.02)
    box((8,3,.1),mat('#5d6675',.95,key='concs'),(0,.2,-.05));h=him();A=Man('toon-p6',skin='#eab893',hair='#a4562a',shirt='#c8142b',**FN);B=Man('toon-d2',skin='#7d4c31',hair='#17110f',shirt='#31508f',**FN);p_=pie()
    def fr(t):
        bounce(R,t,.05);bite=max(math.exp(-((t-x)/.22)**2) for x in(.55,1.75,2.95));gaze(h.at(0,0,0),'seated_idle',t,(.05,-3.2,1.25),loop=True);m=h.near('Head',(0,-.235,-.055));P=m.lerp(h.near('Spine01',(.02,-.42,.06)),1-bite);p_.location=P+Vector((0,-.02,0));p_.rotation_euler=(math.radians(20+40*bite),0,0);[h.reach(sd,P+Vector((g*.115,.03,-.05)),(g,.1,-1)) for sd,g in(('L',1),('R',-1))];h.feel('oh' if bite>.55 else ('happy','grin')[int(t*6)%2])
        A.at(-.72,.0,10).pose('seated_idle',t+1,loop=True,look=(38 if t>.6 else 0,0));A.feel('shock' if t>.6 else 'happy');B.at(.72,.0,-10).pose('seated_idle',t+2,loop=True,look=(0 if t<1. else -34,0));B.feel('happy' if t<1. else 'oh');q=ease(t/d);cam(mix((.35,-3.55,1.45),(.05,-2.9,1.32),q),(0,0,1.10),28,shake=.01,t=t,f=5)
    return fr
def s_lost(d):
    R=night();A=[mate(i) for i in(0,3,1)]
    def fr(t):
        bounce(R,t,.22,2.4)
        for i,m in enumerate(A): m.at((-.55,.55,.02)[i],(46.6,47.0,48.2)[i]-t*.5,(8,-10,0)[i]).pose('slump_walk' if i!=1 else 'dejected',t+i*.6,look=(0,-8));m.feel(('sad','worry','sad')[i])
        q=ease(t/d);cam(mix((.2,42.9,1.2),(0,42.7,1.3),q),(0,47,1.22),28,shake=.012,t=t,f=6)
    return fr
def paper(w=.62,rot=(0,0,0),loc=(0,0,0)):
    """a front page with the team photo on it, facing -y"""
    f=kib.W+'/006/front.png';h=w*1.32;pg=mat('#f4efe0',.9,key='npg');ik=flat('#17181b',1.);O=[box((w,.012,h),pg,(0,0,0)),box((w*.92,.004,h*.17),mat('#c8142b',.8,key='nrd'),(0,-.007,h*.38)),words3d('FOOTBALL',w*.21,flat('#ffffff',1.),(0,-.011,h*.38),depth=0),words3d('WHO IS HE?',w*.20,ik,(0,-.009,h*.20),depth=0),plane(w*.92,h*.50,mat(tex=f,rough=.9,spec=.05,key='front') if os.path.exists(f) else mat('#8893a8',.9,key='nof'),(0,-.009,-h*.13),(90,0,0))]+[box((w*.92,.003,.008*w*2),mat('#8b8779',1,key='nln'),(0,-.007,-h*(.42+.025*i))) for i in range(3)]
    g=under(O,0,loc);g.rotation_euler=[math.radians(a) for a in rot];return g
def s_papers(d):
    kib.FOG[0]=None;sky('#ffe9c4','#8fc4f0',.8);light('AREA',(-2.4,-3.6,3.4),(0,0,1.4),230,'#fff0d6',2.);light('AREA',(2.8,-1.5,2.6),(0,0,1.4),110,'#d5e6ff',1.6,shadow=False);plane(20,20,mat('#8d8f96',.95,key='pvm'));box((6,.2,5),mat('#1f5a4a',.8,key='kio'),(0,1.55,2.5))
    for r in range(4):
        box((4.6,.18,.04),mat('#c79a5b',.7,key='shf'),(0,1.36,.33+r*.93))
        for c in range(5): paper(.60,(-6,0,0),(-1.36+c*.68,1.34,.77+r*.93))
    h=hcoat();S_=Skirt();n=paper(.46)
    def fr(t):
        up=ease(rng(t,.45,.9));gaze(h.at(0,0,0),'idle',t,mix((0,-.8,1.05),(.05,-2.7,1.52),up));P=h.near('Spine01',(0,-.36,-.10));n.location=P;n.rotation_euler=(math.radians(-8),0,0);[h.reach(sd,P+Vector((g*.245,.03,-.06)),(g,.3,-1)) for sd,g in(('L',1),('R',-1))];S_.at(h);h.feel('look_l' if False else 'happy' if t<.6 else 'blink' if 1.7<t<1.8 else 'grin');q=ease(t/d);cam(mix((.5,-3.5,1.55),(.03,-2.55,1.5),q),mix((0,0,1.45),(0,0,1.36),q),28,shake=.01,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#ff9a8a','#c8142b',.8);cyc('#d81f36');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#ffd9d0',1.4,shadow=False);h=him();a=mate(1);b=mate(4);gaze(a.at(-.56,.55,16),'idle',.4,(-.02,-.6,1.6));a.feel('shock');gaze(b.at(.58,.60,-16),'idle',1.,(.02,-.6,1.6));b.feel('angry');gaze(h.at(0,-.15,0),'idle',.3,(0,-3.1,1.5));fold(h);h.feel('smug');cam((.0,-3.1,1.42),(0,0,1.62),35,f=6,focus=(0,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('l8')+1.35;w=word
    C=[('photo',s_photo,0),('him',s_him,w('l1','And')-.06),('guards',s_guards,s('l2')-.1),('wait',s_wait,s('l3')-.1),('boots',s_boots,w('l3','with')-.06),('out',s_out,s('l4')-.1),('off',s_off,w('l4','he')-.10),('walk',s_walk,w('l4','and')-.08),('spot',s_spot,s('l5')-.1),('press',s_press,w('l5','But')-.06),('fold',s_fold,s('l6')-.1),('pie',s_pie,s('l7')-.1),('lost',s_lost,s('l8')-.1),('papers',s_papers,w('l8','But')-.06)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
