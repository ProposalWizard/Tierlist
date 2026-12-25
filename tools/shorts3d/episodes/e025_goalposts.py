# 025 · The goalkeeper who made the goal smaller (Sweden, 2009). No names on screen.
from sets import *
KP=dict(skin='#f3cba8',hair='#e2bd6a',shirt='#23a455',trim='#0e5a2b',shorts='#17181b',socks='#23a455',boots='#f4f4f2',gloves='#f2f3f5',long=True,number=1)
BL=dict(shirt='#2a5fc4',second='#ffffff',pattern='stripes:.075',trim='#173b86',shorts='#2a5fc4',socks='#ffffff',boots='#17181b')
WH=dict(shirt='#f4f4f2',trim='#17181b',shorts='#17181b',socks='#f4f4f2',boots='#17181b')
RF=dict(shirt='#1b1d22',trim='#ffd21c',shorts='#1b1d22',socks='#1b1d22',boots='#17181b',chest=None)
def keeper(): return Man('toon-p2',**KP)
def ref(): return Man('toon-p6',skin='#eab58c',hair='#3a2a1e',**RF)
def striker(): return Man('toon-p5',skin='#f0c49c',hair='#33231a',**{**WH,'number':9})
PX=3.72;PH=2.5
def lean(o,s,dx):
    """the foot of a post pushed dx metres in; its top stays on the bar"""
    o.location.x=s*(PX-dx/2);o.rotation_euler=(0,math.atan(s*dx/PH),0)
def ground(st='N',crowd=True,back=True,g=1):
    sky('#dff0ff','#5aa9ea',.92);light('SUN',(-9,-11,14),(0,0,0),3.1,'#fff1da',angle=.05);light('SUN',(10,8,9),(0,0,0),1.,'#cfe4ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=7,crowd=('crowd_blue_0','crowd_mixed_0','crowd_blue_1','crowd_mixed_1'),board='#173b86')
    return R,(goal(52.5,1,back=back) if g else None)
def boot(m,t,t0):
    """a sneaky little kick on the spot; the boot lands at t0"""
    m.pose('mocap_kick_l',1.40+(t-t0)*(1.1 if t<t0+.45 else 1.1),loop=False,inplace=True)
def s_kick(d):
    R,G=ground();k=keeper();blades(3.6,52.2,1.8,9000)
    def fr(t):
        bounce(R,t,.03);c=.42;dx=.34*out(rng(t,c,c+.16));lean(G[1],1,dx);k.at(4.42-.12*rng(t,c,c+.4),52.38,mix(-82,-28,ease(rng(t,c+.36,c+.62))))
        if t<c+.42: boot(k,t,c);k.feel('grin')
        else: k.pose('idle',t,look=(34*math.sin(t*3),-6));k.feel('look_l' if t<c+.8 else 'smug')
        q=ease(t/d);cam(mix((3.7,47.9,.9),(3.95,48.6,1.25),q),mix((3.95,52.4,.98),(4.02,52.4,1.12),q),30,shake=.012+(.03*math.exp(-(t-c)*7) if t>c else 0),t=t,f=5)
    return fr
def s_small(d):
    lab();m=mat('#f4f4f2',.45,key='post#f4f4f2');P=[cyl(.075,2.5,m,(0,0,1.25)) for _ in(0,1)];B=cyl(.075,1,m,(0,0,2.5),(0,90,0));k=keeper();ar=flat('#ffe14a',1.1);A=[arrow(.75,.17,.36,ar,.08) for _ in(0,1)]
    def fr(t):
        w=mix(1.62,1.0,ease(rng(t,.18,.85)));[setattr(o,'location',(s*w,0,1.25)) for o,s in zip(P,(-1,1))];B.scale=(1,1,2*w+.15);k.at(0,.25,0).pose('idle_relaxed',t);k.feel('smug')
        for o,s in zip(A,(-1,1)): o.location=(s*(w+.92),-.2,1.3);o.rotation_euler=(math.radians(90),0 if s<0 else math.pi,0);o.scale=(max(.01,out(rng(t,.05,.25))),)*3
        q=ease(t/d);cam(mix((-.5,-8.4,1.7),(.35,-7.4,1.6),q),(0,0,1.45),28,f=9)
    return fr
def s_wobble(d):
    R,G=ground();k=keeper()
    def fr(t):
        bounce(R,t,.03);a=.10+.10*math.sin(t*6.5);lean(G[1],1,a);k.at(4.42,52.25,-62).pose('idle',t,look=(-6 if t<1.2 else 48,2 if t<1.2 else -4));z=1.42;k.reach('R',Vector((PX-a*(1-z/PH)+.16,52.34,z)),(.2,-.6,-.8));k.feel('oh' if t<1.15 else 'look_l' if t<1.55 else 'grin');q=ease(t/d);cam(mix((3.3,48.0,1.35),(3.75,48.9,1.5),q),mix((4.0,52.4,1.22),(4.1,52.4,1.36),q),31,shake=.012,t=t,f=5)
    return fr
def s_before(d):
    R,G=ground();k=keeper()
    def fr(t):
        bounce(R,t,.02);k.at(1.6+t*1.15,51.2,68).pose('walk_relaxed',t*1.1,look=(-52+30*math.sin(t*4),-3));k.feel('look_l' if t<.5 else 'look_r');q=ease(t/d);cam(mix((1.9,46.3,1.35),(2.6,46.9,1.45),q),mix((2.15,51.4,1.2),(2.85,51.4,1.25),q),27,shake=.015,t=t,f=6)
    return fr
def s_slide(d):
    R,G=ground();k=keeper();blades(3.5,52.3,1.5,15000);y=flat('#ffe14a',1.15);bar_=box((1,.02,.03),y,(0,51.95,.10));E_=[box((.022,.02,.16),y,(0,51.95,.10)) for _ in(0,1)];gh=cyl(.062,.5,flat('#ffe14a',1.0,.35),(PX,52.5,.25))
    def fr(t):
        bounce(R,t,.02);h=(.35,1.05);dx=.13*out(rng(t,h[0],h[0]+.12))+.13*out(rng(t,h[1],h[1]+.12));lean(G[1],1,dx);k.at(4.46-.10*rng(t,.6,.9),52.42,-88);boot(k,t if t<.7 else t-.70,.35);on=t>.42;x0=PX-dx;[show(o,on) for o in [bar_,*E_,gh]];bar_.scale=(max(.01,dx),1,1);bar_.location.x=PX-dx/2;E_[0].location.x=x0;E_[1].location.x=PX;q=ease(t/d);cam(mix((3.25,50.75,.42),(3.4,50.95,.46),q),mix((3.72,52.4,.36),(3.70,52.4,.36),q),30,shake=.01,t=t,f=5,focus=(3.7,52.3,.3))
    return fr
def s_other(d):
    R,G=ground();k=keeper();lean_=lambda dx:lean(G[0],-1,dx)
    def fr(t):
        bounce(R,t,.03);c=.35;lean(G[1],1,.28);lean_(.30*out(rng(t,c,c+.14)));k.at(-4.42+.1*rng(t,c,c+.3),52.38,82)
        if t<c+.42: boot(k,t,c)
        else: k.pose('idle',t,look=(-60,-6))
        k.feel('smug' if t>c+.3 else 'grin');q=ease(t/d);cam(mix((-2.6,45.6,1.5),(-2.9,46.6,1.4),q),mix((-3.3,52.4,1.25),(-3.6,52.4,1.2),q),27,shake=.012,t=t,f=6)
    return fr
def s_wide(d):
    R,G=ground();k=keeper();m=striker();b=Ball('ball_classic');X=Vector((2.1,46.9,.11));h=Vector((PX-.02,52.32,.85))
    def fr(t):
        c=.30;hit=.66;bounce(R,t,.05);lean(G[1],1,.30);lean(G[0],-1,.30);w=t-hit;p=X if t<c else X.lerp(h,rng(t,c,hit)) if w<0 else h+Vector((3.2*w,-1.5*w,1.2*w-3*w*w));p=Vector((p.x,p.y,max(.11,p.z)));b.at(p,(1,.2,0,t*15))
        if t<1.0: m.at(2.07,44.65,180).pose('mocap_kick_l',1.40+(t-c),loop=False)
        else: m.at(2.07,46.6,180).pose('dejected',t)
        k.at(1.2,51.7,0).pose('ready_shuffle',t,look=(24 if w>0 else 0,0));k.feel('shock' if t<hit+.15 else 'smug');q=ease(t/d);cam(mix((2.2,41.2,1.4),(2.35,44.6,1.35),q),mix((2.3,50,1.2),(2.4,51.8,1.2),q),29,shake=.015+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=7,focus=(2.4,51,1.2))
    return fr
def s_clock(d):
    sky('#dff0ff','#5aa9ea',.95);light('SUN',(-9,-12,16),(0,0,0),3.3,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');B=scoreboard((0,0,4.6),'#2a5fc4','#f4f4f2',tuple((0,0,x) for x in('01:00','05:00','10:00','15:00','20:00')))
    def fr(t): B(min(4,int(t/(d*.68)*4)));q=ease(t/d);cam(mix((-2.0,-15.5,2.6),(.7,-13.6,3.4),q),mix((0,0,4.1),(0,0,4.5),q),27,f=9,shake=.015,t=t)
    return fr
def s_ref(d):
    R,_=ground('N',g=0);r=ref();A=[Man('toon-d2',skin='#eebf97',hair='#6b4a2c',**{**BL,'number':7})]
    def fr(t):
        bounce(R,t,.04);a=ease(rng(t,.45,1.));r.at(0,0,0).pose('idle',t,look=(6*math.sin(t*2),2),lean=3,turn=[('Head',(0,1,0),-24*a)]);r.feel('think' if t<.5 else 'look_r' if t<.75 else 'worry');A[0].at(.95,2.8,30).pose('idle_talk',t);A[0].feel(None);q=ease(t/d);cam(mix((.35,-2.7,1.5),(.02,-1.9,1.6),q),(.02,0,1.46),32,shake=.012,t=t,f=3.2)
    return fr
def s_wrong(d):
    R,G=ground();r=ref();k=keeper();qs=title3d('?',.8,(-.95,47.4,2.55),'#ffe14a','#5b4300',.16)
    def fr(t):
        bounce(R,t,.04);lean(G[1],1,.42);lean(G[0],-1,.42);r.at(-.95,46.6,180).pose('idle',t,turn=[('Head',(0,1,0),16*math.sin(t*3))]);r.reach('R',r.near('Head',(-.13,.10,.20)),(1,.2,-.2));pop(qs,t,.35);k.at(1.2,51.7,0).pose('idle_relaxed',t,look=(-30 if t>.5 else 0,-8));k.feel('look_l' if t<.8 else 'smug');q=ease(t/d);cam(mix((.5,38.6,2.0),(.35,39.6,1.9),q),mix((.1,51,1.55),(.1,51,1.5),q),22,shake=.012,t=t,f=9,focus=(0,49,1.4))
    return fr
def s_stop(d):
    R,_=ground('N',g=0);r=ref();wh=cyl(.018,.05,mat('#c9ccd2',.25,1,key='sil'),rot=(90,0,0));A=[Man('toon-d2',skin='#eebf97',hair='#6b4a2c',**{**BL,'number':7}),striker()]
    def fr(t):
        bounce(R,t,.04);r.at(0,30,0).pose('idle',t,look=(0,-3));r.head(wh,r.mouth(.012),(90,0,0));r.reach('L',r.near('Head',(.42,-.05,.42)),(1,.1,-.3));r.feel('oh')
        for i,m in enumerate(A): m.at((-.95,1.05)[i],(32.2,32.6)[i],(-14,16)[i]).pose('idle',t+i);m.feel(('shock','worry')[i])
        q=ease(t/d);cam(mix((-.35,26.7,1.4),(.1,27.3,1.5),q),(0,30,1.48),31,shake=.015,t=t,f=4)
    return fr
def s_push(d):
    R,G=ground();r=ref();k=keeper()
    def fr(t):
        bounce(R,t,.04);u=ease(rng(t,.15,d-.35));dx=.45*(1-u);lean(G[1],1,dx);z=1.05;x=PX-dx*(1-z/PH);r.at(x-.58,52.3,90).pose('idle',t,lean=20,mixin=[('walk',t*.9,.8,('Leg','Foot','Toe'),True)],plant=True,look=(0,-6))
        for sd,y,zz in(('L',.05,1.12),('R',-.09,.98)): r.reach(sd,Vector((x-.17,52.42+y,zz)),(0,-.5,-.8))
        r.feel('angry');k.at(2.0,53.3 if False else 51.2,14).pose('idle_relaxed',t,look=(22,-4));k.feel('look_l' if t<.7 else 'worry');q=ease(t/d);cam(mix((2.5,46.9,1.35),(2.85,47.4,1.4),q),mix((2.75,52.2,1.2),(2.95,52.2,1.2),q),28,shake=.012,t=t,f=6)
    return fr
def mic():
    o=grp_();cyl(.021,.17,mat('#17181b',.5,key='mc'),(0,0,-.085),parent=o,r2=.026);sph(.044,mat('#3b3f48',.8,key='mh'),(0,0,.03),parent=o);box((.075,.075,.055),mat('#ffd21c',.5,key='mb'),(0,0,-.045),bev=.006,parent=o);return o
def grp_(): r=D.objects.new('g',None);kib.S.collection.objects.link(r);return r
def talkshow():
    R,_=ground('N',g=0);bd=box((3.6,.08,2.5),mat('#173b86',.7,key='bkd'),(0,1.5,1.35));[words3d('KNOWITBALL',.24,flat('#ffffff',.9),(x,1.44,z),depth=0) for z in(.75,1.35,1.95,2.4) for x in((-1.05,.55) if z in(.75,1.95) else (-.35,1.2))];return R
def s_mic(d):
    R=talkshow();k=keeper();p=Man('toon-mgr3',skin='#8f5a3a',hair='#1b1310',suit='#2a3140');o=mic()
    def fr(t):
        k.at(.30,.15,-22).pose('idle_relaxed',t,look=(-18,0));k.feel(None if t<.6 else 'oh' if t<.8 else 'think');p.at(-.52,-.25,58).pose('idle_talk',t,look=(8,-2));u=ease(rng(t,.1,.6));h=Vector((-.12,-.10-.05*(1-u),1.30+.03*math.sin(t*3)));p.reach('L',h+Vector((-.05,.0,-.10)),(0,.3,-1));p.feel(('talk','talk2','talk',None)[int(t*9)%4]);o.location=h+Vector((.04,.0,.07));o.rotation_euler=(0,math.radians(22),0);q=ease(t/d);cam(mix((-.4,-4.3,1.55),(-.1,-3.5,1.55),q),(-.08,0,1.40),30,shake=.012,t=t,f=4,focus=(0,0,1.5))
    return fr
def held(k,o,t):
    h=k.near('Head',(-.07,-.30,-.10));o.location=k.root.location+Vector((-.13,-.36,1.42));o.rotation_euler=(math.radians(-24),math.radians(26),0)
def arm_(o):
    sph(.05,mat('#8f5a3a',.6,key='hnd'),(0,0,-.13),sc=(1,1.1,1.2),parent=o);cyl(.05,.6,mat('#2a3140',.8,key='slv'),(-.10,0,-.46),(0,18,0),r2=.042,parent=o)
def s_think(d):
    R=talkshow();k=keeper();o=mic();arm_(o)
    def fr(t):
        k.at(.02,0,0).pose('idle',t,look=(0,-2));held(k,o,t);k.feel('look_l' if t<.45 else 'look_r' if t<.95 else 'worry');q=ease(t/d);cam(mix((.12,-2.05,1.58),(.03,-1.65,1.60),q),(.02,0,1.56),36,shake=.008,t=t,f=3)
    return fr
def s_yes(d):
    R=talkshow();k=keeper();o=mic();arm_(o)
    def fr(t):
        n=max(0,math.sin((t-.25)*9))*math.exp(-max(0,t-.9)*3) if t>.25 else 0;k.at(.02,0,0).pose('idle',t,look=(0,-2+17*n));held(k,o,t);k.feel('worry' if t<.22 else 'talk' if .42<t<.62 else 'grin');q=ease(t/d);cam(mix((.0,-1.85,1.60),(.0,-1.6,1.60),q),(.02,0,1.56),36,shake=.008,t=t,f=3)
    return fr
def s_end(d):
    R,G=ground();k=keeper();blades(3.6,52.2,1.6,8000)
    def fr(t):
        bounce(R,t,.05);c=.38;dx=.42*out(rng(t,c,c+.14));lean(G[1],1,dx);k.at(4.42-.12*rng(t,c,c+.4),52.38,mix(-82,-14,ease(rng(t,c+.3,c+.55))))
        if t<c+.36: boot(k,t,c)
        else: k.pose('idle_relaxed',t,look=(4,-5))
        k.feel('smug' if t<.75 else 'laugh');q=ease(t/d);cam(mix((3.5,48.3,1.15),(3.8,49.0,1.3),q),mix((4.05,52.4,1.05),(4.25,52.4,1.08),q),30,shake=.012,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffd0c8','#d8372c',.7);cyc('#e0402f');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),240,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),170,'#ffe0d8',1.4,shadow=False);k=keeper();m=mat('#f4f4f2',.45,key='post#f4f4f2');cyl(.075,2.0,m,(.56,-.1,.8),(0,9,0));ar=arrow(.62,.16,.32,flat('#ffe14a',1.1),.07);ar.location=(1.28,-.25,.62) if False else (1.06,-.35,.78);ar.rotation_euler=(math.radians(90),math.pi,0);k.at(-.16,-.05,10).pose('idle_relaxed',.4,look=(-6,0));k.reach('L',Vector((.42,-.12,1.18)),(.3,.4,-1));k.feel('smug');cam((.20,-3.55,1.42),(.22,0,1.52),36,f=5,focus=(0,-.1,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('kick',s_kick,0),('small',s_small,w('l1','make')-.05),('wobble',s_wobble,s('l2')-.1),('before',s_before,s('l3')-.1),('slide',s_slide,w('l3','kicked')-.3),('other',s_other,w('l3','on')-.15),('wide',s_wide,s('l4')-.1),('clock',s_clock,w('l4','For')-.1),('ref',s_ref,s('l5')-.15),('wrong',s_wrong,w('l5','and')-.06),('stop',s_stop,s('l6')-.05),('push',s_push,w('l6','and')-.06),('mic',s_mic,s('l7')-.1),('think',s_think,w('l7','ever')-.06),('yes',s_yes,s('l8')-.05),('end',s_end,T['l8']['e']+.1)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
