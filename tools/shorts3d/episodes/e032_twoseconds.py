# 032 · Sent off after two seconds (Sunday league, October 2000). Words in e032_twoseconds.json.
from sets import *
SKY=dict(shirt='#3aa7e0',trim='#ffffff',shorts='#ffffff',socks='#3aa7e0',boots='#17181b',ink='#ffffff',chest=None)
ORA=dict(shirt='#f07a1c',trim='#17181b',shorts='#17181b',socks='#f07a1c',boots='#17181b',ink='#17181b',chest=None)
BLK=dict(shirt='#1b1c22',trim='#f4f4f2',shorts='#1b1c22',socks='#1b1c22',boots='#17181b',chest=None)
def him(): return Man('toon-p5',skin='#eab48c',hair='#7a4a26',**SKY,number=9)
def mate(i): b,s,h,n=[('toon-p6','#e0a67e','#2a1a12',4),('toon-d1','#7d4c31','#17110f',7),('toon-p2','#eab892','#b5813f',11)][i];return Man(b,skin=s,hair=h,**SKY,number=n)
def opp(i): b,s,h,n=[('toon-p3','#d99a72','#2a1a12',10),('toon-p1','#8f5a3a','#17110f',8)][i];return Man(b,skin=s,hair=h,**ORA,number=n)
def ref(): return Man('toon-p2',skin='#e8b08a',hair='#5b5048',**BLK)
def quick():
    q=kib.S.eevee;q.taa_render_samples=3;q.use_gtao=False;q.use_soft_shadows=False;kib.S.camera.data.dof.use_dof=False;kib.S.render.resolution_percentage=90
def tree(x,y,h,c):
    cyl(.28,h*.5,mat('#6b4a30',.9,key='tr'),(x,y,h*.25),seg=8);m=mat(c,.9,spec=.05,key='lf'+c)
    for a,b,z,r in((0,0,.68,.30),(-.2,.05,.55,.22),(.21,-.04,.57,.23),(.03,-.1,.86,.2)): sph(h*r,m,(x+a*h,y+b*h,h*z),seg=8)
def park(g=True):
    quick();sky('#e4f1f8','#79b6e4',.95);light('SUN',(-9,-12,16),(0,0,0),3.1,'#fff1d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.9,'#cfe6ff',shadow=False);plane(500,500,mat('#5a9a44',.95,spec=.03,key='far'),(0,0,-.03));pitch('pitch')
    if g: goal(52.5,1)
    r=random.Random(4)
    for i in range(17): tree(-48+i*6+r.uniform(-1.5,1.5),64+r.uniform(-3,6),r.uniform(8,13),r.choice(['#3f7f3a','#4f9142','#c98a2c','#6f9a3a','#b5652a']))
    for i in range(6): box((3,.08,1.0),mat('#e9e6dc',.8,key='fn'),(-20+i*8,57,.5))
def card(c='#e3121f',k=1.): return box((.10*k,.008,.145*k),flat(c,1.05),(0,0,0))
def clock(loc,size=1.,states=('00:02',)):
    r=D.objects.new('ck',None);kib.S.collection.objects.link(r);r.location=loc;r.scale=(size,)*3;box((2.5,.28,1.0),mat('#20242e',.5,key='ckb'),(0,.16,0),bev=.05,parent=r);box((2.34,.05,.84),mat('#07090d',.4,key='ckd'),(0,.0,0),parent=r);W_=[words3d(s,.86,flat('#ff4a3a',1.25),(0,-.04,-.02),depth=0,parent=r) for s in states]
    def f(i): [show(o,k==i) for k,o in enumerate(W_)]
    f(0);f.root=r;return f
def whistle(): return under([cyl(.022,.028,mat('#d7a21e',.3,.6,key='whb'),(0,0,0),(0,90,0),seg=14),box((.026,.055,.016),mat('#d7a21e',.3,.6,key='whb'),(0,.03,.012))])
def hold(r,c,k,off=(-.20,-.18,.36)):
    r.reach('R',r.joint('RightHand').lerp(r.near('Head',off),k),(-1,.1,-.2));r.grip((.3,.7));c.location=r.joint('RightHand')+Vector((0,-.05,.17));c.rotation_euler=(0,.08,.12)
def rings(n=4,c='#ffe14a'):
    m=flat(c,1.15);m.shadow_method='NONE'
    return [tube([(0,math.cos(a/28*6.2832),math.sin(a/28*6.2832)) for a in range(28)],.05,m,True) for _ in range(n)]
def ringsat(R,p,q,t,on=True,s0=.05,s1=.24):
    for i,o in enumerate(R): u=(t*2.6+i/len(R))%1;show(o,on);o.location=Vector(p).lerp(Vector(q),u);o.scale=(mix(s0,s1,u),)*3
def bleep():
    return under([box((.34,.03,.135),flat('#0b0c10',1.),(0,0,0)),words3d('BLEEP',.115,flat('#ffffff',1.1),(0,-.018,-.002),depth=0)])
def s_card(d):
    park();r=ref();a=him();b=Ball('ball_classic');c=card(k=1.25);C=clock((0,3.2,3.15),1.0);M=mate(0)
    def fr(t):
        r.at(-.46,.2,16).pose('idle_relaxed',t);r.feel('stare');hold(r,c,out(.55+t/.3));a.at(.46,.35,-16).pose('idle_relaxed',t,look=(-6,0));a.feel('shock');k=ease(rng(t,.5,.8));[a.reach(s,a.joint(n).lerp(a.near('Spine01',(q*.36,-.36,-.0)),k),(q*.4,.4,-1)) for s,n,q in(('L','LeftHand',1),('R','RightHand',-1))]
        b.at((.02,-.32,.11));M.at(1.5,4.2,-20).pose('idle',t);M.feel('shock');cam(mix((.3,-4.9,1.5),(0,-4.35,1.6),ease(t/d)),(0,.5,1.55),29,shake=.012,t=t)
    return fr
def s_ball(d):
    park();a=him();b=Ball('ball_classic');blades(0,-.6,1.5,6000);r=ref()
    def fr(t):
        a.at(.10,.75,0).pose('idle_relaxed',t,look=(0,14),lean=4);a.feel('worry' if t>.5 else 'oh');k=ease(rng(t,.1,.4));a.reach('R',a.joint('RightHand').lerp(a.near('Spine01',(-.16,-.46,-.12)),k),(-1,.2,-.6));a.reach('L',a.joint('LeftHand').lerp(a.near('Spine01',(.34,-.34,-.06)),k),(1,.3,-.8));r.at(-.95,1.9,25).pose('idle_relaxed',t);b.at((0,-.55,.11));cam(mix((-.5,-2.95,.42),(-.25,-2.6,.55),ease(t/d)),(.03,.4,.92),25,shake=.01,t=t)
    return fr
def s_next(d):
    park();r=ref();a=him();b=Ball('ball_classic',r=.14);L=[mate(0),mate(1),opp(0),opp(1)]
    def fr(t):
        r.at(-.30,.2,0).pose('idle_relaxed',t);a.at(.34,.25,-4).pose('ready_shuffle',t);a.feel('happy');b.at((0,-.8,.14))
        for i,m in enumerate(L): m.at((-3.4,3.2,-2.0,2.2)[i],(3.5,4.2,-3.6,-4.4)[i],(0,0,180,180)[i]).pose('ready_shuffle' if i%2 else 'idle',t+i*.6)
        q=ease(t/d);cam(mix((-3.4,-12.5,5.4),(-.5,-4.4,1.75),q),mix((0,2,1.2),(.02,.3,1.05),q),27,shake=.012,t=t)
    return fr
def s_wait(d):
    park();r=ref();a=him();w=whistle();M=mate(1)
    def fr(t):
        r.at(-.34,.1,10).pose('idle_relaxed',t,look=(0,mix(14,0,ease(rng(t,.3,.7)))));r.reach('R',r.joint('RightHand').lerp(r.near('Head',(-.05,-.23,-.12)),ease(rng(t,.5,1.3))),(-1,.1,-.7));w.location=r.joint('RightHand')+Vector((.03,-.08,.05));r.feel('think');a.at(.33,.12,-5+4*math.sin(t*5)).pose('ready_shuffle',t*1.2,look=(0,0));a.feel('grin' if not .7<t<.8 else 'blink');M.at(1.35,3.6,0).pose('ready_shuffle',t);cam(mix((.3,-3.6,1.5),(.05,-3.2,1.55),ease(t/d)),(0,.1,1.38),30,shake=.012,t=t)
    return fr
def s_blow(d):
    park(False);r=ref();a=him();w=whistle();R=rings(4)
    def fr(t):
        on=t>.55;r.at(-.26,0,34).pose('idle_relaxed',t,look=(0,0),lean=-4+8*ease(rng(t,.45,.6)));r.feel('oh' if on else 'think');r.head(w,r.mouth(.03),(0,0,0));w.rotation_mode='XYZ';w.rotation_euler=(0,0,math.radians(34));p=r.near('Head',(0,-.21,-.05));q=Vector((.30,.10,1.60));ringsat(R,p+Vector((.05,-.05,0)),q,t,on,.03,.13);a.at(.50,.22,-22).pose('idle_relaxed',t);a.feel('happy' if not on else 'shock');cam(mix((.16,-2.35,1.56),(.06,-2.0,1.56),ease(t/d)),(.08,0,1.50),29,shake=.006+.02*on,t=t*3)
    return fr
def s_ear(d):
    park();r=ref();a=him();w=whistle();R=rings(5)
    def fr(t):
        k=out(rng(t,.05,.22));sh=k*2.2*math.sin(t*70);r.at(-.42,-.02,78).pose('idle_relaxed',t,lean=6);r.feel('oh');r.head(w,r.mouth(.03),(0,0,0));w.rotation_mode='XYZ';w.rotation_euler=(0,0,math.radians(78));a.at(.20+.08*k,.0,0).pose('idle_relaxed',t,turn=[('Spine02',(0,1,0),16*k+sh),('Head',(0,1,0),10*k+sh)]);a.feel('oh' if t<.12 else 'shock');m=r.near('Head',(0,-.24,-.05));e=a.near('Head',(-.14,-.02,.03));ringsat(R,m,e,t*1.3,True,.03,.15);cam(mix((.0,-2.95,1.55),(.03,-2.55,1.57),ease(t/d)),(-.02,0,1.47),30,shake=.03,t=t*3)
    return fr
def s_swore(d):
    park();r=ref();a=him();B=bleep();M=mate(0)
    def fr(t):
        g=t>d-.98;a.at(.05,0,-3).pose('idle_relaxed',t,lean=5 if g else -2,look=(0,-3+(3*math.sin(t*30) if g else 0)));a.feel('shout' if g else 'angry' if t>.5 else 'shock');k=1-ease(rng(t,d-1.1,d-.9));a.reach('R',a.joint('RightHand').lerp(a.near('Head',(-.20,-.04,.0)),k),(-1,.1,-.5));B.location=a.near('Head',(0,-.27,-.085));pop(B,t,d-.86,.14,.8);B.rotation_euler=(0,.05*math.sin(t*40),0);r.at(-.72,.9,34).pose('idle_relaxed',t);r.feel('oh' if t<d-.8 else 'shock');M.at(.95,2.6,-10).pose('idle',t);M.feel('oh');cam(mix((.2,-2.3,1.52),(.04,-1.75,1.55),ease(t/d)),(.0,0,1.47),31,shake=.012+.02*g,t=t*2)
    return fr
def s_red(d):
    park(False);r=ref();c=card(k=1.5)
    def fr(t):
        r.at(.10,0,-4).pose('idle_relaxed',t,lean=3);r.feel('angry');hold(r,c,out(rng(t,.02,.24)),(-.17,-.34,.22));c.location+=Vector((0,-.02,.04));cam(mix((-.12,-2.6,1.42),(-.02,-2.15,1.55),ease(t/d)),(0,0,1.58),29,shake=.012+.04*math.exp(-abs(t-.2)*9),t=t*2)
    return fr
def s_old(d):
    park();a=him();b=Ball('ball_classic',r=.13);C=clock((0,3.6,3.2),1.05,('00:00','00:01','00:02'));L=[mate(0),mate(1),opp(0)]
    def fr(t):
        C(0 if t<.35 else 1 if t<.75 else 2);C.root.scale=(1.05*(1+.10*math.exp(-abs(t-.8)*8)),)*3;b.at((0,1.2,.13));a.at(.35-.10*t,.9-.75*t,-8).pose('slump_walk',t);a.feel('sad')
        for i,m in enumerate(L): m.at((-1.15,1.45,-.35)[i],(2.3,2.6,3.3)[i],(24,-22,5)[i]).pose('idle_relaxed',t+i);m.feel(('shock','oh','shock')[i])
        cam(mix((-.4,-5.4,1.6),(.1,-4.9,1.6),ease(t/d)),(0,1,1.72),28,shake=.012,t=t)
    return fr
def room():
    kib.FOG[0]=None;sky('#8a8f96','#5a6470',.6);w=mat('#d9b26a',.9,key='rw2');box((9,.2,6),w,(0,1.2,3));box((9,9,.1),mat('#7a5a40',.9,key='rf2'),(0,0,-.05));box((9,.06,.16),mat('#f4efe2',.8,key='sk'),(0,1.08,.08));light('AREA',(-1.6,-2.8,3.4),(0,0,1.2),330,'#fff0d8',1.4);light('AREA',(2.6,-1.5,2.6),(0,0,1.2),150,'#cfe2ff',1.4,shadow=False)
def s_fine(d):
    room();a=him();pa=mat('#fbf8ee',.85,key='pap');ln=flat('#8a8f98',.9);P=under([box((.34,.006,.46),pa),words3d('FINE',.135,flat('#d0202c',1.),(0,-.006,.13),depth=0)]+[box((.25 if i<4 else .14,.002,.010),ln,(0 if i<4 else -.055,-.005,.035-.045*i)) for i in range(5)])
    def fr(t):
        a.at(0,0,0).pose('idle_relaxed',t,look=(0,10));k=out(.3+t/.25);p=a.near('Spine01',(0,-.40,.09-.2*(1-k)));P.location=p;P.rotation_euler=(math.radians(-6),0,.03*math.sin(t*20));a.reach('L',p+Vector((.19,.05,-.07)),(1,.3,-.7));a.reach('R',p+Vector((-.19,.05,-.07)),(-1,.3,-.7));a.feel('shock');cam(mix((.2,-2.6,1.55),(.05,-2.3,1.56),ease(t/d)),(0,0,1.37),30,shake=.008,t=t)
    return fr
def s_ban(d):
    room();a=him();wd=mat(tex=tx('wood'),uvscale=(1.4,.8),rough=.8,key='sbw');box((2.6,.42,.08),wd,(0,.12,.42));[box((.1,.36,.38),wd,(x,.12,.19)) for x in(-1.,1.)];r=D.objects.new('cal',None);kib.S.collection.objects.link(r);r.location=(0,1.05,2.12);box((1.5,.04,1.42),mat('#fdfbf4',.8,key='cp'),parent=r);box((1.5,.05,.34),mat('#d0202c',.7,key='ch'),(0,-.01,.56),parent=r);words3d('35 DAYS',.27,flat('#ffffff',1.),(0,-.045,.555),depth=0,parent=r);X=[]
    for i in range(35):
        x=-.63+(i%7)*.21;z=.27-(i//7)*.205;box((.18,.01,.175),mat('#dfe5ec',.8,key='cc'),(x,-.022,z),parent=r);g=under([box((.15,.008,.026),flat('#d0202c',1.),(0,0,0),(0,s*45,0)) for s in(-1,1)]);g.parent=r;g.location=(x,-.034,z);X.append(g)
    b=Ball('ball_classic')
    def fr(t):
        a.at(0,.0,0).pose('seated_idle',t,look=(0,6 if t<1.4 else 0));a.feel('sad' if t<1.5 else 'flat');b.at((.62,-.25,.11));n=int(max(0,t-.2)*22)
        for i,o in enumerate(X): show(o,i<n)
        cam(mix((.35,-4.7,1.45),(0,-4.25,1.45),ease(t/d)),(0,.2,1.10),29,shake=.008,t=t)
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffe2b0','#f0901c',.85);cyc('#f39a1e');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),260,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#fff0dc',1.4,shadow=False);r=ref();a=him();c=card(k=1.5);r.at(-.40,.25,14).pose('idle_relaxed',.3);r.feel('stare');r.reach('L',r.near('Head',(.33,-.16,-.08)),(1,.2,-.8));r.grip((.7,.3));c.location=r.joint('LeftHand')+Vector((.01,-.05,.17));c.rotation_euler=(0,.10,0);a.at(.36,-.1,-10).pose('idle_relaxed',.6,look=(-8,0));a.feel('shock');cam((.0,-3.2,1.46),(.0,0,1.60),36,f=8,focus=(0,0,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l7']['e']+1.35
    C=[('card',s_card,0),('ball',s_ball,w('l1','And')-.06),('next',s_next,s('l2')-.1),('wait',s_wait,w('l2','waiting')-.06),('blow',s_blow,s('l3')-.1),('ear',s_ear,w('l3','right')-.06),('swore',s_swore,s('l4')-.1),('red',s_red,s('l5')-.1),('old',s_old,s('l6')-.1),('fine',s_fine,s('l7')-.1),('ban',s_ban,w('l7','and')-.06)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
