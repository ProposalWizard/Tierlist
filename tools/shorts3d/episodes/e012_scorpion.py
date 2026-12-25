# 012 · The scorpion save (England v Colombia, Wembley, September 1995). Facts in e012_scorpion.json.
from sets import *
KP=dict(skin='#b9805a',hair='#0f0c0b',shirt='#1668e8',trim='#ff7a1a',shorts='#17181b',socks='#ff7a1a',boots='#17181b',long=True,number=1,gloves='#f4f4f2')
ENG=dict(shirt='#f6f6f4',trim='#1c2a5c',shorts='#1c2a5c',socks='#f6f6f4',boots='#17181b',ink='#1c2a5c',chest_ink='#1c2a5c')
KID=dict(skin='#a9714a',hair='#17110f',shirt='#ffd21c',trim='#d0202c',shorts='#2450b5',socks='#f4f4f2',boots='#d0202c',chest_ink='#2450b5')
P_=[('toon-p2','#f0c6a0','#8a5a2c'),('toon-p5','#f2cdac','#c79a4b'),('toon-p6','#eab58c','#4a2e1a'),('toon-p3','#6b4029','#15100e')]
class Keeper(Man):
    """the keeper with a big head of long black curls; feel() is always called last, so the curls follow there"""
    def __init__(s):
        super().__init__('toon-d1',**KP);g=random.Random(4);m=mat('#0d0a0a',.8,spec=.25,rim=.25,key='curl');s.cu=D.objects.new('curls',None);kib.S.collection.objects.link(s.cu);P=[]
        for z,n,rx,ry,a0 in((.215,8,.055,.07,180),(.175,13,.105,.12,165),(.12,13,.135,.135,108),(.06,12,.14,.14,94),(.0,12,.145,.14,88),(-.06,11,.15,.135,88),(-.115,9,.135,.12,84)):
            for i in range(n): a=math.radians(-a0+2*a0*i/(n-1));P.append((math.sin(a)*rx,math.cos(a)*ry+.015,z))
        for x,y,z in P: sph(g.uniform(.036,.048),m,(x+g.uniform(-.008,.008),y+g.uniform(-.008,.008),z+g.uniform(-.01,.01)),seg=6,parent=s.cu)
    def feel(s,f): super().feel(f);s.on(s.cu,'Head',(0,0,0));return s
def keeper(): return Keeper()
def eng(i,n): b,s,h=P_[i%4];return Man(b,skin=s,hair=h,number=n,**ENG)
def night(st='N'):
    sky('#1c3568','#060d22',1.05);R=[]
    for s in st: R+=stand(s,crowd=('crowd_red_0','crowd_mixed_0','crowd_red_1','crowd_mixed_1'))
    light('SUN',(-10,-9,16),(0,0,0),3.0,'#f4f8ff',angle=.05);light('SUN',(10,8,12),(0,0,0),1.7,'#bcd2ff',shadow=False);light('SUN',(3,-14,5),(0,0,0),.7,'#ffe9cf',shadow=False);pitch('pitch');lamps();return R
KEY=((0,6,1.,0,0,12,-15,0),(.18,38,1.02,.22,8,45,-80,-15),(.45,84,1.16,.80,14,42,-150,-58),(.62,92,1.12,1.10,40,60,-158,-74),(.70,94,1.0,1.25,36,96,-158,-74),(1.,86,.27,1.75,6,30,-140,-62))
def scorp(m,x,y,face,k,sd=0.):
    """the jump: k 0 standing .. .62 heels meet the ball .. 1 down on his front. x,y = where he takes off"""
    k=min(1,max(0,k));i=max(j for j in range(len(KEY)-1) if KEY[j][0]<=k);a,b=KEY[i],KEY[i+1];q=(k-a[0])/(b[0]-a[0]);q=.5*q+.5*ease(q);_,p,z,f,th,kn,ar,nk=mix(a,b,q);H=m.N['Hips']['t'][2]*.01/.92;X=(1,0,0);w=ease(k/.45)
    m.at(x,y,face).pose('idle',.3,turn=[('Spine02',X,-11*w),('Spine01',X,-14*w),('LeftUpLeg',X,th),('RightUpLeg',X,th+4*w),('LeftUpLeg',(0,1,0),-7*w),('RightUpLeg',(0,1,0),7*w),('LeftLeg',X,kn),('RightLeg',X,kn+5*w),('LeftArm',X,ar),('RightArm',X,ar),('LeftArm',(0,1,0),-14*w),('RightArm',(0,1,0),14*w)],look=(0,nk),curl=.1)
    a=math.radians(face);m.root.rotation_euler=(math.radians(p),0,a);h=m.joint('Hips');g=Vector((x+math.sin(a)*f*H,y-math.cos(a)*f*H,z*H*.93));m.root.location+=g-h;return m
def heels(m): return (m.joint('LeftFoot')+m.joint('RightFoot'))/2
def meet(m,x,y,face): scorp(m,x,y,face,.62);h=heels(m);a=math.radians(face);return h+Vector((math.sin(a)*.13,-math.cos(a)*.13,.13))
def ballway(C,face,s,h=1.0,far=9.,rise=2.2):
    """s<0: metres still to go before the heels; s>0: metres after, back over him"""
    a=math.radians(face);F=Vector((math.sin(a),-math.cos(a),0));u=-s/far
    return C+F*(-s)+Vector((0,0,.10*(-s)+h*u*u*far*.12)) if s<0 else C+F*s+Vector((0,0,rise*(s/4)-.10*s*s*.4))
def spin(b,p,t,w=9): b.at(p,(1,.15,0,t*w))
Y0=51.9
def warm(p,l,e=60): return light('AREA',p,l,e,'#fff2e0',1.6,shadow=False)
# ------------------------------------------------------------------ the save
def s_hook(d):
    R=night('E');goal(52.5,1);k=keeper();b=Ball('ball_classic',r=.125);C=meet(k,0,Y0,0);warm((-2.6,49.,2.2),(0,51,1.),80)
    def fr(t):
        bounce(R,t,.06);u=t/d;scorp(k,0,Y0,0,mix(.33,.585,u));k.feel('shout');spin(b,ballway(C,0,mix(-1.75,-.16,u)),t);q=ease(u);cam(mix((-6.0,49.6,1.0),(-5.2,50.1,1.05),q),mix((0,50.35,1.2),(0,50.55,1.25),q),29,shake=.012,t=t,f=5)
    return fr
def s_over(d):
    R=night('N');goal(52.5,1);k=keeper();b=Ball('ball_classic',r=.125);C=meet(k,0,Y0,0);warm((1.2,47.5,2.2),(0,51,1.),90)
    def fr(t):
        bounce(R,t,.06);u=t/d;scorp(k,0,Y0,0,mix(.05,.57,ease(u)));k.feel('shout');spin(b,ballway(C,0,mix(-3.0,-.2,u)),t);q=ease(u);cam(mix((.95,46.6,.85),(.6,47.3,.7),q),mix((0,51.2,1.2),(0,51,1.12),q),30,shake=.012,t=t,f=6)
    return fr
def s_heels(d):
    R=night('W');goal(52.5,1);k=keeper();b=Ball('ball_classic',r=.125);C=meet(k,0,Y0,0);warm((2.6,52.,2.4),(0,51.6,1.3),70)
    def fr(t):
        bounce(R,t,.06);c=.55;scorp(k,0,Y0,0,mix(.55,.62,t/c) if t<c else mix(.62,.74,out((t-c)/(d-c))));k.feel('grin');s=mix(-.42,0,t/c) if t<c else 1.15*(t-c);spin(b,ballway(C,0,s),t);q=ease(t/d);cam(mix((3.2,51.9,1.75),(3.9,51.4,1.6),q),mix((0,50.75,1.45),(0,50.45,1.45),q),29,shake=.012+(.03*math.exp(-(t-c)*6) if t>c else 0),t=t,f=4)
    return fr
# ------------------------------------------------------------------ the kid and the advert
def park():
    sky('#e4f5ff','#4fb0ee',.95);light('SUN',(-9,-12,16),(0,0,0),3.2,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');g=random.Random(5)
    for i in range(15): x=-15+i*2.2+g.uniform(-.6,.6);y=13+g.uniform(0,5);cyl(.2,2.4,mat('#7a5636',.9,key='trk'),(x,y,1.2),seg=8);[sph(g.uniform(1.1,1.7),mat(c,.95,spec=.05,key='lf'+c),(x+g.uniform(-.8,.8),y+g.uniform(-.5,.5),2.7+j*.8),seg=8) for j,c in enumerate(('#3f8f3f','#56a848','#3f8f3f'))]
    for i in range(24): box((.09,.05,1.),mat('#f4f0e6',.8,key='fen'),(-9+i*.8,10.5,.5))
    box((20,.05,.09),mat('#f4f0e6',.8,key='fen'),(0,10.47,.72))
def filmcam(x,y,rz):
    k=mat('#1b1d22',.45,key='fc_');g=mat('#4a4f59',.4,key='fg_');o=[box((.26,.5,.32),k,(0,0,1.45),bev=.03),cyl(.10,.26,g,(0,-.36,1.47),(90,0,0)),cyl(.085,.02,mat('#6fb4ff',.1,spec=1,key='ln_'),(0,-.495,1.47),(90,0,0)),cyl(.13,.06,k,(0,.12,1.73),(0,90,0)),cyl(.13,.06,k,(0,-.13,1.73),(0,90,0)),sph(.022,flat('#ff3b2a',1.3),(.09,-.26,1.56),seg=8)]
    for a in(90,210,330): r=math.radians(a);o.append(tube([(0,0,1.3),(.5*math.cos(r),.5*math.sin(r),0)],.022,k))
    return under(o,rz,(x,y,0))
def kidjump(k,b,C,t,t0,T=1.,x=0,y=0,face=0):
    """a real-time try: runs t0..t0+T"""
    u=(t-t0)/T;scorp(k,x,y,face,u);h=.62*T;w=t-t0-h;spin(b,ballway(C,face,3.4*w if w<0 else 3.2*w,rise=2.6),t,12)
def s_kid(d):
    park();k=Man('toon-k1',**KID);b=Ball('ball_classic',r=.125);C=meet(k,-.5,1.6,-90 if False else 60);K=keeper()
    def fr(t):
        kidjump(k,b,C,t,.12,1.5,-.5,1.6,60);k.feel('grin');K.at(.35,4.1,-8).pose('idle',t,look=(8,14));K.feel('happy' if t<.75 else 'shock');q=ease(t/d);cam(mix((.25,-2.9,1.05),(.12,-2.4,1.1),q),mix((.05,2,.95),(.02,2,1.0),q),27,shake=.012,t=t,f=6)
    return fr
def s_advert(d):
    park();k=Man('toon-k1',**KID);b=Ball('ball_classic',r=.125);C=meet(k,.95,1.7,-62);K=keeper();filmcam(-.38,4.9,4);cr=Man('toon-p3',skin='#8f5a3a',hair='#17110f',shirt='#3a4250',trim='#22262e',shorts='#22262e',legs='#22262e',socks='#22262e',boots='#f4f4f2',chest=None)
    def fr(t):
        kidjump(k,b,C,t,.25,1.35,.95,1.7,-62);k.feel('grin');cr.at(-.42,5.55,4).pose('idle',t,look=(10,2));cr.reach('R',Vector((-.55,5.15,1.45)),(-1,0,-.6));cr.reach('L',Vector((-.23,5.15,1.45)),(1,0,-.6));cr.feel('happy');K.at(.95,3.7,-14).pose('idle',t,look=(-14,8));j=ease(rng(t,.85,1.15));K.reach('L',K.joint('LeftHand').lerp(K.near('Head',(.17,-.04,.17)),j),(1,-.2,-.6));K.reach('R',K.joint('RightHand').lerp(K.near('Head',(-.17,-.04,.17)),j),(-1,-.2,-.6));K.feel('happy' if t<.85 else 'shock');q=ease(t/d);cam(mix((.35,-3.2,1.5),(.25,-2.8,1.5),q),mix((0,3,1.05),(.0,3,1.08),q),27,shake=.012,t=t,f=9)
    return fr
def s_think(d):
    lab();K=keeper();k=Man('toon-k1',**KID);b=Ball('ball_classic',r=.125);wh=mat('#ffffff',.9,glow=.35,key='cld');O=[sph(r,wh,(x,1.0+.02*i,z),(1,.35,1),seg=16) for i,(x,z,r) in enumerate(((0,3.05,.78),(-.68,2.95,.56),(.68,2.95,.56),(-.38,3.5,.54),(.42,3.48,.54),(-.36,2.66,.48),(.38,2.66,.48)))];D_=[sph(r,wh,(x,.4,z),seg=12) for x,z,r in((.42,1.92,.075),(.55,2.13,.11))];s=.86;G=lambda u:Vector((-.42+u*.75,.42,2.34));scorp(k,-.42,.42,90,.62);HC=heels(k);HP=k.joint('Hips')
    k.root.scale=(s,)*3
    def fr(t):
        K.at(0,-.2,0).pose('idle_relaxed',t,look=(6,-10));j=1;K.reach('R',K.near('Head',(-.03,-.20,-.19)),(-1,-.1,-.8));K.feel('think' if t<1.2 else 'smug')
        for i,o in enumerate(D_): pop(o,t,.05+i*.08,s=(.075,.11)[i])
        for i,o in enumerate(O): o.location.z=((3.05,2.95,2.95,3.5,3.48,2.66,2.66)[i]+.02*math.sin(t*2+i))
        u=(t*.72+.12)%1;k.root.scale=(s,)*3;scorp(k,-.42,.42,90,u);h=k.joint('Hips');k.root.location+=G(u)+Vector((0,0,h.z*s))-h;k.feel('grin')
        w=(u-.62)/.72;hh=G(.62)+Vector((0,0,HP.z*s))+(HC-HP)*s+Vector((.10,0,.11));b.o.scale=(.085,)*3;spin(b,hh+Vector((abs(w)*1.1,0,.10*abs(w)+(.5*w if w>0 else .1*abs(w)))),t,12);b.o.hide_render=abs(w)>.75;q=ease(t/d);cam(mix((.3,-5.3,1.9),(-.1,-4.8,1.95),q),(0,0,2.18),27,shake=.01,t=t,f=9)
    return fr
# ------------------------------------------------------------------ Wembley
def s_wemb(d):
    R=night('NEW');goal(52.5,1);k=keeper();A=[eng(i,n) for i,n in((0,9),(1,7),(2,10))];warm((1.5,43,3),(0,48,1.),120)
    def fr(t):
        bounce(R,t,.10);k.at(.1,49.2,4).pose('ready_shuffle',t);k.feel('happy')
        for i,m in enumerate(A): m.at((-1.9,1.9,3.2)[i],(42.6,43.6,41)[i]+t*.7,180).pose('jog',t+i*.2)
        q=ease(t/d);cam(mix((-1.6,30,9.5),(-.5,38.5,3.6),q),mix((0,52,4.6),(0,50,2.2),q),27,shake=.012,t=t,f=9)
    return fr
def s_cross(d):
    R=night('N');goal(52.5,1);k=keeper();a=eng(0,7);b=Ball('ball_classic',r=.14);warm((-1.,43.6,2.4),(0,46,1.3),70)
    P0=Vector((-.62,42.2,.13));P1=Vector((1.0,52,2.6))
    def fr(t):
        c=.34;bounce(R,t,.07);a.at(-.66,42.2-2.25,180).pose('mocap_kick_l',1.40+(t-c)*1.0,loop=False);u=rng(t,c,2.9);p=P0 if t<c else P0.lerp(P1,u)+Vector((.9*math.sin(3.14*u),0,3.0*4*u*(1-u)));spin(b,p,t);k.at(.95,49.6,-4).pose('ready_shuffle',t,look=(0,-26*ease(rng(t,c,1.1))));k.feel('happy' if t<.9 else 'grin');q=ease(t/d);cam(mix((.7,37.0,1.35),(.75,38.2,1.35),q),mix((.1,46,1.5),(.3,48,2.0),q),27,shake=.012,t=t,f=8)
    return fr
def s_dive(d):
    R=night('E');goal(52.5,1);k=keeper();b=Ball('ball_classic',r=.125);C=meet(k,0,Y0,0);warm((-3.,49,2.4),(0,51,1.),90)
    def fr(t):
        bounce(R,t,.06);u=t/d;x=mix(0,.12,rng(t,0,.35)) if t<.35 else mix(.12,.56,rng(t,.35,d));scorp(k,0,Y0,0,x);k.feel('happy' if t<.3 else 'shout');spin(b,ballway(C,0,mix(-4.2,-.25,u)),t);q=ease(u);cam(mix((-6.2,49.0,1.25),(-5.0,50.0,.9),q),mix((0,51.0,1.3),(0,50.55,1.2),q),mix(27,29,q),shake=.012,t=t,f=6)
    return fr
def s_kick(d):
    R=night('N');goal(52.5,1);k=keeper();b=Ball('ball_classic',r=.125);C=meet(k,0,Y0,0);warm((-1.6,47.4,1.9),(0,50.8,1.),100)
    def fr(t):
        c=.42;bounce(R,t,.06 if t<c else .14);scorp(k,0,Y0,0,mix(.56,.62,t/c) if t<c else mix(.62,1.,rng(t,c,c+.95)));k.feel('shout' if t<c+.5 else 'grin');s=mix(-.42,0,t/c) if t<c else 1.7*(t-c);p=ballway(C,0,s,rise=1.9);p.x+=(.55*(t-c) if t>c else 0);spin(b,p,t);q=ease(t/d);cam(mix((-1.9,46.2,1.15),(-1.5,45.0,1.3),q),mix((.0,50.6,1.3),(.05,50.4,1.35),q),27,shake=.012+(.03*math.exp(-(t-c)*6) if t>c else 0),t=t,f=6)
    return fr
def s_stood(d):
    R=night('S');A=[eng(i,n) for i,n in((0,9),(1,7),(2,10))];warm((0,-3.6,2.2),(0,0,1.4),60)
    def fr(t):
        bounce(R,t,.10)
        for i,m in enumerate(A): m.at((-.66,.02,.68)[i],(.3,-.2,.5)[i],(10,0,-10)[i]).pose('idle',t*.35+i,look=((4,0,-4)[i],mix(-4,-14,ease(rng(t,.1,.9)))));m.feel(('shock','oh','shock')[i])
        m=A[2];j=ease(rng(t,.7,1.1));m.reach('R',m.joint('RightHand').lerp(m.near('Head',(-.13,-.05,.17)),j),(-1,-.1,-.3));q=ease(t/d);cam(mix((.4,-4.5,1.5),(.0,-3.7,1.55),q),(.02,0,1.33),28,shake=.012,t=t,f=5)
    return fr
def s_inside(d):
    R=night('S');goal(52.5,1,back=False);k=keeper();b=Ball('ball_classic',r=.125);C=meet(k,0,Y0,0);A=[eng(i,q) for i,q in((0,9),(1,7))];warm((1.,55.6,2.6),(0,51.8,1.2),90)
    def fr(t):
        c=.95;bounce(R,t,.06);scorp(k,0,Y0,0,mix(.45,.62,t/c) if t<c else mix(.62,.74,out((t-c)/(d-c))));k.feel('shout');s=mix(-1.5,0,t/c) if t<c else 2.6*(t-c);spin(b,ballway(C,0,s,rise=2.6),t)
        for i,m in enumerate(A): m.at((-1.25,1.2)[i],(47,46.2)[i],180).pose('idle',t*.4+i);m.feel('shock')
        q=ease(t/d);cam(mix((1.0,56.6,1.5),(.45,55.9,1.5),q),mix((.1,51.5,1.42),(0,51.5,1.46),q),25,shake=.012,t=t,f=7,focus=(0,51.8,1.3))
    return fr
def s_end(d):
    R=night('S');k=keeper();A=[eng(i,n) for i,n in((1,7),(2,10))];b=Ball('ball_classic',r=.115);warm((-.9,-3,2.4),(0,0,1.5),55)
    def fr(t):
        bounce(R,t,.16,2.2);k.at(0,0,4).pose('idle_relaxed',t,look=(0,0));p=k.near('Spine01',(.33,-.14,-.12));k.reach('L',p+Vector((.11,-.02,-.08)),(1,.4,-.4));spin(b,p,0);j=ease(rng(t,.35,.7));k.reach('R',k.joint('RightHand').lerp(k.near('Head',(-.40,-.12,-.02)),j),(-1,.1,-.9));k.feel('smug' if t<.4 else 'grin')
        for i,m in enumerate(A): m.at((-1.25,1.3)[i],(3.0,3.4)[i],(12,-12)[i]).pose('idle',t*.4+i);m.feel('shock')
        q=ease(t/d);cam(mix((.35,-3.4,1.45),(.05,-2.7,1.5),q),mix((0,0,1.32),(0,0,1.28),q),29,shake=.012,t=t,f=4)
    return fr
def cover():
    kib.FOG[0]=None;sky('#8fe0a6','#1f9a4d',.85);cyc('#16a05a');light('AREA',(-2.0,-3.4,2.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d8ffe6',1.4,shadow=False);k=keeper();b=Ball('ball_classic',r=.15);C=meet(k,-.05,1.3,-14);k.feel('grin');b.at(C+Vector((0,0,.03)),(.3,.2,1,.8));h=k.joint('Head');k.reach('L',h+Vector((.44,-.16,-.20)),(.3,.3,-1));k.reach('R',h+Vector((-.38,-.20,-.24)),(-.3,.3,-1));k.feel('grin');cam((h.x+.30,h.y-3.25,1.0),(h.x+.14,h.y,1.60),36,f=9,focus=h)
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('hook',s_hook,0),('over',s_over,w('l1','So')-.06),('heels',s_heels,s('l2')-.1),('kid',s_kid,s('l3')-.12),('advert',s_advert,w('l3','while')-.05),('think',s_think,s('l4')-.12),('wemb',s_wemb,s('l5')-.12),('cross',s_cross,w('l5','the',1)-.05),('dive',s_dive,s('l6')-.12),('kick',s_kick,w('l6','and')-.06),('stood',s_stood,s('l7')-.12),('inside',s_inside,s('l8')-.12),('end',s_end,w('l8','in')+.12)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
