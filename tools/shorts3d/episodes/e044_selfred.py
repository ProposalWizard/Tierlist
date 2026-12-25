# 044 · The referee who sent himself off (a Sunday league game). Script in e044_selfred.json.
from sets import *
RK=dict(skin='#e8b995',hair='#5b3d28',shirt='#1b1c21',trim='#f4f4f2',shorts='#1b1c21',socks='#1b1c21',boots='#17181b',chest=None)
GK=dict(skin='#f0c6a0',hair='#8a5a2b',shirt='#ffc21c',trim='#17181b',shorts='#17181b',socks='#ffc21c',boots='#f4f4f2',long=True,gloves='#f4f4f2',number=1,ink='#17181b',chest_ink='#17181b')
A_=dict(shirt='#d8323c',trim='#ffffff',shorts='#ffffff',socks='#d8323c',boots='#17181b',ink='#ffffff')
B_=dict(shirt='#2f7de0',trim='#ffffff',shorts='#1c2f5e',socks='#2f7de0',boots='#17181b',ink='#ffffff')
P_=[('toon-p1','#c98e62','#1b1310'),('toon-p2','#f0c6a0','#3a2416'),('toon-d1','#7d4c31','#120e0c'),('toon-p3','#e2b08a','#3a2a22'),('toon-d2','#f1c9a5','#a8642c')]
def man(i,kit,n): b,s,h=P_[i%5];return Man(b,skin=s,hair=h,number=n,**kit)
def ref(): return Man('toon-p6',**RK)
def keeper(): return Man('toon-p5',**GK)
def tree(x,y,h,c):
    cyl(.22,h*.5,mat('#6e4d33',.9,key='trk'),(x,y,h*.25),r2=.16,seg=8);m=mat(c,.9,spec=.1,key='lf'+c);g=random.Random(int(x*7+y))
    for i in range(4): a=i*1.7+g.random();sph(h*.24*g.uniform(.85,1.2),m,(x+math.cos(a)*h*.15,y+math.sin(a)*h*.12,h*(.55+.13*i)),(1,1,.9),seg=10)
def park(st='N',rail=True):
    """a small Sunday ground: a white rail, a hedge, trees and a hut"""
    sky('#e6f4ff','#5aa9e6',.95);light('SUN',(-9,-10,14),(0,0,0),3.2,'#fff1d2',angle=.06);light('SUN',(9,8,9),(0,0,0),.9,'#cfe4ff',shadow=False);pitch('pitch');plane(300,300,mat('#5a9a45',1,key='fld'),(0,0,-.03));g=random.Random(5)
    for s in st:
        q=1 if s=='N' else -1;w=mat('#f2f2ee',.6,key='rail')
        if rail: box((60,.07,.07),w,(0,q*57,1.0));box((60,.05,.05),w,(0,q*57,.55));[box((.09,.09,1.),w,(x*2.5,q*57,.5)) for x in range(-12,13)]
        box((90,1.6,2.0),mat('#3f7a38',.95,key='hdg'),(0,q*66,1.0))
        for i in range(17): tree(-32+i*4+g.uniform(-1,1),q*(70+g.uniform(0,6)),g.uniform(6,10),g.choice(['#4f9440','#6aa83f','#3f8040','#86b244']))
        box((7,4,2.6),mat('#b5533c',.9,key='hut'),(9.5*q,q*62,1.3));box((7.6,4.8,.25),mat('#4a4f5c',.8,key='hutr'),(9.5*q,q*62,2.75));box((1.,.1,1.9),mat('#2d5f8a',.6,key='hutd'),(8.*q,q*59.95,.95));box((1.6,.1,.9),mat('#cfeaff',.3,key='hutw'),(10.8*q,q*59.95,1.6))
def card(s=1.,b=False): return box((.10*s,.005*s+.004,.145*s),flat('#f0142a',1.1),bev=.004)
def whistle(s=1.):
    r=D.objects.new('wh',None);kib.S.collection.objects.link(r);m=mat('#dfe3ea',.22,.6,glow=.18,spec=.9,key='whm');k=mat('#17181b',.5,key='whk');cyl(.03,.032,m,(0,0,.03),(90,0,0),seg=24,parent=r);box((.055,.030,.020),m,(.045,0,.050),bev=.003,parent=r);box((.012,.026,.006),k,(.022,0,.0605),parent=r);c=tube([(-.035+.012*math.cos(a/14*6.283),0,.035+.012*math.sin(a/14*6.283)) for a in range(14)],.0028,m,True);c.parent=r
    c=tube([(-.045,0,.034),(-.09,.03,.012),(-.15,.10,.008),(-.10,.20,.008),(.03,.21,.008),(.13,.15,.008),(.10,.07,.008)],.0045,k);c.parent=r;r.scale=(s,)*3;return r
def moan(m,t,k=1.,w_=.52,h=.16):
    """arms out wide: 'what was that?'"""
    for sd,g in (('L',1),('R',-1)): w=.05*math.sin(t*9+g);m.reach(sd,m.joint(('Left' if g>0 else 'Right')+'Hand').lerp(m.near('Spine01',(g*w_,-.28,h+w)),k),m.near('Spine01',(g*.6,.3,-.9))-m.joint('Spine01'))
def chat(t,a='talk',b='shout'): return a if int(t*7)%2 else b
def s_self(d):
    park();r=ref();c=card();W_=[man(0,A_,9),man(1,B_,4)]
    def fr(t):
        k=out(rng(t,-.6,.12));r.at(0,.0,-3).pose('idle',t*.35,look=(-4+mix(0,-9,k),mix(6,-20,k)));r.reach('R',r.joint('RightHand').lerp(r.near('Spine01',(-.29,-.20,.78)),k),(-1,-.1,-.2));r.feel('stare' if t<.9 else 'angry');p=r.joint('RightHand');c.location=p+Vector((.01,-.03,.145));c.rotation_euler=(math.radians(-6),0,math.radians(5));c.scale=(1.5,)*3
        for i,m in enumerate(W_): m.at((-.95,1.0)[i],(2.6,3.0)[i],(14,-16)[i]).pose('idle',t*.35+i*.2,look=(-6,0));m.feel('shock' if t>.35 else 'flat')
        q=ease(t/d);cam(mix((.35,-3.7,1.45),(.0,-2.9,1.62),q),mix((0,0,1.52),(-.03,0,1.66),q),29,shake=.012,t=t,f=5,focus=(0,-.1,1.6))
    return fr
def s_moan(d):
    park();goal(52.5,1);g=keeper();b=Ball('ball_classic')
    def fr(t):
        b.at((1.0,54.1,.11));g.at(0,49.6,6).pose('idle_talk',t,look=(4*math.sin(t*5),-4));moan(g,t);g.feel(chat(t,'worry','shout'));q=ease(t/d);cam(mix((-.55,45.6,1.4),(-.1,46.2,1.55),q),(0,49.6,1.38),29,shake=.014,t=t,f=5,focus=(0,49.5,1.5))
    return fr
def s_ball(d):
    park('S');goal(52.5,1,back=False);n=SoftNet();b=Ball('ball_classic');g=keeper();r=ref()
    def fr(t):
        n.at(0,1,0);b.at((.22,53.5,.11),(1,0,0,.4+t*.5));g.at(-.35,50.4,150).pose('idle_talk',t);moan(g,t);r.at(.9,46.5,180).pose('idle',t*.35,look=(0,0));r.feel('flat');q=ease(t/d);cam(mix((.75,56.6,.42),(.5,56.0,.55),q),mix((.0,51,.82),(.0,51,.88),q),27,shake=.01,t=t,f=6,focus=(.1,52,.6))
    return fr
def s_temper(d):
    park();r=ref()
    def fr(t):
        k=ease(rng(t,.5,1.5));r.at(.03*k*math.sin(t*42),0,0).pose('idle',t*.35,look=(mix(-10,-30,k),mix(-2,9,k)),curl=mix(.3,1,k));r.feel('flat' if t<.45 else 'think' if t<.85 else 'angry');q=ease(t/d);cam(mix((.25,-2.9,1.55),(0,-1.5,1.62),q),mix((0,0,1.45),(0,0,1.60),q),32,shake=.01+.012*k,t=t*1.6,f=4,focus=(0,-.12,1.62))
    return fr
def s_march(d):
    park();r=ref();W_=[man(0,A_,9),man(1,B_,4)]
    def fr(t):
        y=-t*2.1;r.at(0,y,0).pose('walk',t*1.6,lean=9,inplace=True,look=(-4,0),curl=1.);r.feel('angry')
        for i,m in enumerate(W_): m.at((-1.25,1.3)[i],(2.2,3.2)[i],(8,-10)[i]).pose('idle',t*.35+i*.2);m.feel('worry')
        cam((.3-.25*t,y-3.2,1.0),(0,y,1.22),28,shake=.03,t=t*1.4,f=6,focus=(0,y,1.4))
    return fr
def s_nose(d):
    park();r=ref();g=keeper()
    def fr(t):
        k=out(rng(t,0,.28));r.at(mix(-.75,-.19,k),0,90).pose('idle',t*.35,inplace=True,lean=11*k,look=(0,-4),curl=1.);r.feel('shout' if int(t*7)%2 else 'angry');g.at(.25,0,-90).pose('idle',t*.35,inplace=True,lean=-9*k,look=(0,2));g.feel('shock');q=ease(t/d);cam(mix((-.2,-3.3,1.5),(.05,-2.7,1.56),q),mix((.0,0,1.42),(.05,0,1.50),q),30,shake=.018,t=t*1.5,f=5,focus=(0,-.1,1.55))
    return fr
def s_stop(d):
    park();r=ref()
    def fr(t):
        k=ease(rng(t,.3,.55));r.at(0,mix(-.22,.05,k),0).pose('idle',.1,lean=mix(12,-3,k),look=(-6,mix(6,-3,k)),curl=mix(1,.2,k));r.feel('angry' if t<.36 else 'shock' if t<.95 else 'oh');q=ease(t/d);cam(mix((.2,-2.5,1.55),(.05,-2.2,1.58),q),(0,0,1.52),31,shake=.008,t=t,f=4,focus=(0,-.1,1.6))
    return fr
def s_rule(d):
    lab();r=ref();m=man(3,B_,4);c=box((.62,.05,.88),flat('#f0142a',1.1),bev=.02)
    def fr(t):
        k=out(rng(t,.25,.5));on=t>1.35;m.at(mix(.95,.27,k),0,-84).pose('idle',t*.35,inplace=True,lean=11*k,look=(0,-3),curl=1.);m.feel(('shout' if int(t*7)%2 else 'angry') if not on else 'shock');r.at(-.24,0,84).pose('idle',t*.35,inplace=True,lean=-8*k);r.feel('shock' if not on else 'flat')
        pop(c,t,1.35);c.location=(.42,-.05,2.62);c.rotation_euler=(0,math.radians(6+4*math.sin(t*6)),0);q=ease(t/d);cam(mix((-.35,-5.2,1.7),(.15,-4.6,1.75),q),(.08,0,1.62),28,f=8)
    return fr
def s_card(d):
    park();r=ref();c=card()
    def fr(t):
        k=ease(rng(t,.12,.6));r.at(0,0,6).pose('idle',t*.35,look=(-10,mix(2,24,k)));r.reach('R',r.joint('RightHand').lerp(r.near('Spine01',(-.10,-.40,.04)),k),(-1,.2,-.8));r.feel('flat' if t<.7 else 'think' if t<1.35 else 'worry');p=r.joint('RightHand');c.location=p+Vector((.07,-.04,.10));c.rotation_euler=(math.radians(-22),0,math.radians(10));c.scale=(mix(.6,1.25,k),)*3;show(c,t>.2);q=ease(t/d);cam(mix((.45,-2.8,1.62),(.12,-2.2,1.66),q),mix((0,0,1.36),(0,0,1.46),q),31,shake=.01,t=t,f=5,focus=(0,-.2,1.5))
    return fr
def s_show(d):
    park();r=ref();c=card();g=keeper()
    def fr(t):
        k=out(rng(t,.08,.34));r.at(.10,0,-84).pose('idle',t*.35,look=(0,-5));r.reach('R',r.joint('RightHand').lerp(r.near('Head',(-.02,-.58,.08)),k),(.1,-.3,-1));r.feel('angry' if t<.7 else 'shout');p=r.joint('RightHand');c.location=p+Vector((-.05,-.02,.14));c.rotation_euler=(0,math.radians(5),math.radians(62));c.scale=(1.5,)*3;g.at(-.55,2.6,14).pose('idle',t*.35);g.feel('shock');q=ease(t/d);cam(mix((-.35,-3.3,1.6),(-.15,-2.8,1.66),q),(-.05,0,1.52),30,shake=.01,t=t,f=5,focus=(0,-.1,1.6))
    return fr
def s_gasp(d):
    park();A=[man(0,A_,9),keeper(),man(1,B_,4)]
    def fr(t):
        for i,m in enumerate(A): m.at((-.55,.02,.58)[i],(.25,-.05,.3)[i],(8,0,-8)[i]).pose('idle',t*.35+i*.15,look=(-6,0),lean=-3);m.feel('shock')
        q=t/d;cam(mix((.1,-3.6,1.52),(0,-3.2,1.55),q),(0,0,1.45),28,shake=.01,t=t,f=6)
    return fr
def s_walk(d):
    park();goal(52.5,1);r=ref()
    def fr(t): r.at(0,24+t*1.1,180).pose('slump_walk',t,inplace=True);q=ease(t/d);cam(mix((.9,18.6,2.5),(.4,19.2,2.9),q),mix((0,26,1.0),(0,27,1.1),q),29,shake=.01,t=t,f=9,focus=(0,25,1))
    return fr
def s_whistle(d):
    park();w=whistle(1.7);w.location=(0,0,.012);w.rotation_euler=(0,0,math.radians(-28));blades(0,.1,1.3,9000,h=.03);A=[man(0,A_,9),keeper(),man(1,B_,4)]
    def fr(t):
        for i,m in enumerate(A): m.at((-.95,.03,1.0)[i],(5.6,6.0,5.6)[i],(10,0,-10)[i]).pose('idle',t*.35+i*.2,look=(-6,18));m.feel(('worry','oh','think')[i])
        q=ease(t/d);cam(mix((.14,-1.25,.36),(-.06,-1.05,.32),q),mix((0,1.6,-.20),(0,1.6,-.25),q),24,shake=.006,t=t,f=7,focus=(0,.3,.1))
    return fr
def s_home(d):
    park();A=[man(0,A_,9),keeper(),man(1,B_,4),man(2,A_,6)]
    def fr(t):
        k=ease(rng(t,.1,.35))*(1-ease(rng(t,.8,1.1)));w=max(0,t-.9)
        for i,m in enumerate(A):
            m.at((-.80,.02,.82,-.38)[i],(.1,-.15,.15,1.6)[i]-w*.95,(6,0,-6,0)[i],.0).pose('walk' if w>0 else 'idle',(w if w>0 else t*.35)+i*.23,inplace=True,look=(-6 if w<=0 else 0,0))
            if k>0: moan(m,t*.3,k,.34,.02)
            m.feel(('oh','worry','think','flat')[i] if t<.8 else ('happy','grin','happy','smug')[i])
        y=-w*.95;q=ease(t/d);cam(mix((.3,-4.3,1.5),(.0,-4.1,1.55),q)[:1]+(y-mix(4.9,4.5,q),1.5),(0,y,1.12),28,shake=.012,t=t,f=7,focus=(0,y,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffe28a','#f0a81c',.85);cyc('#f5b321');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#fff0c8',1.4,shadow=False);r=ref();c=card()
    r.at(.10,0,-6).pose('idle',.1,look=(-14,-4));r.reach('R',r.near('Head',(-.44,-.24,-.05)),(-1,.1,-.9));r.feel('shock');c.location=r.joint('RightHand')+Vector((.0,-.04,.16));c.rotation_euler=(0,math.radians(-6),math.radians(12));c.scale=(2.1,)*3;cam((0,-2.75,1.50),(-.05,0,1.67),35,f=6,focus=(0,-.1,1.6))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word
    C=[('self',s_self,0),('moan',s_moan,s('l2')-.1),('ball',s_ball,w('l2','about')-.06),('temper',s_temper,s('l3')-.1),('march',s_march,w('l3','and',1)-.08),('nose',s_nose,w('l3','to')-.12),('stop',s_stop,s('l4')-.08),('rule',s_rule,s('l5')-.08),('card',s_card,s('l6')-.1),('show',s_show,w('l6','And')-.06),('gasp',s_gasp,w('l6','himself')+.22),('walk',s_walk,s('l7')-.1),('whistle',s_whistle,s('l8')-.1),('home',s_home,w('l8','So')-.08)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
