# 019 · The keeper who celebrated too early (a saved penalty that spun back over the line).
from sets import *
YEL=dict(shirt='#ffd81a',trim='#17181b',shorts='#17181b',socks='#ffd81a',boots='#f4f4f2',long=True,number=1,gloves='#f4f4f4')
RED=dict(shirt='#d0202c',trim='#ffffff',shorts='#ffffff',socks='#d0202c',boots='#17181b',ink='#ffffff')
P_=[('toon-p3','#8f5a3a','#15100e'),('toon-p1','#b27a50','#17110f'),('toon-d1','#7d4c31','#120e0c'),('toon-p5','#c18a5e','#1b1310'),('toon-d3','#a9714a','#1b1310')]
def man(i,n): b,s,h=P_[i%5];return Man(b,skin=s,hair=h,**{**RED,'number':n})
def kp(): return Man('toon-p6',skin='#bd8558',hair='#17110f',**YEL)
def ground(st='N',mood=None):
    sky('#d8f0ff','#2f8fe0',.95);light('SUN',(-9,-12,16) if 'S' not in st else (-9,12,16),(0,0,0),3.3,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');mat('#5f92cc',1,glow=.28,spec=0,key='bkw');R=[]
    for s in st: R+=stand(s,rows=12,crowd=('crowd_mixed_0','crowd_red_0','crowd_mixed_1','crowd_yellow_0'),roof=False,board='#123a7a')
    return R
def spin(b,p,a): b.at(p,(-1,.12,0,a));return b      # turns towards the goal at +y
def aim(m,clip,t,P,dn=0,w=1.,**k):
    """pose him, then turn his head so the face points at P (w=how much); dn=extra degrees down"""
    m.pose(clip,t,**k);h=m.joint('Head');v=m.near('Head',(0,-1,0))-h;g=Vector(P)-h;dg=math.degrees;y=dg(math.atan2(g.y,g.x)-math.atan2(v.y,v.x));y=(y+180)%360-180;e=dg(math.atan2(v.z,math.hypot(v.x,v.y))-math.atan2(g.z,math.hypot(g.x,g.y)));return m.pose(clip,t,look=(max(-65,min(65,y))*w,max(-30,min(30,e))*w+dn),**k)
def beat(m,t,f=3.2,amp=1.):
    m.grip(1.)
    """bangs his chest, one fist then the other"""
    for sd,g,p in(('R',-1,0),('L',1,.5)):
        k=abs(math.sin(3.1416*(t*f/2+p)))*amp;m.reach(sd,m.near('Spine01',(g*mix(.09,.27,k),mix(-.235,-.44,k),mix(.25,.30,k))),(g*1.,.05,-.55))
def bob(a,b,h,u): return Vector((mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)+4*h*u*(1-u)))
def s_save(d):
    R=ground('N');goal(52.5,1);k=kp();b=Ball('ball_classic',r=.13)
    def fr(t):
        c=.34;w=t-c;bounce(R,t,.05 if w<0 else .16,1.8);j=ease(rng(t,0,c));rec=max(0,w)and math.exp(-w*3)*math.sin(min(1.57,w*14))
        k.at(mix(-.30,0,j),51.3+.22*rec,0,.16*math.sin(3.1416*rng(t,.05,.75))).pose('ready_shuffle',t*.7,lean=8-14*rec if w>0 else 8,look=(0,-4 if w<0 else -16*ease(rng(w,.0,.3))))
        q=k.near('Spine01',(0,-.36,-.10))
        for sd,g in(('R',-1),('L',1)): o=ease(rng(w,.1,.5));k.reach(sd,k.near('Spine01',(g*mix(.24,.50,o),mix(-.36,-.22,o),mix(.10,.34,o))),(g*1.,.1,-.7))
        k.feel('stare' if w<-.1 else 'shout' if w<.25 else 'oh' if w<.6 else 'grin')
        H=Vector((.0,50.90,1.22))
        p=Vector((.55,46.6,.35)).lerp(H,rng(t,-.12,c)) if w<0 else Vector((H.x+.85*(1-math.exp(-4*w)),H.y-.75*w,H.z+4.3*w-3.2*w*w))
        spin(b,p,t*8 if w<0 else -t*20);sq=math.exp(-abs(w)*22);b.o.scale=(.13*(1+.18*sq),.13*(1-.32*sq),.13*(1+.18*sq));z=ease(rng(t,.55,d));cam(mix((.35,47.35,1.12),(.10,46.6,1.25),z),mix((.02,51.3,1.14),(.12,51.3,1.52),z),27,shake=.012+.05*math.exp(-max(0,w)*7)*(w>0),t=t*1.6,f=5,focus=(0,51.1,1.3))
    return fr
def s_turn(d):
    R=ground('N');goal(52.5,1);k=kp();b=Ball('ball_classic',r=.17)
    def fr(t):
        bounce(R,t,.16,1.9);y=48.9-t*2.5;tr=ease(rng(t,0,.42));k.at(-.28,y,mix(150,4,tr)).pose('run',t*.92,look=(0,2));k.feel('grin' if t<1.25 else 'shout')
        if t>.38: beat(k,t-.38)
        p=Vector((mix(.75,1.05,t/d),mix(50.2,48.4,t/d),1.9+1.9*math.sin(3.1416*rng(t,-.35,d+.75))));spin(b,p,-t*15)
        cy=y-4.15-.35*(1-ease(t/d));cam((mix(.30,.12,t/d),cy,1.35),(.12,y+1,1.52),27,shake=.03,t=t*1.5,f=5,focus=(-.28,y,1.4))
    return fr
def curl(r,c='#ffe14a',a0=205,a1=-15,th=.028):
    """a curved arrow round the ball, over the top towards +y"""
    g=D.objects.new('curl',None);kib.S.collection.objects.link(g);pt=[(0,r*math.cos(math.radians(a0+(a1-a0)*i/40)),r*math.sin(math.radians(a0+(a1-a0)*i/40))) for i in range(41)];m=flat(c,1.15);tr=Trail(pt,th,c);tr.o.parent=g;h=cyl(th*3.1,th*6.5,m,(0,0,0),r2=0.,seg=20,parent=g)
    def at(p,u):
        g.location=p;tr.at(max(.01,u));a=math.radians(a0+(a1-a0)*u);h.location=(0,r*math.cos(a),r*math.sin(a));h.rotation_euler=(math.atan2(-math.sin(a)*0-(-math.cos(a)),1e-9)*0+(a-math.pi if True else 0),0,0);h.hide_render=u<.03
    at.g=g;return at
def s_spin(d):
    R=ground('W');b=Ball('ball_classic',r=.30);A=curl(.44)
    def fr(t):
        bounce(R,t,.12,1.8);p=Vector((0,46,3.6-.25*t*t));spin(b,p,t*11);A(p,ease(rng(t,.25,.85)));q=ease(t/d);cam(mix((2.55,45.6,3.0),(2.15,46.25,3.15),q),mix((0,46,3.42),(0,46.02,3.05),q),33,shake=.01,t=t,f=4,focus=p)
    return fr
def s_once(d):
    R=ground('S');k=kp();b=Ball('ball_classic',r=.15);blades(.1,47.2,2.2,12000)
    def fr(t):
        bounce(R,t,.12,1.8);c=.70;gz=.15;w=t-c;k.at(-.75,43.2-t*1.5,0).pose('run',t*.9);k.feel('grin')
        for sd,g in(('R',-1),('L',1)): k.reach(sd,k.near('Head',(g*.52,-.02,.30+.06*math.sin(t*10))),(g*1.,.1,-.4))
        p=Vector((.18,47.35-.10*t,gz+3.6*max(0,c-t)+2.2*max(0,c-t)**2)) if w<0 else Vector((.18,47.28-.12*w,gz+max(0,3.3*w-4.4*w*w)))
        spin(b,p,t*13);sq=math.exp(-abs(w)*24);b.o.scale=(.15*(1+.15*sq),.15*(1+.15*sq),.15*(1-.28*sq));cam(mix((.35,49.9,.42),(.15,49.6,.5),t/d),mix((-.02,46,.62),(-.02,46,.70),t/d),27,shake=.012+.02*math.exp(-max(0,w)*8)*(w>0),t=t,f=6,focus=(.18,47.3,.4))
    return fr
def s_twice(d):
    R=ground('N');goal(52.5,1);k=kp();b=Ball('ball_classic',r=.17)
    def fr(t):
        bounce(R,t,.14,1.8);c=.72;w=t-c;aim(k.at(-.36,42.6,8),'idle',t,(.30,39.6,1.6));beat(k,t);k.feel('grin' if t<.95 else 'laugh');gz=.17
        z=gz+(1.7*(1-((c-t)-.30)**2/.30**2*.25) if False else max(0,5.2*(c-t)-5.2*(c-t)**2)) if w<0 else gz+max(0,2.4*w-3.6*w*w);spin(b,(.62,46.3-.1*t,z),t*12)
        q=ease(t/d);cam(mix((.38,39.5,1.62),(.30,39.75,1.58),q),(.10,42.6,1.36),30,shake=.012,t=t,f=9,focus=(-.2,43,1.4))
    return fr
def s_roll(d):
    R=ground('N');goal(52.5,1);b=Ball('ball_classic',r=.15);blades(.1,47.2,2.4,14000);ar=flat('#ffe14a',1.1);A=arrow(1.5,.20,.46,ar,.02)
    def fr(t):
        bounce(R,t,.08);y=47.3-.55*max(0,min(t,.55))+.5*min(t,.55)**2*.9 if t<.55 else 47.13+.95*(t-.55)**2;spin(b,(.1,y,.15),t*11);u=out(rng(t,.72,1.0));A.location=(.1+.42,y+.1,.09);A.rotation_euler=(0,0,math.radians(90));A.scale=(max(.01,u),max(.01,u),1);show(A,u>.02)
        q=ease(t/d);cam(mix((.75,44.85,.62),(.45,45.1,.78),q),mix((.12,49,.08),(.08,49.5,.10),q),30,shake=.01,t=t,f=6,focus=(.1,y,.15))
    return fr
def s_chest(d):
    R=ground('N');goal(52.5,1);k=kp()
    def fr(t):
        bounce(R,t,.16,2.);aim(k.at(0,38,-6),'idle',t,(-.35+.25*math.sin(t*5),36,1.45),-3,lean=-5);beat(k,t+.1,3.6);k.feel('shout' if int(t*3)%3<2 else 'grin');q=ease(t/d);cam(mix((-.55,35.9,1.22),(-.2,36.15,1.30),q),(0,38,1.42),32,shake=.03,t=t*1.6,f=3.6,focus=(0,37.8,1.5))
    return fr
def s_crowd(d):
    R=ground('S');k=kp()
    def fr(t):
        bounce(R,t,.22,2.2);k.at(0,-45.5,0).pose('idle',t*1.5,look=(12*math.sin(t*4),-4))
        for sd,g in(('R',-1),('L',1)): k.reach(sd,k.near('Head',(g*.60,-.02,.42+.06*math.sin(t*11))),(g*1.,.1,-.4))
        q=ease(t/d);cam(mix((.55,-42.0,.75),(.15,-42.5,.95),q),(0,-46,1.75),26,shake=.02,t=t,f=6)
    return fr
def s_behind(d):
    R=ground('N');goal(52.5,1);k=kp();b=Ball('ball_classic',r=.18)
    def fr(t):
        bounce(R,t,.10,1.8);aim(k.at(-.36,45.4,4),'idle',t,(.38,42.3,1.7));beat(k,t);k.feel('laugh' if t<.5 else 'grin');spin(b,(.62,49.3+t*1.25,.18),t*9);q=ease(t/d);cam(mix((.42,42.2,1.75),(.36,42.5,1.72),q),(.12,46.2,1.10),28,shake=.012,t=t,f=9,focus=(-.2,46,1.4))
    return fr
def s_line(d):
    R=ground('W');goal(52.5,1);b=Ball('ball_classic',r=.13);blades(.2,52.3,1.7,13000)
    def fr(t):
        bounce(R,t,.05);y=52.2+t*.65;spin(b,(.15,y,.13),t*8);cam(mix((2.05,52.0,.30),(1.75,52.6,.40),ease(t/d)),(.1,mix(52.42,53.32,t/d),.20),36,shake=.01,t=t,f=3.6,focus=(.15,y,.13))
    return fr
def s_saw(d):
    R=ground('N');goal(52.5,1);k=kp()
    def fr(t):
        bounce(R,t,.10);u=ease(rng(t,.18,.42));aim(k.at(0,42,0),'idle',t,mix((.28,40,1.6),(1.9,40.4,1.5),u));beat(k,min(t,.4),3.2,1);k.feel('grin' if t<.26 else 'flat' if t<.5 else 'oh');q=ease(t/d);cam(mix((.25,39.75,1.55),(.32,40.1,1.56),q),(.02,42,1.44),34,shake=.01,t=t,f=3.6)
    return fr
def s_others(d):
    R=ground('E');A=[man(i,(9,7,10,4)[i]) for i in range(4)]
    def fr(t):
        bounce(R,t,.22,2.3)
        for i,m in enumerate(A): m.at((0,.55,-.1,.75)[i],(-1.05,-.38,.42,1.15)[i],(-74,-84,-96,-108)[i],.30*abs(math.sin(t*6.5+i*1.1)));aim(m,'idle',t+i,(-5.4,0,1.5));[m.reach(sd,m.near('Head',(g*(.34+.05*i%.12),-.06,.42+.09*math.sin(t*9+i+g))),(g*1.,.1,-.4)) for sd,g in(('R',-1),('L',1)) if i!=2 or g<0];m.feel(('laugh','grin','shout','laugh')[i])
        q=ease(t/d);cam(mix((-5.9,-.4,1.05),(-5.3,.1,1.25),q),(0,.05,1.28),25,shake=.02,t=t,f=6)
    return fr
def s_look(d):
    R=ground('S');goal(52.5,1,back=False);k=kp();b=Ball('ball_classic',r=.13)
    def fr(t):
        bounce(R,t,.08);u=ease(rng(t,.30,.68));v=ease(rng(t,.18,.5));aim(k.at(.14,51.25,mix(8,178,u)),'idle',t,(-.12,54.3,.95),0,1. if u>.6 else 0.);k.feel('worry' if u<.6 else 'shock');spin(b,(-.26,52.8,.13),0)
        q=ease(t/d);cam(mix((-.10,54.5,.55),(-.06,54.42,.56),q),mix((.0,51.2,.96),(.0,51.2,.92),q),26,shake=.012,t=t,f=7,focus=(.1,51,1.4))
    return fr
def s_ref(d):
    R=ground('N');goal(52.5,1);r=Man('toon-p3',skin='#8f5a3a',hair='#15100e',shirt='#1d2027',trim='#ffffff',shorts='#1d2027',socks='#1d2027',boots='#17181b',chest=None)
    def fr(t):
        bounce(R,t,.08);k_=ease(rng(t,.0,.22));aim(r.at(0,49,-8),'idle',t,(-.45,46.2,1.5));r.reach('R',r.joint('RightHand').lerp(r.near('Spine01',(-.56,-.48,.40)),k_),(-1,.2,-.6));r.feel('shout');q=ease(t/d);cam(mix((-.55,46.0,1.35),(-.35,46.3,1.42),q),(-.05,49,1.32),29,shake=.012,t=t,f=5)
    return fr
def s_lost(d):
    R=ground('N');goal(52.5,1);k=kp();A=[man(i,(9,7,10)[i]) for i in range(3)]
    def fr(t):
        bounce(R,t,.18,2.2);aim(k.at(-.05,44,4),'idle',t*.7,(.2,40.6,1.2),0,lean=6)
        for sd,g in(('R',-1),('L',1)): k.reach(sd,k.near('Head',(g*.17,-.03,.09)),(g*1.,-.2,-.05))
        k.feel('worry')
        for i,m in enumerate(A): m.at((-1.35,1.25,.55)[i],(48,47.4,49.6)[i],(12,-14,0)[i],.2*abs(math.sin(t*6+i))).pose(('celebrate_jump','celebrate_roar','celebrate_fist')[i],(t*.9+i*.3)%1.6,loop=False,inplace=True);m.feel(('laugh','shout','grin')[i])
        q=ease(t/d);cam(mix((.35,40.3,1.45),(.1,40.8,1.5),q),(0,44,1.32),28,shake=.012,t=t,f=5)
    return fr
def s_end(d):
    R=ground('N');goal(52.5,1);k=kp();b=Ball('ball_classic',r=.125)
    def fr(t):
        bounce(R,t,.08);u=ease(rng(t,1.0,1.25));aim(k.at(0,46,2),'idle',t*.7,mix((.1,44.9,1.05),(.12,43.7,1.6),u));c=k.near('Spine01',(0,-.38,.13));k.reach('R',c+Vector((-.13,.03,-.05)),(-1,.2,-.7));k.reach('L',c+Vector((.13,.03,-.05)),(1,.2,-.7));spin(b,c,.4+.3*math.sin(t*1.5));k.feel('sad' if t<1.0 else 'blink' if t<1.12 else 'flat')
        q=ease(t/d);cam(mix((.28,43.5,1.62),(.05,43.8,1.60),q),(0,46,1.22),31,shake=.01,t=t,f=4.5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#7fd0ff','#1668d8',.85);cyc('#1f7ae0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d8ecff',1.4,shadow=False);k=kp();b=Ball('ball_classic',r=.24);aim(k.at(-.30,0,6),'idle',.3,(.05,-3,1.5));beat(k,.62);k.feel('grin');q=(.47,1.0,1.46);spin(b,q,.9);A=curl(.33,th=.026);A.g.rotation_euler=(0,0,math.radians(-90));A(q,1.);cam((.05,-3.0,1.42),(.05,0,1.60),32,f=6,focus=(-.2,-.1,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('l8')+1.35;w=word
    C=[('save',s_save,0),('turn',s_turn,w('l1','So')-.05),('spin',s_spin,s('l2')-.08),('once',s_once,s('l3')-.08),('twice',s_twice,w('l3','It',1)-.12),('roll',s_roll,w('l3','And')-.1),('chest',s_chest,s('l4')-.1),('crowd',s_crowd,w('l4','at')-.03),('behind',s_behind,s('l5')-.1),('line',s_line,w('l5','it')-.03),('saw',s_saw,s('l6')-.1),('others',s_others,w('l6','other')-.04),('look',s_look,s('l7')-.1),('ref',s_ref,s('l8')-.03),('lost',s_lost,w('l8','And')-.05),('end',s_end,w('l8','by')-.05)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
