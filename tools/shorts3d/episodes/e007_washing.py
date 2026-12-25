# 007 · The manager who hid in the washing. Script and sounds in e007_washing.json.
from sets import *
import kib
WK=kib.W+'/007/wicker.png'
def _wicker():
    """a basket weave: upright canes, flat canes going over and under"""
    n=512;y,x=np.mgrid[0:n,0:n]/n;c=8;r=16;i=np.floor(x*c);j=np.floor(y*r);u=x*c%1;v=y*r%1;over=((i+j)%2==0);h=np.sin(v*np.pi)**.5*np.where(over,.72+.28*np.sin(u*np.pi),.35+.35*np.abs(np.cos(u*np.pi)));post=np.exp(-((u-.5)/.17)**2)*(~over)*.8;h=np.maximum(h,post);g=np.random.default_rng(3).random((r,c));tone=.88+.2*g[j.astype(int),i.astype(int)];k=(np.clip(h,0,1)*.78+.22)*tone;rgb=np.array([.86,.60,.31])[None,None]*k[...,None];a=np.ones((n,n,4),np.float32);a[...,:3]=np.clip(rgb,0,1)
    im=D.images.new('wk',n,n);im.pixels.foreach_set(a.ravel());im.filepath_raw=WK;im.file_format='PNG';im.save()
if not os.path.exists(WK): _wicker()
BLU=dict(shirt='#1d49b0',trim='#ffffff',shorts='#1d49b0',socks='#ffffff',boots='#17181b')
P_=[('toon-p1','#8f5a3a','#17110f'),('toon-p2','#efc19a','#5b3a1f'),('toon-p6','#e6b48c','#2a1c14'),('toon-d2','#6b4029','#15100e')]
def player(i,n): b,s,h=P_[i];return Man(b,skin=s,hair=h,number=n,**BLU)
def kitman(): return Man('toon-p7',skin='#f0c09a',hair='#7a5a3c',bald='clean',shirt='#1f8a5b',trim='#1f8a5b',pattern='yoke:.11',second='#ffffff',shorts='#1f8a5b',socks='#ffffff',legs='#1f8a5b',boots='#f2f2f2',long=True,chest=None)
class Boss(Man):
    """the manager: dark hair, long grey coat (the skirt of the coat hangs from his hips)"""
    def __init__(s,coat=True):
        super().__init__('toon-mgr2',skin='#e8b48c',hair='#2a211d',suit='#7d828b');s.ct=None;s.sl=[cyl(.070,.33,mat('#7d828b',.85,rim=.3,key='coat'),r2=.056) for _ in 'LR']
        if coat:
            v=[];f=[];n=30
            for j in range(7):
                q=j/6
                for i in range(n+1): a=-1.5708+.10+(6.2832-.20)*i/n;w=1+.05*q*math.sin(a*7);v.append((math.cos(a)*mix(.185,.29,q)*w,math.sin(a)*mix(.15,.27,q)*w,mix(.10,-.52,q)))
            for j in range(6):
                for i in range(n): k=j*(n+1)+i;f.append((k,k+1,k+n+2,k+n+1))
            s.ct=obj(mesh(v,f),mat('#7d828b',.85,rim=.3,key='coat'),smooth=True)
    def pose(s,*a,**k):
        super().pose(*a,**k)
        if s.ct: s.on(s.ct,'Hips')
        return s.arms_()
    def reach(s,*a,**k): super().reach(*a,**k);return s.arms_()
    def see(s,on): super().see(on);show(s.sl,on)
    def arms_(s):
        for o,n in zip(s.sl,('Left','Right')): a=s.joint(n+'ForeArm');b=s.joint(n+'Hand');d=b-a;o.location=a+d*.30;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
        return s
def official(i): m=Man(('toon-mgr','toon-mgr3')[i],skin=('#f0c6a4','#7d4c31')[i],hair=('#b9b9bc','#17110f')[i],suit='#1c2333');m.bd=[box((.085,.012,.115),mat('#ffd21c',.5,glow=.25,key='bdg'))];return m
def badge(m): m.on(m.bd[0],'Spine01',(.095,-.175,.10));return m
WT=lambda c='#f7f7f4': mat(c,.95,spec=.05,rim=.12,key='tw'+c)
def towel(seed=1,c='#f7f7f4',stripe='#1d49b0'):
    """a folded towel"""
    g=random.Random(seed);r=D.objects.new('tw',None);kib.S.collection.objects.link(r)
    for k in range(3): box((.40-.02*k,.27,.045),WT(c),(g.uniform(-.01,.01),g.uniform(-.01,.01),k*.045),(0,0,g.uniform(-3,3)),bev=.02,parent=r)
    box((.035,.275,.05),WT(stripe),(.13,0,.09),bev=.012,parent=r);return r
def drape(seed=2,R=.20,front=.10):
    """a towel over a head, short at the face"""
    v=[];f=[];n=40;K=12
    for j in range(K+1):
        for i in range(n):
            a=i/n*6.2832;fr_=max(0,-math.sin(a))**.6;s=j/K*(mix(1.35*R+.30,R*.95,fr_)+.02*math.sin(a*4+seed));an=min(1.25,s/R);r=R*math.sin(an);z=R*math.cos(an);ex=max(0,s-1.25*R);r+=ex*.18+.014*math.sin(a*9+seed)*min(1,ex/.1);z-=ex*.98;v.append((math.cos(a)*r,math.sin(a)*r*1.08,z))
    for j in range(K):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    o=obj(mesh(v,f),WT(),smooth=True);s=o.modifiers.new('s','SOLIDIFY');s.thickness=.018;return o
def ubox(sz,m,loc,parent,k=1.6):
    x,y,z=[a/2 for a in sz];V=[];U=[];F=[]
    for ax in range(3):
        for sg in(-1,1):
            a,b=[(1,2),(0,2),(0,1)][ax];h=(x,y,z);q=len(V)
            for p,r in((-1,-1),(1,-1),(1,1),(-1,1)): c=[0,0,0];c[ax]=sg*h[ax];c[a]=p*h[a];c[b]=r*h[b];V.append(tuple(c));U.append(((c[a]+3)*k,(c[b]+3)*k))
            F.append((q,q+1,q+2,q+3) if (sg>0)!=(ax==1) else (q+3,q+2,q+1,q))
    return obj(mesh(V,F,U),m,loc,parent=parent)
H=.86
class Basket:
    """wicker laundry basket on wheels. the lid is hinged at the back (+y), so it opens towards -y"""
    def __init__(s,W2=.52,D2=.42,towels=True):
        s.r=D.objects.new('bk',None);kib.S.collection.objects.link(s.r);w=mat(tex=WK,rough=.75,spec=.2,key='wick');c=mat('#8a5526',.7,key='cane');h=(H-.17)
        for q in(-1,1): ubox((2*W2,.045,h),w,(0,q*D2,.17+h/2),s.r);ubox((.045,2*D2,h),w,(q*W2,0,.17+h/2),s.r)
        ubox((2*W2,2*D2,.04),w,(0,0,.18),s.r);ring=lambda z,r,e=.02:[(-W2-e,-D2-e,z),(W2+e,-D2-e,z),(W2+e,D2+e,z),(-W2-e,D2+e,z)]
        for z,r in((H,.028),(.18,.026)): o=tube(ring(z,r),r,c,True);o.parent=s.r
        for x in(-1,1):
            for y in(-1,1): cyl(.032,h+.02,c,(x*W2,y*D2,.17+h/2),parent=s.r,seg=12);cyl(.085,.05,mat('#24262b',.5,key='whl'),(x*(W2-.07),y*(D2-.09),.085),(0,90,0),parent=s.r);cyl(.035,.056,mat('#c9ccd2',.3,1,key='hub'),(x*(W2-.07),y*(D2-.09),.085),(0,90,0),parent=s.r)
        box((2*W2-.10,2*D2-.10,.15),mat('#1b1d22',.95,spec=0,key='und'),(0,0,.095),parent=s.r)
        for q in(-1,1): o=tube([(q*(W2+.02),-.13,H-.17),(q*(W2+.09),-.10,H-.14),(q*(W2+.09),.10,H-.14),(q*(W2+.02),.13,H-.17)],.018,c);o.parent=s.r
        s.ld=D.objects.new('lid',None);kib.S.collection.objects.link(s.ld);s.ld.parent=s.r;s.ld.location=(0,D2,H+.03);ubox((2*W2+.06,2*D2+.06,.035),w,(0,-D2,.02),s.ld);o=tube([(x,y-D2,.02) for x,y in((-W2-.04,-D2-.04),(W2+.04,-D2-.04),(W2+.04,D2+.03),(-W2-.04,D2+.03))],.027,c,True);o.parent=s.ld
        g=random.Random(4);s.tw=[]
        if towels:
            for i,(x,y,z,a) in enumerate(((-.33,-.22,-.10,8),(.33,-.23,-.11,-12),(-.31,.2,-.08,80),(.32,.2,-.09,95),(0,.26,-.10,4),(-.34,-.02,-.05,60),(.34,0,-.06,110))): o=towel(i,stripe=('#1d49b0','#d8232f')[i%2]);o.parent=s.r;o.location=(x,y,H+z-.05);o.rotation_euler=(g.uniform(-.2,.2),g.uniform(-.25,.25),math.radians(a));s.tw.append(o)
            o=ubox((2*W2-.05,2*D2-.05,.02),WT(),(0,0,H-.20),s.r)
    def at(s,x,y,face=0,z=0,roll=0): s.r.location=(x,y,z);s.r.rotation_euler=(0,math.radians(roll),math.radians(face));return s
    def lid(s,a): s.ld.rotation_euler=(math.radians(-a),0,0);return s
def wall_x(x,y0,y1,cl='#2f6fae',cu='#f2ead8',h=2.9):
    L=y1-y0;y=(y0+y1)/2;q=1 if x>0 else -1;box((.1,L,h),mat(cu,.9,key='wu'+cu),(x+q*.05,y,h/2));box((.02,L,1.15),mat(cl,.6,key='wl'+cl),(x-q*.005,y,.575));box((.035,L,.07),mat('#ffffff',.6,key='wst'),(x-q*.01,y,1.18));box((.04,L,.14),mat('#26303c',.6,key='skt'),(x-q*.015,y,.07))
def door(x,y,face,c='#c8452f',txt=None):
    r=D.objects.new('dr',None);kib.S.collection.objects.link(r);r.location=(x,y,0);r.rotation_euler=(0,0,math.radians(face));box((1.12,.08,2.2),mat('#ffffff',.6,key='wst'),(0,0,1.1),parent=r);box((.96,.10,2.08),mat(c,.55,key='dr'+c),(0,-.02,1.04),parent=r);box((.34,.11,.5),mat('#bfe3f5',.2,glow=.3,key='gls'),(0,-.025,1.55),parent=r);cyl(.03,.12,mat('#c9ccd2',.3,1,key='hub'),(.38,-.09,1.0),(90,0,0),parent=r);return r
def corr(y0=-9,y1=13,W=1.55):
    """the corridor under the stand, along y"""
    sky('#dfe9f2',strength=.62);kib.FOG[0]=None;L=y1-y0;ym=(y0+y1)/2;plane(2*W,L,mat('#a9b4bd',.35,spec=.5,key='flr'),(0,ym,0));box((.12,L,.004),mat('#ffd21c',.6,key='yl'),(-.98,ym,.002))
    for q in(-1,1): wall_x(q*W,y0,y1)
    box((2*W,L,.1),mat('#e4e6e4',.9,key='cei'),(0,ym,2.95));box((2*W,.1,2.9),mat('#f2ead8',.9,key='wu#f2ead8'),(0,y1,1.45));door(0,y1-.08,0,'#2f9a5b')
    for x,r,c in((1.32,.06,'#d8432f'),(1.16,.04,'#c9ccd2')): cyl(r,L,mat(c,.4,key='pp'+c),(x,ym,2.72),(90,0,0),seg=14)
    for k in range(int(L//3)): y=y0+1.5+k*3;box((.9,.22,.05),flat('#fffdf2',1.35),(-.1,y,2.88))
    for i,y in enumerate((1.5,6.5)): door((-1,1)[i]*(W-.03),y,(90,-90)[i])
    light('AREA',(0,1.5,2.75),(0,1.5,0),70,'#fff6e4',2.2);light('AREA',(0,7,2.75),(0,7,0),60,'#fff6e4',2.)
def key_(x,y,e=60): return light('AREA',(x-1.0,y-2.4,2.4),(x,y,1.1),e,'#fff4e2',1.3)
def shirt3(x,y,z,n,c='#1d49b0'):
    m=mat(c,.8,rim=.2,key='hs'+c);under([box((.46,.10,.60),m,(0,0,0),bev=.04)]+[box((.24,.09,.20),m,(s*.29,0,.18),(0,s*30,0),bev=.03) for s in(-1,1)]+[words3d(str(n),.34,flat('#ffffff',.95),(0,-.056,-.02),depth=0)],0,(x,y,z))
def room(nums=(7,10,4,9,1,6)):
    """the home dressing room: shirts on pegs, a long bench"""
    sky('#dfe9f2',strength=.62);kib.FOG[0]=None;plane(9,11,mat('#b9c2c9',.4,spec=.4,key='flr2'),(0,-2.5,0));box((9,.1,6),mat('#eef1ee',.9,key='rw'),(0,2.05,3.));box((9,.03,1.0),mat('#2f6fae',.6,key='wl#2f6fae'),(0,1.99,.5));box((9,.04,.06),mat('#ffffff',.6,key='wst'),(0,1.98,1.02));wd=mat('#b9803f',.6,key='bnch');box((8,.45,.07),wd,(0,1.68,.46),bev=.015);[box((.07,.4,.44),wd,(x,1.68,.22)) for x in(-3,-1.5,0,1.5,3)];box((8,.06,.12),wd,(0,1.96,2.12))
    for i,n in enumerate(nums): shirt3((i-2.5)*.95,1.84,1.66,n)
    light('AREA',(-1.5,-2.2,3.1),(0,.4,1),120,'#fff6e4',2.2);light('AREA',(2.5,-1,2.8),(0,.8,1),45,'#dcecff',2.,shadow=False)
def clock(loc,r=.34):
    g=D.objects.new('ck',None);kib.S.collection.objects.link(g);g.location=loc;cyl(r*1.12,.06,mat('#22262e',.5,key='ckr'),(0,0,0),(90,0,0),parent=g,seg=40);cyl(r,.07,mat('#ffffff',.6,glow=.25,key='ckf'),(0,-.01,0),(90,0,0),parent=g,seg=40);dk=flat('#1a1d24',1.)
    for k in range(12): a=k/12*6.2832;box((.02,.01,.06),dk,(math.sin(a)*r*.84,-.05,math.cos(a)*r*.84),(0,math.degrees(a),0),parent=g)
    hs=[]
    for L,w in((r*.5,.034),(r*.78,.022)): e=D.objects.new('hd',None);kib.S.collection.objects.link(e);e.parent=g;e.location=(0,-.055,0);box((w,.01,L),dk,(0,0,L/2-.02),parent=e);hs.append(e)
    def f(h): hs[0].rotation_euler=(0,h/12*6.2832,0);hs[1].rotation_euler=(0,h%1*6.2832,0)
    return f
EY=-.64  # how low he stands so that only his eyes are over the edge
def inside(b,m,t,z=EY,face=0,look=(0,0),y=-.07,x=0.):
    p=b.r.location;a=b.r.rotation_euler.z;m.at(p.x+x*math.cos(a)-y*math.sin(a),p.y+x*math.sin(a)+y*math.cos(a),math.degrees(a)+face,p.z+z).pose('idle_relaxed',t,look=look)
    for s,g in(('L',1),('R',-1)): m.reach(s,m.near('Spine01',(g*.14,-.17,.12)),(g*.3,.2,-1))
def push(k,b,t,lean=9,clip='walk',hz=H+.05):
    """the kit man behind the basket, both hands on its back edge"""
    p=b.r.location;k.at(p.x,p.y+.98,0,0).pose(clip,t,lean=lean,inplace=True)
    for s,g in(('L',1),('R',-1)): k.reach(s,Vector((p.x+g*.30,p.y+.47,hz)),(g*1.,.4,-.6))
# ------------------------------------------------------------------ shots
def s_peep(d):
    corr();key_(0,0,55);b=Basket();m=Boss(False);c=drape()
    def fr(t):
        u=out(rng(t,0,.35));b.at(0,0).lid(mix(15,30,u));inside(b,m,t,mix(-.80,EY,u),look=((-14 if t<.42 else 14),0));m.feel('look_l' if t<.42 else 'look_r');m.on(c,'Head',(0,.02,.075));q=ease(t/d);cam(mix((.34,-2.35,1.18),(.16,-1.95,1.12),q),(0,0,.93),34,shake=.01,t=t,f=4,focus=(0,-.35,1))
    return fr
def s_ban(d):
    sky('#dff2ff','#3f9fe6',.9);kib.FOG[0]=None;light('SUN',(-6,-9,9),(0,0,0),3.,'#fff3d6',angle=.06);plane(40,30,mat('#9aa3ab',.9,key='pav'),(0,0,0));br=mat(tex=tx('bricks'),rough=.9,uvscale=(3,2.2),key='brk')
    for q in(-1,1): plane(7,6.4,br,(q*5.0,3,3.2),(90,0,0))
    plane(3,3.0,br,(0,3,4.9),(90,0,0));gm=mat('#1c2430',.5,key='gate');[cyl(.035,3.3,gm,(x*.24,3,1.65),seg=10) for x in range(-6,7)];[box((3.0,.07,.08),gm,(0,3,z)) for z in(.35,1.7,3.05)];box((3.2,.2,.74),mat('#1d49b0',.6,key='sgn'),(0,2.85,3.75));words3d('STADIUM',.56,flat('#ffffff',1.),(0,2.72,3.75),depth=0)
    m=Boss();o=official(0);sg=under([cyl(.46,.05,flat('#e0202c',1.),(0,0,0),(90,0,0),seg=48),box((.62,.07,.16),flat('#ffffff',1.),(0,-.01,0))],0,(.0,.9,2.42))
    def fr(t):
        m.at(-.42,0,14).pose('idle_relaxed',t,look=(-8,-3));m.feel('sad' if t>.35 else 'oh');o.at(.62,.35,-28).pose('idle',t);k=ease(rng(t,.0,.22));o.reach('R',o.joint('RightHand').lerp(o.near('Spine01',(-.12,-.52,.12)),k),(-1,.2,-.6));badge(o);o.feel('angry');pop(sg,t,.05);q=ease(t/d);cam(mix((.3,-4.5,1.35),(.05,-3.9,1.45),q),(.03,0,1.62),29,shake=.012,t=t,f=6)
    return fr
def s_hid(d):
    corr();key_(0,0,55);b=Basket();m=Boss(False);c=drape()
    def fr(t):
        u=ease(rng(t,.42,.80));a=mix(100,0,ease(rng(t,.72,1.02)));b.at(0,0,0,.02*math.exp(-max(0,t-1.02)*12) if t>1.02 else 0).lid(max(0,a));inside(b,m,t,mix(-.28,-1.08,u),look=(20*math.sin(t*9)*(1-u),0),y=.0);m.on(c,'Head',(0,.02,.075));m.feel('look_l' if t<.2 else 'look_r' if t<.42 else 'worry');m.see(t<1.02);show(c,t<1.02);q=ease(t/d);cam(mix((.75,-3.3,1.65),(.55,-3.0,1.5),q),(0,0,1.0),29,shake=.01,t=t,f=5)
    return fr
def s_early(d):
    room();m=Boss();f=clock((.62,1.93,2.62),.36)
    def fr(t):
        x=mix(-1.25,.15,t/d);m.at(x,.2,58).pose('walk',t*.8,look=(-38,0),inplace=True);m.feel('look_l' if t<.7 else 'smug');f(8+.9*t);q=ease(t/d);cam(mix((-.5,-4.0,1.5),(.25,-3.7,1.6),q),mix((-.35,.5,1.62),(.18,.5,1.68),q),27,shake=.012,t=t,f=6,focus=(x,.2,1.5))
    return fr
def s_talk(d):
    room();m=Boss();A=[player(i,n) for i,n in((0,8),(1,11))]
    def fr(t):
        m.at(.05,.55,0).pose('talk',t+.4);m.reach('R',m.near('Spine01',(-.36,-.36,.20+.10*math.sin(t*8))),(-1,.1,-.7));m.feel(('shout','talk','talk2','shout')[int(t*8)%4])
        for i,p in enumerate(A): p.at((-.62,.66)[i],(-1.25,-1.1)[i],(160,200)[i],-.42).pose('idle',t+i,look=(0,8))
        q=ease(t/d);cam(mix((-.35,-4.5,1.85),(.2,-4.0,1.8),q),(0,.3,1.42),27,shake=.012,t=t,f=6,focus=(0,.5,1.5))
    return fr
def s_offs(d):
    corr(-9,13);A=[official(0),official(1)];key_(0,-1,60)
    def fr(t):
        for i,m in enumerate(A): m.at((-.42,.42)[i],2.6-1.55*t+.12*i,0).pose('walk',t*1.1+i*.12,inplace=True,look=((16,-16)[i]*math.sin(t*5),0));m.feel('angry');badge(m)
        q=t/d;cam(mix((.1,-2.4,.75),(-.05,-3.0,.9),q),(0,2.4-1.55*t,1.22),27,shake=.02,t=t,f=5,focus=(0,2.5-1.55*t,1.5))
    return fr
def s_hide(d):
    corr(-9,13);box((1.1,.5,2.95),mat('#f2ead8',.9,key='wu#f2ead8'),(-1.0,1.3,1.475));m=Boss();A=[official(0),official(1)];key_(-.4,0,65)
    def fr(t):
        m.at(-.62,.62,-6).pose('idle',t,look=((-22 if t<.75 else 10),0));m.feel('look_r' if t<.45 else 'worry' if t<.95 else 'shock')
        for s,g in(('L',1),('R',-1)): m.reach(s,m.near('Spine01',(g*.24,-.10,-.20)),(g*.4,.3,-1))
        for i,o in enumerate(A): o.at((.42,.98)[i],4.4-.55*t+i*.7,(28,-20)[i]).pose('walk',t*.8+i*.4,inplace=True,look=(26*math.sin(t*4+i*2),0));badge(o);o.feel('think')
        q=ease(t/d);cam(mix((.45,-3.2,1.5),(.2,-2.8,1.52),q),(-.12,.9,1.36),27,shake=.012,t=t,f=5,focus=(-.5,.6,1.5))
    return fr
def s_putin(d):
    room();b=Basket();m=Boss(False);k=kitman();c=drape()
    def fr(t):
        b.at(0,-.3).lid(262);u=ease(rng(t,.75,1.25));w=ease(rng(t,.0,.4));z=mix(-.22,EY-.10,u);inside(b,m,t,z,y=.0,look=(0,4));m.feel('oh' if t<.75 else 'angry' if t<1.4 else 'worry');show(c,t>.3);m.on(c,'Head',(0,.02,.075+.35*(1-ease(rng(t,.3,.55)))))
        k.at(.02,.80,0).pose('idle_relaxed',t,lean=mix(4,17,u),look=(0,-8))
        for s,g in(('L',1),('R',-1)): k.reach(s,k.joint(('Left' if s=='L' else 'Right')+'Hand').lerp(m.near('Head',(g*.13,.10,.30)),w),(g*1.,.2,.1))
        k.feel('worry' if t<.75 else 'shout');q=ease(t/d);cam(mix((.7,-4.1,1.75),(.35,-3.6,1.65),q),(0,-.1,1.30),28,shake=.012+.02*(u*(1-u)*4),t=t,f=5,focus=(0,-.2,1.3))
    return fr
def s_wheel(d):
    corr(-14,13);b=Basket();m=Boss(False);k=kitman();c=drape();l=key_(0,0,60)
    def fr(t):
        y=3.2-1.9*t;b.at(-.05,y,0,.008*abs(math.sin(t*19))).lid(29+1.5*math.sin(t*13));inside(b,m,t,EY-.02,look=(12*math.sin(t*4),0));m.feel('look_l' if t<.8 else 'look_r');m.on(c,'Head',(0,.02,.075));push(k,b,t*1.25);k.feel('smug' if t>.6 else 'happy');l.location=(-1.0,y-2.6,2.4);q=ease(t/d);cam(mix((1.0,y-3.6,1.75),(.6,y-3.4,1.65),q),(-.02,y+.35,1.10),26,shake=.02,t=t,f=5,focus=(0,y,1.1))
    return fr
def s_gap(d):
    corr(-14,13);b=Basket();m=Boss(False);c=drape();key_(0,0,65)
    def fr(t):
        br=math.sin(t*4.2);b.at(0,0).lid(30+1.5*br);inside(b,m,t,EY+.012*br,look=(0,0));m.feel('blink' if .55<t<.66 or 1.7<t<1.8 else 'look_l' if t<1.0 else 'look_r' if t<1.7 else 'happy');m.on(c,'Head',(0,.02,.075));q=ease(t/d);cam(mix((-.55,-2.0,1.06),(-.12,-1.55,1.06),q),(0,0,mix(.90,.95,q)),36,shake=.008,t=t,f=4,focus=(0,-.35,1))
    return fr
def trio(d,cut=False):
    corr(-14,13);b=Basket();m=Boss(False);k=kitman();c=drape();A=[official(0),official(1)];key_(0,0,70);return b,m,k,c,A
def s_stop(d):
    b,m,k,c,A=trio(d)
    def fr(t):
        s=out(rng(t,0,.6));y=mix(1.0,.1,s);b.at(0,y).lid(29);inside(b,m,t,EY,look=(0,0));m.feel('look_l' if t<.6 else 'shock');m.on(c,'Head',(0,.02,.075));push(k,b,.3+s*.5,lean=7,clip='walk' if t<.6 else 'idle_relaxed');k.feel('happy' if t<.5 else 'shock')
        for i,o in enumerate(A): o.at((-.72,.74)[i],(-1.15,-1.0)[i],(166,196)[i]).pose('idle',t+i);badge(o)
        r=ease(rng(t,.2,.5));A[1].reach('L',A[1].joint('LeftHand').lerp(Vector((.30,-.62,1.42)),r),(.6,-.2,-1));q=ease(t/d);cam(mix((.1,-4.2,1.95),(.0,-3.8,1.88),q),(0,.2,1.22),26,shake=.012,t=t,f=6,focus=(0,.3,1.3))
    return fr
def s_ask(d):
    corr(-14,13);A=[official(0),official(1)];key_(0,0,70)
    def fr(t):
        for i,o in enumerate(A): o.at((-.38,.40)[i],(.0,.15)[i],(8,-8)[i]).pose('idle_relaxed',t+i,look=(0,(-12 if t>.35 else 0)));badge(o);o.feel(('think','angry')[i])
        A[0].reach('L',A[0].near('Spine01',(.06,-.60,-.04)),(1,.2,-.6));A[1].reach('L',A[1].near('Spine01',(.10,-.22,-.02)),(1,.2,-.8));A[1].reach('R',A[1].near('Spine01',(-.10,-.22,-.06)),(-1,.2,-.8));q=ease(t/d);cam(mix((.1,-3.1,1.15),(0,-2.7,1.22),q),(0,0,1.40),28,shake=.012,t=t,f=5)
    return fr
def s_panic(d):
    b,m,k,c,A=trio(d);[o.at(9,20,0) for o in A];Q=Tears(k,3)
    def fr(t):
        for o in A: o.at(0,-7,0).pose('idle',0);badge(o)
        b.at(0,0).lid(29);inside(b,m,t,EY);m.feel('shock' if t<.7 else 'worry');m.on(c,'Head',(0,.02,.075));push(k,b,t,lean=14,clip='idle_relaxed');k.pose('idle_relaxed',t,lean=6,look=(9*math.sin(t*22),-4 if t<.55 else 14))
        for s,g in(('L',1),('R',-1)): k.reach(s,k.near('Head',(g*.19,.0,.20)),(g*1.,-.1,-.2))
        k.feel('shock' if t<.6 else 'oh');Q.at(t);q=ease(t/d);cam(mix((.35,-3.1,1.75),(.12,-2.75,1.7),q),(0,.35,1.30),28,shake=.02,t=t*2,f=6,focus=(0,.5,1.4))
    return fr
def s_shut(d,hit=.34):
    b,m,k,c,A=trio(d)
    def fr(t):
        a=mix(29,0,rng(t,.18,hit)**2);w=t-hit;j=.02*math.exp(-w*9)*abs(math.sin(w*40)) if w>0 else 0;b.at(0,0,0,j).lid(a);inside(b,m,t,mix(EY,-1.1,rng(t,.12,hit)));m.feel('shock');m.see(t<hit);m.on(c,'Head',(0,.02,.075));show(c,t<hit)
        for o in A: o.at(0,-9,0).pose('idle',0);badge(o)
        k.at(0,.88,0).pose('idle_relaxed',t,lean=mix(4,26,ease(rng(t,.05,hit))),look=(0,-22 if t>hit+.2 else 0));z=H+.10+.62*(1-rng(t,.12,hit)**1.5)
        for s,g in(('L',1),('R',-1)): k.reach(s,Vector((g*.27,.16,z)),(g*1.,.3,.2))
        k.feel('shout' if t<hit+.12 else 'grin');q=ease(t/d);cam(mix((.5,-3.2,1.5),(.25,-2.8,1.42),q),(0,.25,1.14),28,shake=.012+(.05*math.exp(-w*7) if w>0 else 0),t=t*2,f=6,focus=(0,.4,1.2))
    return fr
def s_shake(d):
    corr(-14,13);b=Basket();key_(0,0,65);A=[official(0),official(1)];k=kitman()
    def fr(t):
        s=abs(math.sin(t*5))**.5;b.at(.025*math.sin(t*41)*s,.015*math.sin(t*33),2.5*math.sin(t*29)*s,.02*abs(math.sin(t*23))*s,2.2*math.sin(t*37)*s).lid(max(0,5*math.sin(t*31)*s))
        for i,o in enumerate(A): o.at((-.95,-.38)[i],(1.9,2.3)[i],(-40,20)[i]).pose(('idle_talk','talk')[i],t+i);badge(o);o.feel(('talk','think')[i])
        k.at(.62,1.55,-8).pose('idle_relaxed',t,look=(14,-14));k.feel('worry' if t<.7 else 'grin');q=ease(t/d);cam(mix((-.7,-3.3,1.45),(-.3,-2.9,1.35),q),(0,.4,1.08),27,shake=.012,t=t,f=7,focus=(0,.5,1.))
    return fr
def s_out(d):
    corr(-14,13);b=Basket();m=Boss(False);k=kitman();c=drape();key_(0,0,75);g=random.Random(3);F=[(towel(20+i,stripe=('#1d49b0','#d8232f')[i%2]),g.uniform(-1.,1.),g.uniform(-1.2,.3),g.uniform(2.4,3.6)) for i in range(4)]
    def fr(t):
        u=out(rng(t,.08,.34));br=max(0,math.sin(t*9));b.at(0,0).lid(mix(0,112,out(rng(t,0,.25))));z=mix(-1.05,-.36,u);inside(b,m,t,z+.02*br,look=(6*math.sin(t*3),mix(18,2,rng(t,.3,.8))),y=.0);m.on(c,'Head',(.01,.03,.08))
        for s,q in(('L',1),('R',-1)): m.reach(s,m.near('Spine01',(q*.1,-.2,0)).lerp(Vector((q*.36,-.42,H+.06)),u),(q*1.,.2,.3))
        m.feel(('shock' if t<.45 else 'oh' if br>.35 else 'worry'));k.at(.78,.95,-22).pose('idle_relaxed',t,look=(8,-6));k.feel('worry')
        for o,x,y,v in F: w=max(0,t-.1);o.location=(x*.35+x*w*1.1,-.1+y*w*.7,max(.03,.9+v*w-4.9*w*w));o.rotation_euler=((w*5,w*4,x) if o.location.z>.031 else (0,0,x));show(o,t>.1)
        q=ease(t/d);cam(mix((-.35,-3.3,1.45),(-.1,-2.5,1.5),q),(.08,0,mix(1.22,1.32,q)),29,shake=.012+.03*math.exp(-t*5),t=t,f=5,focus=(0,-.1,1.4))
    return fr
def s_win(d):
    sky('#cfeaff','#2a86dc',.95);light('SUN',(-9,-12,16),(0,0,0),3.2,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');R=stand('N',rows=8,crowd=('crowd_blue_0','crowd_blue_1','crowd_mixed_0'),roof=False);B=scoreboard((0,45.4,4.15),'#1d49b0','#d0202c',((0,0,'KICK OFF'),(4,2,'FULL TIME')),.66);b=Basket();m=Boss(False);k=kitman();a=player(0,8);c=drape();g=random.Random(2);CF=[(box((.07,.01,.05),flat(g.choice(['#ffffff','#1d49b0','#ffd21c']),1.),(0,0,0)),g.uniform(-2,2),g.uniform(-1.4,1.5),g.uniform(0,5),g.uniform(.6,1.2)) for _ in range(60)]
    def fr(t):
        bounce(R,t,.16,2.2);B(1);b.at(0,41.2).lid(112);u=out(rng(t,.0,.3));inside(b,m,t,mix(-.6,-.08,u)+.04*abs(math.sin(t*6)),y=.0);m.on(c,'Head',(.01,.03,.08));m.feel('grin' if t<1.4 else 'laugh')
        for s,q in(('L',1),('R',-1)): m.reach(s,m.near('Spine01',(q*.42,-.12,.50+.05*math.sin(t*12+q))),(q*1.,.1,-.3))
        k.at(-.95,41.9,16,.06*abs(math.sin(t*6))).pose('applause',t);k.feel('laugh');a.at(.98,42.0,-16,.08*abs(math.sin(t*6+1))).pose('celebrate_fist',(t*.8)%1.5,loop=False,inplace=True);a.feel('grin')
        for o,x,y,z,v in CF: o.location=(x+.2*math.sin(t*2+z),41.4+y,(z-t*v)%5);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam(mix((.4,36.0,1.35),(.1,36.6,1.45),q),mix((0,41.6,1.38),(0,41.6,1.33),q),25,shake=.012,t=t,f=9,focus=(0,41.3,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#fff6ea',strength=.6);cyc('#2f86e6');light('AREA',(-2.6,-3.4,3.4),(0,0,1.),170,'#fff4e2',2.);light('AREA',(2.8,.8,2.6),(0,0,1.),70,'#d8ecff',1.4,shadow=False);b=Basket();m=Boss(False);c=drape();b.at(0,0,-8).lid(33);inside(b,m,.3,EY+.045,look=(4,0));m.feel('look_l');m.on(c,'Head',(0,.02,.075));cam((.10,-2.75,1.20),(.0,0,.99),35,f=6,focus=(0,-.3,1))
def shots(T,word):
    w=word;end=T['l8']['e']+1.35
    C=[('peep',s_peep,0),('ban',s_ban,w('l1','banned')-.06),('hid',s_hid,w('l1','So')-.06),('early',s_early,T['l2']['s']-.08),('talk',s_talk,w('l2','and')-.06),('offs',s_offs,T['l3']['s']-.08),('hide',s_hide,w('l3','looking')-.08),('putin',s_putin,T['l4']['s']-.12),('wheel',s_wheel,w('l4','and')-.08),('gap',s_gap,T['l5']['s']-.1),('stop',s_stop,T['l6']['s']-.1),('ask',s_ask,w('l6','them')+.05),('panic',s_panic,w('l6','And')-.06),('shut',s_shut,w('l6','and',1)-.02),('shake',s_shake,T['l7']['s']-.12),('out',s_out,w('l7','out')-.12),('win',s_win,T['l8']['s']-.12)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
