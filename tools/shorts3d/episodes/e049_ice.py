# 049 · A World Cup final on ice (a "what if"). Script in e049_ice.json.
from sets import *
RD=dict(shirt='#e0302a',trim='#ffffff',shorts='#ffffff',socks='#e0302a',boots='#17181b',ink='#ffffff',long=True)
YL=dict(shirt='#ffd21c',trim='#1f8a3b',shorts='#1f4fb5',socks='#f4f4f2',boots='#17181b',ink='#1f8a3b',long=True)
GK=dict(shirt='#39c46a',trim='#17181b',shorts='#17181b',socks='#39c46a',boots='#f4f4f2',long=True,number=1,gloves='#ffffff')
RF=dict(shirt='#17181b',trim='#f4f4f2',shorts='#17181b',socks='#17181b',boots='#17181b',chest=None,long=True)
P_=[('toon-p1','#c98f66','#15100e'),('toon-p5','#f0c6a2','#b98a4a'),('toon-p3','#7d4c31','#15100e'),('toon-p2','#efc19a','#4a2a18'),('toon-d1','#5c3521','#120e0c'),('toon-p6','#e2ac84','#2b1d14')]
def man(i,kit,n): b,s,h=P_[i%6];return Man(b,skin=s,hair=h,number=n,**kit)
def refe(): return Man('toon-p2',skin='#b97f57',hair='#15100e',**RF)
def ice(st='N',key=(-7,-12,13),rows=13):
    sky('#33508c','#0a1430',.95);light('SUN',key,(0,0,0),3.3,'#f2f7ff',angle=.04);light('SUN',(-key[0],key[1]*.5,8),(0,0,0),1.0,'#9cc4ff',shadow=False);R=[];e=kib.S.eevee;e.use_ssr=True;e.use_ssr_halfres=True;e.ssr_max_roughness=.3
    plane(170,130,mat('#d3f0fc',.06,spec=1.,key='ice'),(0,0,0),(0,0,90));w=flat('#ffffff',1.);ln=mat('#2f7fd0',.35,key='iln');z=.006
    for q in(-1,1): plane(68,.13,ln,(0,q*52.5,z));plane(.13,105,ln,(q*34,0,z));plane(40.3,.13,ln,(0,q*36,z));plane(18.3,.13,ln,(0,q*47,z));[(plane(.13,16.5,ln,(k*20.15,q*44.25,z)),plane(.13,5.5,ln,(k*9.15,q*49.75,z))) for k in(-1,1)]
    plane(68,.13,ln,(0,0,z));n=72;obj(mesh([(rr*math.cos(i/n*6.2832),rr*math.sin(i/n*6.2832),z) for i in range(n) for rr in(9.08,9.22)],[(2*i,2*i+1,(2*i+3)%(2*n),(2*i+2)%(2*n)) for i in range(n)]),ln)
    g=random.Random(5)
    for i in range(70): x,y,a=g.uniform(-26,26),g.uniform(-52,52),g.uniform(0,3.14);L=g.uniform(1,4);tube([(x+math.cos(a+k*.12)*L*k/6,y+math.sin(a+k*.12)*L*k/6,.004) for k in range(7)],.007,w)
    for s in st: R+=stand(s,rows=rows,crowd=('crowd_red_0','crowd_yellow_0','crowd_mixed_0','crowd_red_1','crowd_yellow_1'),roof=False,board='#1b4fae')
    for o in D.objects:
        if o.type=='MESH' and 13<o.dimensions.z<15: o.hide_render=True
    lamps(tuple((x,y) for x,y in((-24,76),(24,76),(-24,-76),(24,-76)) if (y>0 and 'N' in st) or (y<0 and 'S' in st)),h=17);return R
def skate(m,t,i=0,w=1.,face='shock'):
    """no grip at all: legs apart, arms out and flapping. call at() first"""
    m.pose('ready_shuffle',.22+.10*math.sin(t*9+i*2),loop=False,lean=10*w*math.sin(t*5.5+i*1.7));z=.16*math.sin(t*11+i*2)
    for sd,g in(('L',1),('R',-1)): m.reach(sd,m.near('Spine01',(g*.56,-.16,.20+g*z)),(g*.3,.4,-.8))
    m.feel(face);return m
class Breath:
    """warm breath in cold air"""
    def __init__(s,m,n=4): s.m=m;s.o=[sph(1,flat('#eef8ff',1.,.10),(0,0,-9),seg=10) for _ in range(n)]
    def at(s,t):
        p=s.m.near('Head',(.10,-.20,-.03));f=s.m.root.rotation_euler.z
        for i,o in enumerate(s.o): u=(t*.9+i/len(s.o))%1;k=.02+.09*u;o.location=(p.x+math.sin(f)*.30*u+math.cos(f)*.34*u,p.y-math.cos(f)*.30*u+math.sin(f)*.34*u,p.z+.10*u);o.scale=(k*(1-u*.3),)*3
def spin(b,p,t,w=12): b.at(p,(1,.15,0,t*w));return b
def s_slide(d):
    R=ice('N');A=[man(0,RD,10),man(1,YL,9),man(2,RD,7),man(3,YL,8)];b=Ball('ball_classic');B=Breath(A[0])
    def fr(t):
        bounce(R,t,.07)
        for i,m in enumerate(A): m.at((-.42,.62,-1.45,1.75)[i]+(.10,-.08,.12,-.1)[i]*t,(3.6,5.0,7.6,8.2)[i]-t*(1.5,1.7,2.0,2.0)[i],(8,-14,20,-24)[i]+(26,-30,40,-44)[i]*t);skate(m,t,i,1,('shock','oh','shock','worry')[i])
        spin(b,(.42,2.7-t*1.1,.12),t,9);B.at(t);q=ease(t/d);cam(mix((.5,-1.3,.7),(.1,-2.3,1.0),q),(.05,3.2-t*.8,1.10),25,shake=.02,t=t,f=6,focus=(-.3,3.4-t*1.4,1.3))
    return fr
def s_wide(d):
    R=ice('N',rows=15);goal(52.5,1);A=[man(i,(RD,YL)[i%2],n) for i,n in enumerate((10,9,7,8,4,6))]
    def fr(t):
        bounce(R,t,.06)
        for i,m in enumerate(A): a=i*1.047+t*.55;r=(2.6,3.4)[i%2];m.at(r*math.cos(a),33+r*1.25*math.sin(a),math.degrees(a)+180+t*150*(1 if i%2 else -1));skate(m,t,i)
        q=ease(t/d);cam(mix((-1.6,20.5,7.4),(.4,21.8,6.2),q),(0,34.5,.9),25,f=12,shake=.02,t=t)
    return fr
def s_stop(d):
    R=ice('N');A=[man(1,YL,9),man(4,RD,5)];B=Breath(A[0])
    def fr(t):
        bounce(R,t,.06)
        for i,m in enumerate(A): m.at((.05,-.85)[i]+(.0,-.25)[i]*t,(3.5,5.8)[i]-t*(2.3,1.9)[i],(0,18)[i]+(0,60)[i]*t);skate(m,t*1.25,i,1.2,('oh','shock')[i])
        B.at(t);cam((mix(.45,.1,t/d),-2.9,1.35),(0,mix(3.2,1.,t/d),1.28),27,shake=.02,t=t,f=5,focus=(0,3.4-t*2.2,1.4))
    return fr
def s_spot(d):
    R=ice('N');m=man(0,RD,10);b=Ball('ball_classic');blur=[sph(.03,flat('#ffffff',1.05),(0,0,-9),seg=6) for _ in range(16)]
    def fr(t):
        bounce(R,t,.05);m.at(-.15,3.0-.25*t,14).pose('sprint',t*1.7,inplace=True);m.feel('angry');b.at((.62,.55,.12),(1,0,0,.4))
        for i,o in enumerate(blur): u=(t*2.4+i/16)%1;o.location=(-.15+.5*math.sin(i*2.4)*u,3.35-.25*t+1.1*u,.03+.75*u*(1-u)*(1+i%3))
        q=ease(t/d);cam(mix((1.6,-2.2,.62),(1.0,-2.0,.8),q),(.1,2.6,.95),27,shake=.016,t=t,f=5,focus=(-.1,2.9,1.2))
    return fr
def s_past(d):
    R=ice('N');m=man(0,RD,10);b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.06);y=6.2-t*4.4;m.at(-.42,y,mix(0,-120,ease(rng(t,.62,1.25))));skate(m,t,0,1.1,'shock' if t>.35 else 'grin');b.at((.28,2.4,.12),(1,0,0,.4));cam((mix(1.0,.7,t/d),-2.7,1.0),(-.05,mix(3.6,1.6,ease(t/d)),1.0),25,shake=.02,t=t,f=6,focus=(-.2,2.8,1.1))
    return fr
def s_kick(d,c=.62):
    R=ice('S',(7,12,13));m=man(3,YL,8);b=Ball('ball_classic');B=Breath(m)
    def fr(t):
        bounce(R,t,.06);w=max(0,t-c);g=3.1*(1-math.exp(-w*1.1));y=-2.2-g;m.at(-.2,y,180)
        if t<c+.32: m.pose('mocap_kick_l',1.40+(t-c),loop=False);m.feel('angry' if t<c else 'oh')
        else: m.at(-.2,y+2.2,180);skate(m,t,1,1.2,'shock')
        p=Vector((-.18,.05,.12)) if t<c else Vector((-.18+.5*w,.05+3.4*w,.12+1.9*w-1.2*w*w));spin(b,p,w,14);B.at(t)
        cam(mix((1.5,4.2,1.0),(1.1,3.9,1.2),ease(t/d)),(0,mix(-.4,-1.6,ease(rng(t,c,d))),1.05),27,shake=.016,t=t,f=6,focus=(-.2,y+2,1.2))
    return fr
def s_tackle(d):
    R=ice('N');m=man(2,RD,7);e=man(1,YL,9)
    def fr(t):
        bounce(R,t,.06);y=5.6-t*3.6;m.at(-.1,y,-8).pose('mocap_sliding_tackle',min(.95,.62+t*.4),loop=False,inplace=True);m.feel('shout');e.at(.95+t*.3,4.9,-20);skate(e,t,1,1.,'shock');cam((mix(.9,.4,t/d),-2.4,.5),(.1,mix(4,1.6,t/d),.72),26,shake=.025,t=t,f=6,focus=(-.1,y,.6))
    return fr
def s_ref(d,c=.46):
    R=ice('N');m=man(2,RD,7);r=refe()
    def fr(t):
        bounce(R,t,.07);w=max(0,t-c);m.at(1.75-t*2.7,2.0,-78).pose('mocap_sliding_tackle',.85+t*.15,loop=False,inplace=True);m.feel('shock')
        r.at(-.15-w*1.3,2.25,8);skate(r,t,2,.5,'look_l' if t<.28 else 'shock');k=ease(min(1,w/.42));r.root.rotation_euler=(0,math.radians(58*k),math.radians(8));r.root.location.z=.62*math.sin(3.1416*min(1,w/.62))+.12*k
        cam(mix((-.2,-3.6,1.1),(-.45,-3.2,1.25),ease(t/d)),(-.15-.35*rng(t,c,d),2.1,1.12),25,shake=.015+(.05*math.exp(-w*7) if w>0 else 0),t=t*1.5,f=6)
    return fr
def s_dive(d):
    R=ice('N');goal(52.5,1);k=Man('toon-p6',skin='#efc19a',hair='#2b1d14',**GK);b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.06);c=.62;w=max(0,t-c-.35);x=.1+w*2.6
        if t<c: k.at(.1,51.2,0);skate(k,t,0,.6,'worry')
        else: k.at(x,51.2,0).pose('mocap_dive_left',.35+(t-c)*.95,loop=False);k.feel('shout' if t<c+.5 else 'shock')
        spin(b,Vector((-.6,45.2,.12)).lerp(Vector((-1.25,51.9,.8)),rng(t,.45,1.05)) if t<1.05 else Vector((-1.25,min(54.2,51.9+(t-1.05)*4),.7)),t,12);q=ease(t/d);cam(mix((-.2,44.6,1.35),(.5,45.0,1.3),q),(mix(.1,1.5,ease(rng(t,.9,d))),51.5,1.05),25,shake=.015,t=t,f=7,focus=(.3,51,1))
    return fr
def s_gone(d):
    R=ice('N');k=Man('toon-p6',skin='#efc19a',hair='#2b1d14',**GK);F=cyl(.03,1.6,mat('#fff3b0',.5,key='fp'),(1.1,8,.8));fl=mat('#ffd21c',.6,glow=.2,key='fl');fg=box((.44,.02,.3),fl,(1.33,8,1.43));dt=[box((.12,.02,.55),fl,(2.6+i*2.2,14,.27)) for i in range(0)]
    def fr(t):
        bounce(R,t,.05);u=t/d;x=-1.9+3.6*u;y=4.2+15*u*u;k.at(x,y,-20-150*u).pose('mocap_dive_left',1.05,loop=False,inplace=True);k.feel('shock');fg.rotation_euler=(0,0,.25*math.sin(t*7));a=k.near('Head',(0,0,0));cam(mix((.15,-2.4,1.0),(.45,-2.1,1.25),ease(u)),(mix(-.7,.9,ease(u)),mix(4.5,12,u),mix(.75,.9,u)),mix(26,36,ease(u)),shake=.012,t=t,f=8,focus=(x,y,.5))
    return fr
def s_stare(d):
    R=ice('N');a=man(0,RD,10);c=man(1,YL,9);b=Ball('ball_classic',r=.13)
    def fr(t):
        bounce(R,t,.05)
        for i,m in enumerate((a,c)):
            g=(-1,1)[i];m.at(g*.66,3.0,-g*(-52)*-1+0 if False else (52 if g<0 else -52)).pose('ready_shuffle',.22+.05*math.sin(t*17+i),loop=False,look=((-6,6)[i],0))
            for sd,h in(('L',1),('R',-1)): m.reach(sd,m.near('Spine01',(h*.44,-.12,.02+.05*h*math.sin(t*13+i))),(h*.3,.4,-.8))
            m.feel(('look_l' if t<.7 else 'think','look_r' if t<1.0 else 'oh')[i])
        b.at((0,2.55,.14),(1,0,0,.3));q=ease(t/d);cam(mix((-.35,-1.7,1.1),(.12,-1.1,1.3),q),(0,3,1.10),26,shake=.012,t=t,f=5)
    return fr
def s_sit(d):
    R=ice('N');A=[man(i,(RD,YL)[i%2],n) for i,n in enumerate((10,9,7,8,5,6))];r=refe();A.append(r);b=Ball('ball_classic',r=.14);B=Breath(A[0])
    P=[(-.62,3.4,14),(.62,3.4,-14),(-1.15,4.5,30),(1.15,4.5,-30),(-.62,5.7,14),(.66,5.7,-14),(0,6.4,0)]
    def fr(t):
        bounce(R,t,.08)
        for i,m in enumerate(A):
            u=ease(rng(t,.30+i*.05,.72+i*.05));x,y,f=P[i];m.at(x,y,f,-.60*u*m.k if False else 0)
            if u<.02: skate(m,t,i,1,'worry')
            else:
                m.pose('mocap_sliding_tackle',mix(.45,1.0,u)+.02*math.sin(t*2+i),loop=False,inplace=True,mirror=bool(i%2),look=(0,0));[m.reach(sd,m.joint(q+'Hand').lerp(m.near('Spine01',(g*.33,-.30,-.20)),u),(g,.2,-.6)) for sd,q,g in(('L','Left',1),('R','Right',-1))];m.feel(('smug','happy','grin','flat','laugh','happy','think')[i])
        b.at((0,2.05,.15),(1,0,0,.3));B.at(t);q=ease(t/d);cam(mix((-.7,-1.9,2.3),(.15,-1.1,1.95),q),mix((0,4,.62),(0,4,.50),q),27,shake=.01,t=t,f=7,focus=(0,3.6,.8))
    return fr
def cover():
    kib.FOG[0]=None;sky('#c9f1ff','#3aa8e6',.85);cyc('#39b3ec');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d8f2ff',1.4,shadow=False);a=man(0,RD,10);c=man(1,YL,9);b=Ball('ball_classic',r=.14)
    a.at(-.36,-.2,10);skate(a,.1,0,.7,'shock');c.at(.50,.55,-16);skate(c,.5,1,.7,'oh');b.at((.30,-.9,.62),(.3,.2,1,.8));cam((.05,-3.7,1.35),(.05,0,1.42),34,f=6,focus=(-.2,-.2,1.4))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('slide',s_slide,0),('wide',s_wide,w('l1','World')-.05),('stop',s_stop,s('l2')-.1),('spot',s_spot,s('l3')-.1),('past',s_past,w('l3','and')-.05),('kick',s_kick,s('l4')-.1),('tackle',s_tackle,s('l5')-.1),('ref',s_ref,w('l5','take')-.05),('dive',s_dive,s('l6')-.1),('gone',s_gone,w('l6','And')-.1),('stare',s_stare,s('l7')-.15),('sit',s_sit,s('l8')-.12)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
