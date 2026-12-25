# 001 · The goalkeeper who got left behind (Charlton at Chelsea, Christmas Day 1937). Facts: README of the series.
from sets import *
FC='#dfe4e8'
KP=dict(skin='#f2c6a0',hair='#b5431a',shirt='#1f6b3f',trim='#174f2f',shorts='#f0eee6',socks='#23262b',boots='#4a2f1c',long=True,roll=True,chest=None)
RED=dict(shirt='#b4202c',trim='#f0eee6',shorts='#f0eee6',socks='#23262b',boots='#33241a',long=True,chest=None)
BLUE=dict(shirt='#2348a6',trim='#f0eee6',shorts='#f0eee6',socks='#23262b',boots='#33241a',long=True,chest=None)
COP=dict(skin='#e9b48e',hair='#8d8d8d',suit='#161b29',tunic='#d9dce2')
def foggy(den=.12,start_=2.,sun=1.5,sky_=.95):
    sky(FC,strength=sky_);fog(FC,den,start_);light('SUN',(-3,-5,7),(0,0,0),sun,'#fff6ea',angle=.35);light('AREA',(3,3.5,3.2),(0,0,1.2),0,'#ffffff',2,shadow=False)
def dusk(den,st):
    c='#b3bec7';sky(c,strength=.8);fog(c,den,st);light('SUN',(3,9,5),(0,0,0),1.1,'#f3f7ff',angle=.3);light('SUN',(-3,-6,5),(0,0,0),.8,'#fff0dc',shadow=False)
def edge(x,y,e=170,c='#ffffff'): return light('AREA',(x+1.6,y+2.2,3.),(x,y,1.2),e,c,1.4,shadow=False)
def keeper(): return Man('toon-p2',**KP)
def reds(n): return [Man(b,skin=s,hair=h,**RED) for b,s,h in (('toon-p1','#f0c8a2','#3a2416'),('toon-p5','#f4d3b4','#1c1a1a'),('toon-p6','#eab58c','#5b3a1f'),('toon-d2','#eebf97','#6b4a2c'))[:n]]
def blues(n): return [Man(b,skin=s,hair=h,**BLUE) for b,s,h in (('toon-p6','#efc19a','#33241a'),('toon-d3','#f1caa6','#6e4a28'),('toon-p2','#eebf97','#1d1714'))[:n]]
def mood(m,t,base=None,blinks=(.9,2.6)): m.feel('blink' if any(b<=t<b+.11 for b in blinks) else base)
def talk(m,t,on,brow=''):
    k=int(t*9.5);m.feel({'':['talk','talk2','talk',None],'up':['talk','oh','talk2','talk']}[brow][k%4] if on else None)
def breath(m,n=2):
    C=fogcards(n,(0,0,0,0),(0,0),(.3,.3),seed=5,a=.26)
    def f(t):
        p=m.joint('Head')
        for i,(o,_,_) in enumerate(C): u=((t*.55+i/n)%1);o.scale=(.2+1.0*u,)*3;f0=m.root.rotation_euler.z;q=m.mouth();o.location=(p.x+.02*i+.22*u+math.sin(f0)*(.2+.2*u),p.y-math.cos(f0)*(.2+.2*u),p.z+q[2]-.03-.10*u);o.hide_render=u>.85
    return f
# ------------------------------------------------------------------ shots
def s_face(d):
    foggy(.2,.9);pitch('pitch_old');goal(52.5,1,True,'#e9e6dc');k=keeper();edge(0,51.4,120);C=fogcards(7,(-9,9,44,50.2),(.6,2.4),(6,9),2,a=.35);b=breath(k)
    def fr(t):
        k.at(0,51.5,0).pose('ready_shuffle',t,look=(16*math.sin(t*2.1),-6));k.feel('stare' if t>.12 else 'stare');b(t);drift(C,t);x=ease(rng(t,.1,d));cam(mix((.10,50.36,1.42),(-.9,47.3,1.0),x),mix((0,51.4,1.40),(0,51.6,1.12),x),mix(40,30,x),shake=.02,t=t,f=2.4)
    return fr
def s_alone(d):
    foggy(.026,9.,1.5);pitch('pitch_old');goal(52.5,1,True,'#e9e6dc');k=keeper();C=fogcards(16,(-30,30,20,50),(.3,1.6),(12,20),3,a=.42)
    def fr(t):
        k.at(0,51.4,0).pose('ready_shuffle',t);drift(C,t);x=out(rng(t,0,d+.5));cam(mix((-.8,46.4,1.3),(0,27,13.5),x),mix((0,51.5,1.1),(0,47.2,0),x),mix(30,31,x),f=8)
    return fr
def s_xmas(d):
    foggy(.02,17.,2.2);pitch('pitch_old');R=terrace(-44,44,27.,10);A=reds(2);B=blues(2);bl=Ball('ball_1937',rough=.8);m=mat('#f6f4ec',.5,key='let');g=mat('#c22a36',.5,key='letr')
    title3d('CHRISTMAS DAY',1.12,(0,13.2,5.5),'#e2303f','#5c0d16');title3d('1937',2.7,(0,13.2,3.55),'#ffffff','#5c0d16');[(box((7.4,.06,.8),mat('#173b2c',.7,key='hb'),(x,26.8,.52)),words3d('KNOWITBALL',.62,flat('#f3efe2',.85,fog=True),(x,26.74,.52),depth=0)) for x in (-23,-15.4,-7.8,-.2,7.4,15,22.6)];C=fogcards(8,(-20,20,16,27),(.5,2),(10,16),4,a=.3);edge(0,13,300)
    def fr(t):
        bounce(R,t,.06);drift(C,t);x=rng(t,0,d)
        for i,p in enumerate(A): p.at(-3.4+i*5.+t*1.8,9.6+i*1.2,-90 if i==0 else -82).pose('dribble_run' if i==0 else 'run',t+i*.3)
        for i,p in enumerate(B): p.at(-5.6+i*8.6+t*1.75,10.4-i*.6,-90).pose('run',t+.2+i*.35)
        bl.at((-2.6+t*1.8+.25*math.sin(t*8),9.45,.12),(0,1,0,t*14));cam(mix((-3.2,-2.9,.9),(1.4,-1.2,1.3),ease(x)),mix((-.6,13,2.95),(.3,13,3.05),x),29,shake=.02,t=t,f=6)
    return fr
def s_roll(d):
    foggy(.3,60.,1.8);pitch('pitch_old');goal(52.5,1,True,'#e9e6dc');k=keeper();terrace(-40,40,-60,8);A=reds(3);B=blues(3);C=[fogcards(9,(-26,26,-q,-q+4),(.8,3.),(12,18),q,a=.6) for q in (0,3)]
    P=[(-6,28),(3,24),(9,33),(-10,20),(1,34),(6,18)]
    def fr(t):
        x=rng(t,.2,d-.2);st=mix(58,2.6,x**.75);fog(FC,mix(.12,.34,x),st)
        for G,q in zip(C,(0,3)):
            for i,(o,ox,v) in enumerate(G): o.location=(ox+v*t,51-st-2-q+(i%3),o.location.z)
        k.at(0,50.6,0).pose('idle',t,look=(12*math.sin(t*1.3),0))
        for i,p in enumerate(A+B): X,Y=P[i];p.at(X+math.sin(t*.9+i)*1.2,Y-(t*1.4 if i<3 else t*1.2),0 if i<3 else 10).pose('jog' if i%2 else 'run',t+i*.21)
        cam((mix(.95,.75,x),53.6,2.0),(-.62,40,1.0),27,shake=.015,t=t,f=5,focus=(0,46,1.3))
    return fr
def s_attack(d):
    foggy(.13,5.,1.7);pitch('pitch_old');A=reds(3);bl=Ball('ball_1937',rough=.8);blades(0,27,4.5,14000);C=fogcards(8,(-9,9,10,20),(.5,2),(8,12),6,a=.4)
    def fr(t):
        drift(C,t)
        for i,p in enumerate(A): p.at((-.95,.3,1.35)[i],(22.6,23.4,21.9)[i]-t*6.1,0).pose('dribble_run' if i==1 else 'sprint',t+i*.22)
        bl.at((.35+.12*math.sin(t*9),22.5-t*6.1+.25*math.sin(t*8.5),.115),(1,0,0,t*22));cam((mix(.2,.0,t/d),27.2-t*2.0,.38),(.25,18-t*4,1.05),30,shake=.03,t=t,f=5)
    return fr
def s_smug(d):
    foggy(.1,3.2,1.6);pitch('pitch_old');goal(52.5,1,True,'#e9e6dc');k=keeper();edge(0,51.3,150);C=fogcards(8,(-7,7,52.2,54.2),(.6,2.4),(6,10),7,a=.32);br=breath(k)
    w=flat('#ffffff',1.05);cl=[sph(r,w,(x,y,z),(1,.25,1)) for x,y,z,r in ((.86,51.7,2.42,.52),(.46,51.7,2.3,.38),(1.28,51.7,2.34,.4),(.68,51.7,2.72,.4),(1.1,51.7,2.7,.38),(.34,51.62,1.93,.09),(.24,51.6,1.82,.055))]
    a=Man('toon-p4',scale=.42,skin='#eebf97',hair='#2b1d14',**RED);e=Man('toon-p6',scale=.42,skin='#efc19a',hair='#33241a',**BLUE);bub=cl+[a.me,e.me]
    def fr(t):
        k.at(-.14,51.4,0,.022*abs(math.sin(t*6.2))).pose('idle',t,look=(-9,-3),mixin=[('applause',t*1.3,1.,('Arm','Hand','Shoulder'),True)],curl=.5);k.feel('smug' if t>.35 else 'think');br(t);drift(C,t);on=t>1.05
        for o in bub: o.hide_render=not on
        s=out(rng(t,1.05,1.3));[setattr(o,'scale',(r*s,r*.25*s,r*s)) for o,r in zip(cl,(.52,.38,.4,.4,.38,.09,.055))]
        a.at(.66,51.35,0,2.03).pose('celebrate_fist',t-1.0);a.feel('laugh');e.at(1.13,51.35,0,2.03).pose('dejected',t);e.feel('sad');x=ease(rng(t,.7,1.4));cam(mix((-.60,48.7,1.3),(.50,46.75,1.5),x),mix((-.12,51.4,1.32),(.44,51.4,1.60),x),mix(36,32,x),shake=.012,t=t,f=4)
    return fr
def s_line(d):
    foggy(.12,1.2,1.3);pitch('pitch_old');goal(52.5,1,True,'#e9e6dc');k=keeper();C=fogcards(10,(-12,12,36,48),(.4,2.4),(8,13),8,a=.38);blades(0,52.6,2.2,9000)
    def fr(t):
        k.at(.25*math.sin(t*1.4),50.9,0).pose('ready_shuffle',t);drift(C,t);x=rng(t,0,d);cam((mix(-1.5,-.7,x),mix(56.2,54.9,ease(x)),mix(.55,.75,x)),(.15,49,1.15),30,shake=.012,t=t,focus=(0,50.9,1),f=4)
    return fr
def s_eyes(d):
    foggy(.3,.6,1.6);pitch('pitch_old');goal(52.5,1,True,'#e9e6dc');k=keeper();edge(0,51.3,120);br=breath(k)
    def fr(t):
        k.at(0,51.4,0).pose('ready_shuffle',t*.7,look=(0,-4));k.feel('look_l' if t<d*.36 else 'blink' if t<d*.44 else 'look_r' if t<d*.86 else 'stare');br(t);cam((.02,mix(50.52,50.72,t/d),1.42),(0,51.4,1.42),50,shake=.006,t=t,f=2.4)
    return fr
def s_ref(d):
    foggy(.12,2.8,1.8);pitch('pitch_old');r=Man('toon-mgr2',skin='#eab892',hair='#241a14',suit='#1b1b20');A=reds(1);B=blues(2);edge(0,20,190);C=fogcards(9,(-8,8,22,27),(.5,2.4),(7,11),9,a=.4);wh=cyl(.018,.05,mat('#c9ccd2',.25,1,key='sil'),rot=(90,0,0))
    def fr(t):
        r.at(0,20,0).pose('wave',t*1.5+.35,look=(0,-3));r.feel('oh' if t<1.0 else 'talk' if int(t*8)%2 else 'talk2');r.head(wh,r.mouth(.012),(90,0,0));wh.hide_render=t>1.0;drift(C,t)
        for i,m in enumerate(A+B): m.at((-1.7,1.6,2.6)[i]+t*(-.35,.4,.5)[i],(21.8,21.6,23.)[i]+t*1.1,(160,195,170)[i]).pose('slump_walk' if i else 'walk',t+i*.4)
        x=ease(rng(t,0,d));cam(mix((.5,18.1,1.45),(-.45,17.0,1.35),x),(0,20,1.36),34,shake=.02,t=t,f=3.2)
    return fr
def s_inside(d):
    foggy(.04,5.,.7,.55);pitch('pitch_old');bk=mat(tex=tx('bricks'),uvscale=(3.6,2.2),rough=.95,key='bk')
    for s in(-1,1): plane(6,6.5,mat(tex=tx('bricks'),uvscale=(2.3,2.5),rough=.95,key='bk'),(s*4.15,30,3.25),(90,0,0))
    plane(2.3,3.6,mat(tex=tx('bricks'),uvscale=(.9,1.4),rough=.95,key='bk2'),(0,30,4.7),(90,0,0));wd=mat('#3b2a1e',.6,key='wd');box((.16,.3,2.9),wd,(-1.18,29.95,1.45));box((.16,.3,2.9),wd,(1.18,29.95,1.45));box((2.5,.3,.18),wd,(0,29.95,2.92));cw=mat('#d9a566',.8,fog=False,key='cw');box((2.4,.1,2.95),cw,(0,34.2,1.47));box((.1,4.2,2.95),cw,(-1.22,32.1,1.47));box((.1,4.2,2.95),cw,(1.22,32.1,1.47));box((2.5,4.2,.1),cw,(0,32.1,2.98));light('POINT',(0,32.6,2.4),e=260,c='#ffc06a',size=.6,shadow=False);box((2.4,4.2,.05),mat('#7a5a3a',.8,fog=False,key='fl'),(0,32.1,0));box((2.5,.06,.5),mat('#1c3a2c',.6,key='sgb'),(0,29.9,3.34));words3d('DRESSING ROOMS',.34,flat('#f0eadb',.9),(0,29.84,3.33),depth=0);light('AREA',(0,31.4,2.5),(0,26,.4),620,'#ffb050',1.7);M_=[m for p in zip(reds(3),blues(3)) for m in p];C=fogcards(6,(-7,7,25,29),(.2,1.0),(6,9),10,a=.28);dr=box((2.2,.09,2.85),mat('#5a3b24',.6,key='dr'),(0,0,0));pv=D.objects.new('pv',None);kib.S.collection.objects.link(pv);dr.parent=pv;dr.location=(1.1,0,1.43);pv.location=(-1.1,29.85,0)
    def fr(t):
        drift(C,t)
        for i,m in enumerate(M_): y=29.4-(i//2)*1.15+t*3.0;m.at((-.45,.45)[i%2],min(y,33.6),180).pose('jog',t+i*.23);m.see(y<33.4)
        a=ease(rng(t,d-.62,d-.1));pv.rotation_euler=(0,0,math.radians(mix(-112,0,a)));cam((mix(1.7,.9,t/d),mix(20.2,21.0,t/d),1.15),(0,30,1.75),30,shake=.012,t=t,f=5)
    return fr
def s_shape(d):
    dusk(.085,3.);pitch('pitch_old');k=keeper();c=Man('toon-mgr',**COP);C=fogcards(12,(-7,7,36,46),(.2,1.6),(6,10),11,c='#c3ccd3',a=.34)
    def fr(t):
        k.at(.62,50.1,0).pose('ready_shuffle',t,look=(6,-4));y=mix(37.2,42.0,t/d);c.at(-.35,y,180).pose('walk_formal',t);drift(C,t);cam((mix(.18,.1,t/d),52.9,1.7),(-.02,44,1.15),30,shake=.015,t=t,focus=(-.3,y,1.5),f=3.5)
    return fr
def s_cop(d,cut=1.45):
    dusk(.1,2.2);pitch('pitch_old');c=Man('toon-mgr',**COP);h=helmet();h.scale=(1.07,)*3;edge(0,46.5,230,'#eaf2ff');C=fogcards(10,(-6,6,50.4,52.6),(.3,2.2),(6,9),12,c='#c9d1d7',a=.4);G=fogcards(3,(-1.2,1.2,44.9,45.5),(.8,1.8),(3,4),13,c='#c9d1d7',a=.45)
    def fr(t):
        near=t>=cut;y=46.4 if near else mix(49.3,47.3,t/cut);c.at(0,y,0);c.pose('idle' if near else 'walk_formal',t,look=(0,6 if near else 0));c.head(h,(0,-.004,.178));c.feel('one' if False else ('think' if near else None));drift(C,t)
        for o,_,_ in G: o.hide_render=not(near and t<cut+.5)
        for i,(o,x,v) in enumerate(G): o.location.x=x*(1+4*rng(t,cut,cut+.5))
        if near: x=out(rng(t,cut,cut+.35));cam(mix((-.5,41.8,.55),(-.38,44.0,.95),x),mix((0,46.4,1.2),(0,46.4,1.45),x),34,shake=.012,t=t,f=3)
        else: cam((.55,45.55,.16),(-.05,mix(49.3,47.3,t/cut),.36),62,shake=.012,t=t,f=2.8)
    return fr
def s_what(d):
    foggy(.2,1.8,1.6);pitch('pitch_old');c=Man('toon-mgr',**COP);h=helmet();h.scale=(1.07,)*3;k=keeper();edge(0,46.5,200,'#eaf2ff');C=fogcards(8,(-6,6,47.6,50),(.4,2.4),(5,8),14,a=.42)
    def fr(t):
        c.at(-.05,46.5,-12).pose('talk',t+.4,look=(0,10),lean=6);c.head(h,(0,-.004,.178));talk(c,t,t<1.62,'up');k.at(.78,45.15,178).pose('idle',t);drift(C,t);x=ease(t/d);cam(mix((.30,43.7,1.62),(.24,43.95,1.62),x),(.02,46.5,1.52),34,shake=.012,t=t,focus=(-.05,46.4,1.6),f=2.8)
    return fr
def s_watch(d):
    kib.FOG[0]=None;sky('#6fd0ee','#1590c8',1.);cyc('#1ba3d6').location=(0,2.2,-2.6);c=mat('#c7a24a',.28,1,key='gold');w=mat('#f7f3e6',.6,key='dial');bk=mat('#15171c',.5,key='ink');r=D.objects.new('w',None);kib.S.collection.objects.link(r);cyl(1.,.16,c,(0,.04,0),(90,0,0),parent=r,seg=64);cyl(.9,.02,w,(0,-.05,0),(90,0,0),parent=r,seg=64);tube([(math.cos(a/40*6.2832)*.95,-.06,math.sin(a/40*6.2832)*.95) for a in range(40)],.055,c,True).parent=r;cyl(.09,.22,c,(0,.04,1.1),parent=r);tube([(math.cos(a/30*6.2832)*.17,.04,1.32+math.sin(a/30*6.2832)*.17) for a in range(30)],.035,c,True).parent=r
    for i in range(12): a=i/12*6.2832;words3d(str(i or 12),.17,bk,(math.sin(a)*.73,-.065,math.cos(a)*.73),depth=.004,parent=r)
    v=[(0,-.068,0)]+[(math.sin(a/24*1.5708)*.62,-.068,math.cos(a/24*1.5708)*.62) for a in range(25)]
    seg=[obj(mesh([v[0],v[q+1],v[q+2]],[(0,1,2)]),flat('#19c3e6',1.1),parent=r) for q in range(24)];hm=box((.045,.02,.66),bk,parent=r);hh=box((.06,.02,.42),bk,parent=r);cyl(.05,.04,bk,(0,-.09,0),(90,0,0),parent=r);light('AREA',(-2,-3,3),(0,0,0),260,'#ffffff',2);light('AREA',(2.5,-1,1),(0,0,0),90,'#bfe0ff',1.5,shadow=False);n=title3d('15 MINUTES',.5,(0,-.35,1.95))
    def fr(t):
        x=ease(rng(t,.25,1.25));a=x*1.5708;hm.location=(math.sin(a)*.31,-.085,math.cos(a)*.31);hm.rotation_euler=(0,a,0);b=2.55+x*.13;hh.location=(math.sin(b)*.19,-.08,math.cos(b)*.19);hh.rotation_euler=(0,b,0)
        for q,o in enumerate(seg): o.hide_render=q>=x*24-.01
        r.rotation_euler=(math.radians(-6),0,math.radians(mix(-20,8,t/d)));show(n,t>.85);s=.8+.2*out(rng(t,.85,1.05));n.scale=(s,)*3;cam((mix(-.5,.3,t/d),mix(-8.3,-7.3,t/d),.30),(0,0,.12),32,f=5)
    return fr
def s_gulp(d):
    foggy(.22,1.4,1.6);pitch('pitch_old');goal(52.5,1,True,'#e9e6dc');k=keeper();edge(0,51.3,130);br=breath(k)
    def fr(t):
        k.at(0,51.4,0).pose('idle',t,look=(0,-3 if t<.5 else 4));k.feel('shock' if t<.62 else 'worry');br(t);x=out(rng(t,0,.3));cam((.1,mix(49.9,50.42,x),1.6),(0,51.4,1.6),42,shake=.01,t=t,f=2.8)
    return fr
def room(warm=1.):
    sky('#3a2c22',strength=.35);tl=mat(tex=tx('tiles'),uvscale=(4,2),rough=.35,spec=.5,key='tl');wd=mat(tex=tx('wood'),uvscale=(2,1),rough=.7,key='wdd')
    plane(9,3.4,tl,(0,3.2,1.7),(90,0,0));plane(8,3.4,mat('#8fa89b',.8,key='gw'),(-4.3,-.6,1.7),(90,0,90));plane(8,3.4,mat('#8fa89b',.8,key='gw'),(4.3,-.6,1.7),(90,0,-90));plane(12,12,mat(tex=tx('wood'),uvscale=(4,4),rough=.6,key='wf'),(0,0,0))
    box((8.4,.42,.07),wd,(0,2.75,.48));box((8.4,.05,.16),wd,(0,3.12,1.95))
    for i in range(9): x=-3.8+i*.95;cyl(.02,.12,mat('#c9ccd2',.3,1,key='sil'),(x,3.05,1.95),(90,0,0));(box((.46,.07,.62),mat('#b4202c' if i%2==0 else '#6e5a48',.9,key=f'cl{i%2}'),(x,3.0,1.58),bev=.03) if i%3 else None)
    tb=mat('#e9e6df',.35,key='tub');box((3.4,1.5,.72),tb,(2.2,1.3,.36),bev=.09);box((3.1,1.2,.05),mat('#7fc4d6',.1,spec=.8,key='wat'),(2.2,1.3,.70));L=light('AREA',(0,-.4,3.2),(0,.6,0),210*warm,'#ffcf96',2.2);light('AREA',(-3,-3.5,2.4),(0,1,1),70,'#ffe2c0',2.5,shadow=False);cyl(.22,.16,mat('#2f5d4a',.4,key='shd'),(0,-.2,2.75),r2=.06);sph(.075,flat('#fff0c8',2.2),(0,-.2,2.66));cyl(.008,.6,mat('#222222',.6,key='wire'),(0,-.2,3.1))
def lads(n=4): return [Man(b,skin=s,hair=h,shirt=c,shorts=e,socks=s,boots='#33241a',chest=None,collar=False,long=False) for b,s,h,c,e in (('toon-d2','#eebf97','#6b4a2c','#f3f0e8','#4a4640'),('toon-p5','#f4d3b4','#1c1a1a','#f3f0e8','#5b4a3a'),('toon-p6','#eab58c','#5b3a1f','#e8dcc4','#3d4450'),('toon-p1','#f0c8a2','#3a2416','#f3f0e8','#4a4640'))[:n]]
def s_door(d):
    room();A=lads();k=keeper();S_=fogcards(7,(.6,3.6,.8,1.6),(1.0,1.6),(1.6,2.4),15,a=.4);wd=mat('#5a3b24',.6,key='dr');P=[(-1.15,1.5,14),(-.42,2.05,2),(.38,1.7,-8),(1.2,2.1,-16)]
    def fr(t):
        for i,(o,x,v) in enumerate(S_): o.location.z=1.0+((t*.35+i*.23)%1)*.9
        for i,m in enumerate(A): m.at(P[i][0],P[i][1],P[i][2]).pose(('talk','idle_talk','applause','talk')[i],t+i*.7,look=(0,2));m.feel(None if t<1.5 else 'laugh' if i%2 else 'grin')
        k.at(-.72,-1.7,176).pose('idle',t,look=(0,-2));x=ease(t/d);cam(mix((.1,-4.6,1.72),(.06,-3.7,1.66),x),(.04,1.6,1.12),22,shake=.015,t=t,focus=(0,1.7,1.4),f=5)
    return fr
def guffaw(m,t,i):
    """bent double, thrown back, pointing: a different belly laugh each"""
    w=math.sin(t*12.5+i*1.9);k=i%3
    if k==0: m.pose('idle',t,mixin=[('ready_shuffle',.3,.62,('Leg','Foot','Toe')),('shirt_hold',t,1.,('Arm','Hand','Shoulder'),True)],lean=40+8*w,look=(0,-24+8*w),curl=.5,plant=True)
    elif k==1: m.pose('idle',t,mixin=[('point',.95,1.,('RightArm','RightFore','RightHand','RightShoulder')),('shirt_hold',t,1.,('LeftArm','LeftFore','LeftHand','LeftShoulder'),True)],lean=6+6*w,look=(0,-12+7*w),curl=.45,plant=True)
    else: m.pose('idle',t,mixin=[('shirt_hold',t+1,1.,('Arm','Hand','Shoulder'),True)],lean=-13+6*w,look=(0,-16+7*w),curl=.4,plant=True)
    m.feel('laugh' if (int(t*8)+i)%6 else 'grin')
def s_laugh(d):
    room(1.1);A=lads();P=[(-.36,1.05,14),(.40,1.15,-12),(-.62,1.95,8),(.18,2.05,-4)];S_=fogcards(5,(1.4,3.4,1.6,2.4),(1.0,1.6),(1.4,2.2),16,a=.3);X=[Tears(m) for m in A[:2]]
    def fr(t):
        for i,(o,x,v) in enumerate(S_): o.location.z=1.1+((t*.35+i*.23)%1)*.9
        for i,m in enumerate(A): m.at(P[i][0],P[i][1],P[i][2],.0 if i<2 else .0);guffaw(m,t,(0,2,1,0)[i])
        for q in X: q.at(t)
        x=t/d;cam(mix((-.45,-1.95,1.5),(.35,-1.6,1.45),ease(x)),mix((-.08,1.4,1.22),(.02,1.4,1.3),ease(x)),24,shake=.03,t=t,f=4,focus=(0,1.1,1.4))
    return fr
def s_end(d):
    room(1.);k=keeper();A=lads(2);light('AREA',(1.6,-2.2,2.4),(0,0,1.5),60,'#ffffff',1.2,shadow=False)
    def fr(t):
        k.at(0,0,0).pose('idle',t,look=(0,5));k.feel('worry' if t<.75 else 'blink' if t<.88 else 'smug')
        for i,m in enumerate(A): m.at((-.47,.5)[i],1.35,(12,-14)[i]);guffaw(m,t,(2,0)[i])
        x=out(rng(t,0,.35));cam((.05,mix(-1.9,-1.28,x)+.0*t,1.6),(0,0,mix(1.45,1.58,x)),40,shake=.008,t=t,f=2.8)
    return fr
def lantern():
    r=D.objects.new('lan',None);kib.S.collection.objects.link(r);m=mat('#3a3f46',.35,1,key='lan');cyl(.052,.022,m,(0,0,-.075),parent=r);cyl(.045,.12,mat('#ffcf7a',.3,glow=2.2,key='lgl'),(0,0,-.005),parent=r);cyl(.058,.02,m,(0,0,.065),r2=.03,parent=r);tube([(math.cos(a/16*3.1416)*.055,0,.07+math.sin(a/16*3.1416)*.075) for a in range(17)],.006,m).parent=r;[cyl(.005,.14,m,(math.cos(a)*.05,math.sin(a)*.05,-.005),parent=r,seg=6) for a in(.8,2.4,3.9,5.5)];light('POINT',(0,0,0),e=14,c='#ffb050',size=.2,shadow=False).parent=r;return r
def cover():
    sky('#4c7f97','#17384a',.85);kib.FOG[0]=None;cyc('#2f6179');light('AREA',(-2.4,-3.4,3.2),(0,0,1.4),270,'#fff1dc',1.8);light('AREA',(2.6,1.4,2.8),(0,0,1.4),240,'#bfe6ff',1.4,shadow=False);k=keeper();c=Man('toon-mgr',**COP);h=helmet()
    k.at(-.20,-.25,4).pose('ready_shuffle',.3,look=(10,6),plant=True);k.feel('shock');c.at(.34,.42,-12).pose('idle',.2,look=(-14,-6));c.reach('R',k.near('LeftShoulder',(.12,.10,.10)),(-.4,.6,-1));c.head(h,(0,-.004,.178));h.scale=(1.07,)*3;c.feel('think');L=lantern();c.reach('L',c.near('Spine01',(.02,-.34,.02)),(1,.2,-.5));L.location=c.joint('LeftHand')+Vector((-.05,-.09,-.17));fogcards(5,(-1.6,1.6,-1.25,-.8),(.25,.7),(1.6,2.4),5,a=.30);fogcards(6,(-2.2,2.2,1.0,1.6),(.6,1.5),(2.2,3.2),6,a=.45);cam((.05,-3.15,1.50),(.06,0,1.66),36,f=5,focus=(-.2,-.3,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('bath')+1.25
    a=word('hook','before');b=s('xmas')-.12;c=word('xmas','and')-.05;q=s('quiet')-.08;m=word('quiet','so')-.05;w=s('wait')-.1;y=word('wait','waiting')-.05;o=s('off')-.1;p=word('off','and')-.05;g=s('shape')-.12;h=s('police')-.1;u=s('what')-.12;v=s('stopped')-.08;z=s('bath')-.62;r=s('bath')-.02;l=word('bath','crying')-.05
    cut=word('police','it',1)-h
    return [('face',s_face,0,a),('alone',s_alone,a,b),('xmas',s_xmas,b,c),('roll',s_roll,c,q),('attack',s_attack,q,m),('smug',s_smug,m,w),('line',s_line,w,y),('eyes',s_eyes,y,o),('ref',s_ref,o,p),('inside',s_inside,p,g),('shape',s_shape,g,h),('cop',lambda d:s_cop(d,cut),h,u),('what',s_what,u,v),('watch',s_watch,v,z),('gulp',s_gulp,z,r),('door',s_door,r,l),('laugh',s_laugh,l,l+(end-l)*.52),('end',s_end,l+(end-l)*.52,end)]
