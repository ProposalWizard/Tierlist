# 051 · Over the fence (block world fable). Words in e051_fence.json.
from blocks import *
RED='#d8232f'
def me(old=True,**k): return Blok(**{**dict(skin='#f2c79a',shirt=RED,pants='#2b3550',hair='short',hairc='#7a4320',scale=.66 if old else .54),**k})
def coat(**k): return me(hair='none',hat='beanie',hairc='#2f6fd0',**k)
def oldman(**k):
    b=Blok(**{**dict(skin='#eec3a0',shirt='#7a5a3c',pants='#4b4f5c',hair='short',hairc='#eceef2',scale=.86,face='flat'),**k})
    box((.46,.10,.15),P_('#eceef2'),(0,-.265,.075),bev=.04,parent=b.neck);[box((.17,.05,.055),P_('#eceef2'),(q*.092,-.285,.425),(0,q*7,0),bev=.02,parent=b.neck) for q in(-1,1)];return b
def kids(): return [Blok(skin=SKN[2],shirt='#2f6fd0',pants='#54412f',hair='curly',hairc='#1d1512',scale=.62),Blok(skin=SKN[4],shirt='#f2a81d',pants='#2b3550',hair='long',hairc='#c98a3a',scale=.60)]
def fence(h=2.7,x0=-9,x1=9,snow=False,old=False):
    C=['#a5825a','#987650','#b08d64'] if old else ['#a8703f','#9a6236','#b47c49'];n=int((x1-x0)/.38)
    for i in range(n): z=h+.05*((i*7)%3);box((.35,.09,z),P_(C[(i*5)%3]),(x0+i*.38,0,z/2),bev=.02);(box((.36,.16,.09),P_('#f6faff'),(x0+i*.38,0,z+.03),bev=.03) if snow else None)
    [box((x1-x0,.10,.16),P_(C[1]),((x0+x1)/2,q*.09,z)) for z in(.6,2.0) for q in(-1,1)]
def yard(mood='day',win=True,man=True,flip=False):
    """the street, the tall fence at y=0, his house behind it with one window upstairs"""
    if mood=='day': day()
    elif mood=='dusk': day('#ffd9a8','#6f8fd0',(-8,-11,9),2.5)
    elif mood=='old': day('#f0dfb8','#d6b983',(-8,-11,14),2.7)
    else: sky('#31456f','#131c3a',.85);light('SUN',(-8,-9,12),(0,0,0),.95,'#a9c2ff',angle=.05);light('SUN',(6,10,9),(0,0,0),.5,'#8fa8e8',shadow=False)
    if flip: light('SUN',(5,12,9),(0,0,0),2.1,'#fff0d2',angle=.05,shadow=False)
    sn=mood=='snow';(plane(120,120,mat('#e4edfb',.9,key='snowg'),(0,0,0)) if sn else studs(120,120,'sand' if mood=='old' else 'green'));box((120,7,.06),P_('#cfdaf0' if sn else '#b7a98c' if mood=='old' else '#8b919d'),(0,-5.2,.02));fence(snow=sn,old=mood=='old')
    w='#8d98b8' if sn else '#e2cfa4' if mood=='old' else '#d8d2c4';box((8,.5,6.2),P_(w),(0,6.1,3.1),bev=.05);[box((8.8-i*1.3,2.2,.55),P_('#eef4ff' if sn else '#7f5a45' if mood=='old' else '#5d4a55'),(0,6.4,6.4+i*.55),bev=.06) for i in range(4)];box((1.4,.14,2.4),P_('#241a14'),(0,5.82,1.2),bev=.03)
    box((1.9,.06,2.0),flat('#ffb84a',1.) if win else P_('#141a2c'),(0,5.80,4.0));[box(s_,P_('#f4f1e8'),l,bev=.03) for s_,l in(((2.2,.85,.16),(0,5.45,2.98)),((2.2,.85,.16),(0,5.45,5.04)),((.16,.85,2.1),(-1.02,5.45,4.0)),((.16,.85,2.1),(1.02,5.45,4.0)))]
    [box((.34,.08,1.9),P_('#8c2f3f' if win else '#3a2234'),(q*.78,5.2,4.0),bev=.03) for q in(-1,1)]
    H=['#8fc9e8','#f2a48c','#b7dba0','#f3c97a'];old=mood=='old'
    for i,(x,y,f) in enumerate(((-8.6,8,0),(8.6,8,0),(-7.4,-16,180),(0,-17,180),(7.4,-16,180))):
        house(x,y,6,5,4.4+(i%3)*.5,'#7d88ab' if sn else '#dcc79a' if old else H[i%4],'#eef4ff' if sn else '#8a6a4a' if old else '#c2453c',f)
        if sn: s_=1 if f==0 else -1;[box((1.0,.2,1.0),flat('#ffcf7a',1.2),(x+q*6*.29,y-s_*2.62,(4.4+(i%3)*.5)*.62)) for q in(-1,1)]
    if not sn and mood!='old': [tree(x,y,1.1) for x,y in((-4.8,3.4),(4.9,3.2),(-3.8,-12),(4.,-12.4))];[cloud(*q) for q in((-9,40,20,1.6),(10,44,25,1.9))]
    if man and win: m=oldman();m.at(0,5.42,0,3.0);return m
def flakes(n=90,area=(-4,4,-7,5),h=7,seed=2):
    g=random.Random(seed);F=[(sph(g.uniform(.018,.035),flat('#ffffff',1.1),(0,0,-9),seg=6),g.uniform(area[0],area[1]),g.uniform(area[2],area[3]),g.uniform(0,h),g.uniform(.7,1.2)) for _ in range(n)]
    def go(t):
        for o,x,y,z,v in F: o.location=(x+.2*math.sin(t*1.3+z*3),y,(z-t*v)%h)
    return go
def lantern():
    r=D.objects.new('lan',None);kib.S.collection.objects.link(r);box((.17,.17,.20),flat('#ffd27a',2.2),(0,0,0),parent=r);[box((.22,.22,.045),P_('#2b2b33'),(0,0,z),bev=.01,parent=r) for z in(-.12,.12)];[box((.02,.02,.24),P_('#2b2b33'),(a*.095,b*.095,0),parent=r) for a in(-1,1) for b in(-1,1)];l=light('POINT',(0,0,0),(0,0,-1),55,'#ffc06a',.5);l.parent=r;l.location=(0,0,0);return r
def handpos(b,i=0): bpy.context.view_layer.update();return b.arm[i].matrix_world@Vector((0,0,-.72))
def fly(b,a,z,h,u,t): p=arc(a,z,h,u);b.at(p,(1,.2,0,-t*9));return p
def s_over(d):
    m=yard('day');k=me(face='smile');K=kids();b=Ball('ball_classic',r=.2)
    def fr(t):
        c=.38;m.pose('idle',t);k.at(-.35,-3.75,180).pose('kick',t-c+.35);u=rng(t,c,c+1.5);p=fly(b,(-.12,-3.2,.2),(.55,3.2,.6),2.65,u,t)
        for i,q in enumerate(K): q.at((-1.35,1.25)[i],(-2.5,-2.2)[i],(196,164)[i]).pose('cheer' if t<1.2 else 'idle',t+i,look=(0,-22 if .5<t<1.9 else -8))
        q=ease(t/d);cam(mix((.75,-8.4,1.25),(.25,-7.5,1.5),q),mix((0,0,1.5),(.1,0,2.5),ease(rng(t,.3,1.3))),27,shake=.015,t=t,f=7,focus=(0,-2,1.5))
    return fr
def s_freeze(d):
    yard('day',man=False,flip=True);k=me(face='shock');K=kids()
    def fr(t):
        k.at(0,-4.0,180).set((30,8),(30,8),hd=(0,-12 if t<.5 else -4));k.feel('shock')
        for i,q in enumerate(K): q.at((-.80,.80)[i],(-4.75,-4.65)[i],(172,188)[i]).set((8,4),(8,4),hd=((-10,10)[i],-10));q.feel(('shock','sad')[i] if t>.35 else 'flat')
        q=ease(t/d);cam(mix((.25,-.35,1.35),(.05,-.55,1.15),q),mix((0,-4,1.0),(0,-4,.92),q),27,shake=.006,t=t,f=6,focus=(0,-4.1,1.))
    return fr
def s_man(d):
    m=yard('dusk')
    def fr(t): m.pose('idle',t*.5,look=(0,12));q=ease(t/d);cam(mix((.7,-6.6,1.9),(.15,-5.2,2.3),q),mix((0,5,3.3),(0,5,3.75),q),mix(34,46,q),shake=.008,t=t,f=8,focus=(0,5.4,4))
    return fr
def s_talks(d):
    m=yard('dusk')
    def fr(t): m.pose('idle',t*.4,look=(0,8));m.feel('bored' if t>.6 else 'flat');q=ease(t/d);cam(mix((.35,2.35,4.25),(.15,2.75,4.3),q),(0,5.3,4.42),44,shake=.005,t=t,f=5,focus=(0,5.2,4.5))
    return fr
def s_keeps(d):
    yard('dusk',man=False);m=oldman();K=[me(face='flat')]+[Blok(skin=SKN[2],shirt='#2f6fd0',pants='#54412f',hair='curly',hairc='#1d1512',scale=.62)];b=Ball('ball_classic',r=.2);[box((.9,.8,1.2),P_('#c98f55'),(x,-.75,.6),bev=.03) for x in(-.5,.55)]
    def fr(t):
        m.at(.0,mix(2.7,4.9,t/d),180).pose('walk',t*.75);m.arm[1].rotation_euler=(math.radians(-28),math.radians(-26),0);bpy.context.view_layer.update();b.at(m.body.matrix_world@Vector((.63,-.10,.18)),(1,0,0,.6))
        for i,k in enumerate(K): k.at((-.48,.58)[i],-.42,180,1.62).pose('idle',t+i,look=((8,-8)[i],8))
        q=ease(t/d);cam(mix((.5,-3.5,4.7),(.2,-3.1,4.6),q),mix((0,2.9,1.7),(0,3.2,1.65),q),27,shake=.01,t=t,f=8,focus=(0,2,1.8))
    return fr
def lost(mood,kid,ball):
    yard(mood,man=False,flip=True);b=Ball(ball,r=.2) if isinstance(ball,str) and ball.startswith('ball') else None;o=b.o if b else sph(.2,P_(ball),seg=20);o.rotation_mode='QUATERNION'
    def fr(t,d):
        u=rng(t,-.05,1.2);o.location=arc((.1,-3.1,.7),(.35,.7,2.6),1.1,u);o.rotation_quaternion=Quaternion((1,.2,0),t*9);r=ease(rng(t,.05,.35))*(1-ease(rng(t,1.0,1.4)));j=.16*math.sin(3.14*rng(t,.2,.7));kid.at(0,-3.25,180,j).set((mix(8,160,r),8),(mix(8,160,r),8),hd=(0,mix(12,-22,r)));kid.feel('shock' if t<1.05 else 'sad')
        q=ease(t/d);cam(mix((.45,-.35,1.25),(.2,-.7,1.05),q),mix((.05,-3.2,1.15),(0,-3.2,.82),q),28,shake=.012,t=t,f=5,focus=(0,-3.2,1.))
    return fr
def s_six(d):
    f=lost('day',me(False,face='shock'),RED)
    return lambda t: f(t,d)
def s_dad(d):
    f=lost('old',Blok(skin='#e8bd90',shirt='#b8823a',pants='#6b5238',hair='curly',hairc='#5e3a20',scale=.56),'ball_1937')
    return lambda t: f(t,d)
def s_winter(d):
    yard('snow',win=False);k=coat(face='sad');go=flakes()
    def fr(t): go(t);k.at(.30,-3.1,180).pose('idle',t*.6,look=(0,-14));q=ease(t/d);cam(mix((1.0,-8.6,1.5),(.35,-6.9,1.75),q),mix((.1,2,2.1),(0,4,2.75),q),28,shake=.008,t=t,f=8,focus=(0,2,3))
    return fr
def s_climb(d):
    yard('snow',win=False);k=coat(face='flat');go=flakes(70,(-3,3,-6,4),6,4);L=lantern();light('AREA',(1.5,4,4),(0,0,2.8),60,'#ffd9a0',1.5,shadow=False)
    def fr(t):
        go(t);u=ease(rng(t,0,.75));z=mix(1.25,2.42,u);k.at(0,mix(-.36,-.02,u),180,z)
        if u<.75: k.set((20,6),(165+8*math.sin(t*9),6),14*math.sin(t*9),-14*math.sin(t*9),hd=(0,-6))
        else: k.pose('sit',t);k.arm[0].rotation_euler=(math.radians(-72),math.radians(24),0);k.neck.rotation_euler=(math.radians(8),0,math.radians(14*math.sin(t*2.2)))
        k.feel('flat' if t<.8 else 'shock');p=handpos(k,0);L.location=p+Vector((0,.05,-.16));q=ease(t/d);cam(mix((.55,4.5,2.3),(.25,4.0,2.7),q),mix((0,0,2.7),(0,0,2.9),q),30,shake=.012,t=t,f=5,focus=(0,0,3))
    return fr
NM='TOM ANN JOE SUE BOB PAT RON LIZ KEN MAY JIM EVE SID DOT RAY PAM STAN GWEN PETE JILL IAN KIM NEIL GAIL MARK LISA PAUL TINA GARY DAWN DEAN JO LEE KATE ADAM BETH RYAN AMY LUKE ZOE JACK MIA OWEN ELLA ALFIE LILY NOAH IVY FINN ROSE THEO ISLA'.split()
CX=9;RW=8;SX=lambda c:-2.72+c*.68
SZ=lambda r:5.05-r*.64
def shelves(y=3.4,mine=True):
    """the wall of balls: oldest at the top left, his dad's and his own side by side in the middle"""
    wd=P_('#8a5a34');box((9,.2,7),P_('#5e3d26'),(0,y+.42,3.5));plane(14,14,mat('#6e4c30',.8,key='shf'),(0,0,.0));[box((.2,9,7),P_('#6b4529'),(q*3.5,0,3.5)) for q in(-1,1)];B=[Ball(k,r=.215) for k in('ball_1937','ball_classic','ball_modern')];[b.at((0,0,-9)) for b in B];cs=sph(.215,P_('#ffffff'),(0,0,-9),seg=20);g=random.Random(5);CC=['#2f6fd0','#f2b51d','#2ea36b','#f4f4f2','#e86a92','#f2811d','#8a4bc2']
    [box((6.5,.52,.07),wd,(0,y+.08,SZ(r)-.25),bev=.01) for r in range(RW)];pp=flat('#fbf3dc',.92);ik=flat('#3a2416',1.)
    for r in range(RW):
        for c in range(CX):
            i=r*CX+c;yr=round(1962+i*63/(RW*CX-1));nm=NM[i%len(NM)];k=0 if yr<1975 else 1 if yr<1998 else 2;o=D.objects.new('b',B[k].o.data)
            if (yr>1975 and i%3==0): o.data=cs.data.copy();o.data.materials.clear();o.data.materials.append(P_(CC[i%7]))
            if (r,c)==(5,4): o.data=B[0].o.data;yr,nm=1989,'DAN'
            if (r,c)==(5,5): o.data=cs.data.copy();o.data.materials.clear();o.data.materials.append(P_(RED));yr,nm=2016,'SAM'
            kib.S.collection.objects.link(o);o.scale=(.215,)*3 if False else B[k].o.scale;o.location=(SX(c),y,SZ(r) if mine or (r,c)!=(5,5) else -9);o.rotation_euler=(g.uniform(-1,1),g.uniform(-1,1),g.uniform(-3,3));box((.50,.03,.16),pp,(SX(c),y-.20,SZ(r)-.25));words3d(f'{nm} {yr}',.115,ik,(SX(c),y-.222,SZ(r)-.25),depth=0)
def warm(e=1.): kib.FOG[0]=None;sky('#5a3a22',strength=.55);light('AREA',(-2.2,-2.2,5),(0,3,2.6),330*e,'#ffd08a',2.);light('AREA',(2.6,-1,2.6),(0,3,2.4),130*e,'#ffb765',2.,shadow=False)
def s_there(d):
    warm();shelves();k=coat();L=lantern()
    def fr(t): k.at(.1,mix(-1.5,-1.0,rng(t,0,.6)),180).pose('walk' if t<.6 else 'idle',t,look=(10*math.sin(t*1.6),-16));k.arm[0].rotation_euler=(math.radians(-60),math.radians(14),0);L.location=handpos(k,0)+Vector((0,0,-.16));q=ease(t/d);cam(mix((.55,-3.7,1.25),(.15,-4.9,1.9),q),mix((.05,2,1.7),(0,3,2.5),q),27,shake=.01,t=t,f=7,focus=(0,3,2.4))
    return fr
def s_every(d):
    warm();shelves()
    def fr(t): q=ease(t/d);cam(mix((-1.9,.95,4.75),(1.55,.75,3.2),q),mix((-2.2,3.4,4.62),(1.35,3.4,3.1),q),29,shake=.006,t=t,f=5,focus=(mix(-2.2,1.35,q),3.3,3.8))
    return fr
def s_names(d,cut=1.02):
    warm();shelves()
    def fr(t):
        if t<cut: q=t/cut;cam(mix((-1.3,1.75,2.62),(-.95,1.75,2.6),q),mix((-1.25,3.4,2.44),(-1.,3.4,2.44),q),30,f=4,focus=(-1.1,3.25,2.4))
        else: q=ease((t-cut)/(d-cut));cam(mix((.44,-.15,1.98),(.36,.2,1.92),q),mix((.34,3.4,1.68),(.34,3.4,1.66),q),32,shake=.004,t=t,f=4,focus=(.34,3.25,1.8))
    return fr
def s_knock(d):
    warm(.8);shelves(mine=False);m=oldman(face='sad');k=coat(face='sad',scale=.68);L=lantern();b=sph(.2,P_(RED),seg=20);c=P_('#6e2f3c');[box(s_,c,l,bev=.08) for s_,l in(((1.15,.95,.42),(-.52,.62,.24)),((1.15,.26,1.55),(-.52,1.12,.80)),((.22,.95,.75),(-1.12,.62,.38)),((.22,.95,.75),(.08,.62,.38)))];box((.5,.5,.62),P_('#8a5a34'),(.62,1.15,.31),bev=.03);L.location=(.62,1.1,.76);light('AREA',(-.2,-3.2,2.6),(0,.5,1.3),85,'#ffdca8',1.6,shadow=False)
    def fr(t):
        m.at(-.52,.58,14,.10).pose('sit',t*.5,look=(mix(0,24,ease(rng(t,.3,.9))),mix(14,0,ease(rng(t,.3,.9)))));m.feel('sad' if t<1.0 else 'blink' if t<1.12 else 'smile')
        k.at(.56,-.02,-34).pose('hold',t);k.neck.rotation_euler=(0,0,math.radians(-14));k.feel('flat' if t<1.35 else 'smile');bpy.context.view_layer.update();b.location=k.body.matrix_world@Vector((0,-.66,.30))
        q=ease(t/d);cam(mix((.15,-4.7,1.55),(.06,-4.25,1.5),q),mix((.02,.4,1.0),(.04,.4,.92),q),28,f=5,focus=(0,.3,1.3))
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffd58a','#f0982a',.85);cyc('#f2a02c');light('AREA',(-2.8,-3.6,3.8),(0,0,1.2),185,'#fff2dc',2.);light('AREA',(3,-1,3),(0,0,1.2),95,'#fff0dc',1.6,shadow=False);C=['#a8703f','#9a6236','#b47c49']
    [box((.31,.08,1.0+.04*(i%3)),P_(C[i%3]),(-2.3+i*.33,0,.5),bev=.02) for i in range(15)];m=oldman(scale=1.0);m.at(-.36,.55,8,-.42).pose('idle',.4,look=(6,4));k=me(face='shock',scale=.74);k.at(.42,-.75,-6).set((58,-14),(58,-14),hd=(0,-4));b=Ball('ball_classic',r=.2);b.at((.38,-1.28,.90),(.3,.2,1,.8));cam((.0,-4.3,1.35),(.02,0,1.50),35,f=6,focus=(0,-.2,1.3))
def shots(T,word):
    w=word;C=[('over',s_over,0),('freeze',s_freeze,w('l1','nobody')-.05),('man',s_man,w('l2','Because')-.08),('talks',s_talks,w('l3','He')-.08),('keeps',s_keeps,w('l3','And')-.06),('six',s_six,w('l4','My')-.08),('dad',s_dad,w('l4','My',1)-.06),('winter',s_winter,w('l5','Then')-.1),('climb',s_climb,w('l6','So')-.08),('there',s_there,w('l7','And')-.05),('every',s_every,w('l7','Every')-.05),('names',s_names,w('l8','All')-.08),('knock',s_knock,w('l9',"He'd")-.1)];end=T['l9']['e']+1.35
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
