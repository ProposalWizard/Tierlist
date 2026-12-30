# 011 · The last thing he ever did (the World Cup final, 9 July 2006). Script in e011_headbutt.json. v2 (Harry, 26 Dec 2026): the head lands, twice: fast in the hook, then slow motion in the story. Cartoon only.
from sets import *
ZK=dict(skin='#dca27c',hair='#3b2d25',bald='clean',shirt='#f6f6f4',trim='#f6f6f4',shorts='#f6f6f4',socks='#f6f6f4',boots='#c9982f',chest=None,ink='#24439f',real='fra06z')
DK=dict(skin='#dca983',hair='#1a1310',shirt='#1b4fb8',trim='#1b4fb8',shorts='#1b4fb8',socks='#1b4fb8',boots='#e9e9ea',number=23,ink='#e2b84a',chest=None)
RK=dict(skin='#c98e62',hair='#17110f',shirt='#1b1c21',trim='#ffd21c',shorts='#1b1c21',socks='#1b1c21',boots='#17181b',chest=None)
OK_=dict(skin='#e8bb94',hair='#4a3323',shirt='#1b1c21',trim='#2f3342',shorts='#1b1c21',legs='#1b1c21',socks='#1b1c21',boots='#17181b',long=True,chest=None)
def bald(): import realkit;return realkit.head(Man('toon-p3',**ZK))
def tall(): return Man('toon-p2',scale=1.05,**DK)
def ref(): return Man('toon-p5',**RK)
def eve(st='N',fill=1.0,**k):
    sky('#ffcba0','#3a62c4',.95);R=[]
    for s in st: R+=stand(s,crowd=('crowd_blue_0','crowd_mixed_0','crowd_blue_1','crowd_mixed_1'),**k)
    light('SUN',(-10,-9,13),(0,0,0),3.0,'#fff0dc',angle=.06);light('SUN',(9,12,8),(0,0,0),fill,'#ffd0b0',shadow=False);light('SUN',(6,-12,6),(0,0,0),.7,'#bcd0ff',shadow=False);pitch('pitch');return R
def sat(m,x,y,face,t,rec=42,hip=.13,clip='seated_idle',**k):
    """knocked onto the grass: a sitting man tipped back, hips and heels on the floor"""
    m.root.location=(x,y,0);m.root.rotation_euler=(math.radians(-rec),0,math.radians(face));m.pose(clip,t,inplace=True,**k);p=m.joint('Hips');m.root.location=(2*x-p.x,2*y-p.y,hip-p.z);return m
def props(m,x=.42,y=.30):
    """both hands on the grass behind him"""
    for sd,g in (('L',1),('R',-1)):
        a=m.root.rotation_euler.z;s=m.joint('Spine02');q=Vector((g*x,y));w=Vector((s.x+q.x*math.cos(a)-q.y*math.sin(a),s.y+q.x*math.sin(a)+q.y*math.cos(a),.07));m.reach(sd,w,(g*math.cos(a),g*math.sin(a),.2))
def cup(loc=(0,0,0),s=1.,stand_=1.05):
    """a gold cup of our own on a round stand; loc is on the floor"""
    r=D.objects.new('cup',None);kib.S.collection.objects.link(r);r.location=loc;au=mat('#f2b52a',.24,.55,glow=.30,spec=.9,rim=(.8,'#fff2b0'),key='gold');gr=mat('#1d8a4c',.4,glow=.1,key='mal')
    cyl(.27,stand_,mat('#f4f5f8',.5,key='pl'),(0,0,stand_/2),parent=r,r2=.24);cyl(.30,.05,mat('#24418f',.5,key='pl2'),(0,0,stand_-.02),parent=r);g=D.objects.new('g',None);kib.S.collection.objects.link(g);g.parent=r;g.location=(0,0,stand_);g.scale=(s,)*3
    P=[(0,.105),(.03,.108),(.05,.10),(.09,.092),(.13,.075),(.19,.058),(.26,.062),(.32,.085),(.37,.11)];n=30;v=[];f=[]
    for i,(z,q) in enumerate(P):
        for k in range(n): a=k/n*6.2832;w=q*(1+.10*math.sin(3*a+z*17)*(z>.08));v.append((math.cos(a)*w,math.sin(a)*w,z))
    for i in range(len(P)-1):
        for k in range(n): f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    obj(mesh(v,f),au,parent=g,smooth=True);sph(.125,au,(0,0,.45),seg=24,parent=g)
    for z in (.035,.075): cyl(.111-.12*(z-.03),.016,gr,(0,0,z),parent=g)
    for a in (0,60,120): c=tube([(.128*math.cos(b/28*6.2832),.128*math.sin(b/28*6.2832),0) for b in range(28)],.007,au,True);c.parent=g;c.location=(0,0,.45);c.rotation_euler=(math.radians(90 if a else 0),0,math.radians(a))
    return r
def butt(m,k,t,x,y,face,clip='walk'):
    """he goes in head first: k 0 upright .. 1 bent forward, arms back"""
    m.at(x,y,face).pose(clip,t,lean=mix(2,40,k),look=(0,mix(0,26,k)),inplace=True,plant=True,curl=.8);a=math.radians(face)
    for sd,g in (('L',1),('R',-1)):
        j=m.joint(('Left' if sd=='L' else 'Right')+'Hand');w=m.near('Spine02',(g*.36,.26,.02));m.reach(sd,j.lerp(w,k),(g*math.cos(a)-math.sin(a)*-.6,g*math.sin(a)+math.cos(a)*.6,.2))
    return m
AX=.50   # where the defender stands
def ram(z,a,t,k,x=None,clip='walk',push=0.):
    """he goes in head first; without x he stands exactly where his forehead meets the chest"""
    butt(z,k,t,0,0,90,clip)
    if x is None: x=(a.joint('Spine02').x-.13)-(z.joint('Head').x+.13)+push
    butt(z,k,t,x,0,90,clip);return x
def fly(a,t,x=AX,y=0.,T=.62,far=.95):
    """knocked off his feet: t seconds after the hit. Hips go back and down, chest folds, legs come up, then he lands and rocks once"""
    p=rng(t,0,T);w=t-T;h=mix(.98,.15,p**2.1)+.16*math.sin(3.1416*min(1,p*1.15))*(1-p*.5);rec=mix(-6,66,ease(min(1,p*1.05)))
    if w>0: h=.15+.10*abs(math.sin(9*w))*math.exp(-6*w);rec=66-16*ease(rng(w,.15,.7))
    a.root.location=(x,y,0);a.root.rotation_euler=(math.radians(-rec),0,math.radians(-90));a.pose('idle',.4,inplace=True,mixin=[('seated_idle',.2,.92*ease(rng(p,.05,.75)))],look=(0,mix(-4,30,out(p*3)) if w<0 else mix(30,16,rng(w,0,.6))),curl=.1);c=a.joint('Hips');a.root.location=(2*0+x+far*out(p*.9)/out(.9)-(c.x-x),y-(c.y-y),h-c.z)
    k=out(p*4)*(1-ease(rng(w,-.12,.05)))
    for sd,g in (('L',1),('R',-1)): a.reach(sd,a.joint(('Left' if sd=='L' else 'Right')+'Hand').lerp(a.near('Spine02',(g*.40,-.46,.22+.05*math.sin(t*14+g))),k),(0,g*.6,-.4))
    if w>-.05: prop2(a,ease(rng(w,-.05,.10)))
    a.feel('shock' if w<.75 else 'oh');return p
def prop2(m,k):
    for sd,g in (('L',1),('R',-1)):
        q=m.joint('Spine02');h=m.joint(('Left' if sd=='L' else 'Right')+'Hand');m.reach(sd,h.lerp(Vector((q.x+.26,q.y-g*.46,.06)),k),(.4,-g*.8,.3))
class Bits:
    """sweat and grass thrown up where it hits; real falling arcs"""
    def __init__(s,n=26,seed=4,c='#eef4ff',r=.009,up=1.6,g=9.8): q=random.Random(seed);s.g=g;s.o=[(sph(r*q.uniform(.4,1.3),mat(c,.3,glow=.25,spec=.6,key='bit'+c),(0,0,-9),seg=6),q.uniform(-.6,1.9),q.uniform(-1.5,1.5),q.uniform(-.4,1.)*up) for _ in range(n)]
    def at(s,p,t):
        for o,x,y,z in s.o: q=p[2]+z*t-.5*s.g*t*t;o.location=(p[0]+x*(t+.03),p[1]+y*(t+.03)-.03,q if t>0 and q>0 else -9)
def hook0(z,a,t):
    """the first picture of the whole video; the last shot walks straight into it (the loop)"""
    z.at(-1.22+.72*t,0,90).pose('walk',t%1.0333,inplace=True,look=(0,6));z.feel('angry');a.at(AX,0,-90).pose('idle',max(0,t+4)*.4,look=(0,5),inplace=True);a.feel('talk' if int((t+4)*8)%2 else 'smug')
HC=((-.50,-4.95,1.12),(-.33,0,1.14))
def s_hook(d):
    R=eve('N');z=bald();a=tall()
    def fr(t):
        bounce(R,t,.03);q=t/d;k=ease(rng(t,d*.50,d-.02))
        if k<=0: hook0(z,a,t)
        else:
            a.at(AX,0,-90).pose('idle',(t+4)*.4,lean=-4*k,look=(0,mix(5,16,k)),inplace=True);a.feel('smug' if k<.35 else 'shock');x1=ram(z,a,t%1.0333,1.);u=(t-d*.5)/(d*.5);x=mix(-1.22+.72*d*.5,x1,u**1.35);ram(z,a,t%1.0333,k,x);z.feel('angry')
        p=ease(rng(q,0,.55));g=rng(q,.5,1)**2;c=mix(HC[0],(-.35,-3.3,1.0),p);c=mix(c,(.16,-2.7,1.10),g);cam(c,mix(HC[1],(.27,0,1.30),max(p*.6,g)),29,roll=-5*g,shake=.012+.02*g,t=t,f=4.5,focus=(mix(-.8,.2,p),-.1,1.4))
    return fr
def s_hit(d):
    R=eve('N');z=bald();a=tall();S=Bits()
    def fr(t):
        F=3/24;w=max(0,t-F);bounce(R,t,.05)   # three still pictures on the hit
        if w<=0: a.at(AX,0,-90).pose('idle',.4,lean=-8,look=(0,24),inplace=True);a.feel('shock');x=ram(z,a,.1,1.,push=.05);fr.x=x;fr.p=z.joint('Head')
        else: fly(a,w);ram(z,a,.1,1-.75*ease(rng(w,.22,.7)),fr.x+.10*out(w/.2))
        z.feel('angry');S.at((AX-.13,-.1,1.36),w);j=math.exp(-w*7);q=out(w/.6);v=ease(w/.62);cam((mix(.20,.95,v),mix(-2.7,-4.5,v),mix(1.0,.55,v)),(mix(.33,.98,v),0,mix(1.30,.78,v)),28,roll=mix(-5,3,q)+5*j*math.sin(t*60),shake=.02+.13*j,t=t*7,f=5,focus=(.4,0,1.2))
    fr.x=0;fr.p=None;a.at(AX,0,-90).pose('idle',.4,lean=-8,look=(0,24),inplace=True);fr.x=ram(z,a,.1,1.,push=.05);return fr
def s_charge(d):
    """from behind the defender: he comes at us and the head goes down"""
    R=eve('N');z=bald();a=tall()
    def fr(t):
        bounce(R,t,.02);q=t/d;k=ease(rng(q,.45,1));y=mix(3.6,.82,q**1.45);a.at(.34,-.25,172).pose('idle_talk',t,look=(4,0));a.feel('smug');butt(z,k,t*1.45,-.12,y,0,'walk');z.feel('stare' if q<.2 else 'angry');e=ease(q);cam((mix(.02,-.18,e),mix(-1.55,-1.05,e),mix(1.62,1.30,e)),(-.08,2.,mix(1.42,1.22,e)),mix(34,29,e),roll=4*q*q,shake=.012+.03*q*q,t=t*1.6,f=3.2,focus=(-.12,y,1.4))
    return fr
SLOW=(.30,.75,.13)   # full speed until the hit, how long the slow motion lasts, how slow
def s_slam(d):
    R=eve('N');z=bald();a=tall();S=Bits(60,9);G=Bits(20,12,'#ffd9a0',.010);H,L,V=SLOW
    a.at(AX,0,-90).pose('idle',.4,lean=-3,look=(0,10),inplace=True);x1=ram(z,a,.1,1.,push=.04)
    def fr(t):
        w=0 if t<H else (t-H)*V if t<H+L else L*V+(t-H-L)*mix(V,1.15,rng(t,H+L,H+L+.10));bounce(R,w if t>H else t,.03)
        if t<H: u=t/H;a.at(AX,0,-90).pose('idle',.4,lean=mix(0,-3,u),look=(0,mix(5,10,u)),inplace=True);a.feel('oh');ram(z,a,.1,mix(.72,1,u),mix(x1-.62,x1,u))
        else: fly(a,w);ram(z,a,.1,1-.8*ease(rng(w,.25,.8)),x1+.10*out(w/.2))
        z.feel('angry');S.at((AX-.13,-.12,1.36),w);G.at((AX-.1,-.05,1.30),w*1.3);o=ease(rng(t,0,H+L+.15));A=math.radians(mix(-128,-58,o));r=mix(3.1,2.55,ease(rng(t,0,H)))+1.65*ease(rng(t,H+L-.05,d-.1));cx=AX-.10+.12*ease(rng(t,H,H+L))+.42*ease(rng(t,H+L-.1,d));cz=mix(1.36,.86,ease(rng(t,H+L,d)));j=math.exp(-max(0,t-H)*9)*(t>=H);cam((cx+r*math.cos(A),r*math.sin(A),mix(1.0,1.18,o)-.35*ease(rng(t,H+L,d))),(cx,0,cz),29,roll=mix(-6,4,o)+3*j*math.sin(t*55),shake=.012+.09*j,t=t*(6 if j>.05 else 1),f=4,focus=(AX-.15,-.1,1.35))
    return fr
def s_land(d):
    """grass level: he lands right in front of us, the other one still standing behind"""
    R=eve('N');z=bald();a=tall();blades(1.0,-1.6,1.9,20000);S=Bits(30,6,'#5fae48',.012,2.2)
    def fr(t):
        T0=.42;w=t+T0;bounce(R,t,.02);fly(a,w,x=-.10,y=-.15,far=1.0);z.at(-.12,1.15,40).pose('idle',t*.5,lean=mix(16,2,ease(rng(t,0,.6))),look=(0,14));z.feel('angry');h=t-(.62-T0);S.at((.85,-.3,.05),h);j=math.exp(-max(0,h)*8)*(h>=0);q=ease(t/d);cam((mix(1.25,1.0,q),mix(-3.7,-3.25,q),.16+.12*q),(mix(.80,.74,q),0,mix(.80,.74,q)),28,roll=-3+4*j*math.sin(t*50),shake=.01+.10*j,t=t*(6 if j>.05 else 1),f=4.5,focus=(.6,-.2,.5))
    return fr
def s_ask(d):
    """the question, over the defender's shoulder, then the camera swings round into the very first picture"""
    R=eve('NW');z=bald();a=tall()
    def fr(t):
        bounce(R,t-d,.03);hook0(z,a,t-d);q=ease(rng(t,d*.30,d));z.pose('walk',(t-d)%1.0333,inplace=True,look=(0,6));cam(mix((1.02,-.80,1.74),HC[0],q),mix((-1.22+.72*(t-d),-.02,1.36),HC[1],ease(rng(t,d*.55,d))),mix(32,29,q),shake=.012,t=t-d,f=4.5,focus=mix((-1.9,0,1.5),(-.8,-.1,1.4),q))
    return fr
def s_final(d):
    R=eve('N');lamps(((-24,74),(24,74)),20);C=cup((0,0,0),1.35);A=[(bald(),-2.0,9.5,0),(tall(),1.7,10.5,0),(ref(),-.2,13,0)]
    def fr(t):
        bounce(R,t,.09,2.);[m.at(x,y-t*.5,f).pose('jog',t+i*.4) for i,(m,x,y,f) in enumerate(A)];q=ease(t/d);cam(mix((-.75,-3.1,1.05),(.55,-2.6,1.2),q),mix((0,0,1.55),(0,0,1.50),q),27,shake=.01,t=t,f=4,focus=(0,0,1.5))
    return fr
def s_ten(d):
    R=eve('N',roof=False);z=bald();dk=mat('#0d1424',.6,key='bdk');box((15,.6,7.6),mat('#2b3547',.7,key='bfr'),(0,69.4,13.6),bev=.1);box((14.2,.2,6.8),dk,(0,69.1,13.6));[box((.7,.7,14),mat('#2b3547',.7,key='bfr'),(s*5,69.9,6)) for s in(-1,1)]
    y_=68.9;[box((1.5,.1,1.7),flat(c,1.),(q*4.6,y_,11.7)) for q,c in((-1,'#ffffff'),(1,'#2f6df0'))];words3d('1 - 1',2.6,flat('#ffffff',1.1),(0,y_,11.7),depth=0);K=[words3d(s,4.4,flat('#ffd21c',1.15),(0,y_,14.9),depth=0) for s in('109:59','110:00')]
    def fr(t):
        bounce(R,t,.05);[show(o,i==(t>.75)) for i,o in enumerate(K)];z.at(0,40,mix(-4,6,t/d)).pose('idle',t*.4,look=(mix(-26,-16,ease(t/d)),mix(8,-2,ease(t/d))));z.feel('blink' if .5<t<.6 else 'think');q=ease(t/d);cam(mix((-.35,36.7,1.3),(.18,37.0,1.35),q),mix((0,71,6.9),(0,71,6.1),q),27,shake=.012,t=t,f=8,focus=(0,40,1.6))
    return fr
def s_scored(d):
    R=eve('S');goal(52.5,1,back=False);n=SoftNet();z=bald();g=Man('toon-p6',skin='#e6b48c',hair='#1d1512',shirt='#e8b93a',trim='#17181b',shorts='#e8b93a',socks='#e8b93a',boots='#17181b',long=True,number=1,ink='#17181b');b=Ball('ball_classic');h=Vector((.5,54.2,1.55))
    def fr(t):
        bounce(R,t,.05 if t<.75 else .16,2.);c=.22;hit=.80;z.at(.3,46.4-2.3+.1,180).pose('mocap_kick_l',1.40+(t-c),loop=False);z.feel('happy');X=Vector((.33,46.45,.11));g.at(mix(-.2,-.62,rng(t,c,.8)),51.4,0).pose('mocap_dive_right',.25+max(0,t-c)*1.,loop=False,inplace=True);g.feel('shock');w=t-hit
        if t<c: p=X
        elif w<0: p=arc(X,h,.75,rng(t,c,hit))
        else: p=Vector((h.x,h.y,max(.11,h.z-1.9*max(0,w-.1)**2)))
        k=0 if w<0 else .5*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.6);n.at(h.x,p.z if w>0 else 1.4,k);p.y+=max(0,k*.9-.05);b.at(p,(1,.1,0,min(t,hit)*13));cam(mix((1.5,58.4,1.5),(1.0,57.8,1.6),ease(t/d)),(.15,50,1.2),27,shake=.012+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=7,focus=(.2,50,1.2))
    return fr
def s_pull(d):
    R=eve('N');z=bald();a=tall();cl=cyl(.085,1.,mat('#f0f0ee',.8,key='clo'),r2=.03,seg=14);cl.rotation_mode='QUATERNION'
    def fr(t):
        bounce(R,t,.03);tug=ease(rng(t,.35,.6))*(1+.25*math.sin(t*15));x=-.36-.06*t+.05*tug;z.at(x,-.05,-62).pose('walk',t*.75,lean=mix(0,-7,tug),look=(mix(0,34,tug),0),inplace=True);z.feel('oh' if t<.9 else 'worry');a.at(x+.74,.16,-72).pose('walk',t*.75+.5,look=(0,4),inplace=True);a.feel('smug')
        k=ease(rng(t,.08,.36));B=z.near('Spine01',(.10,.08,.0));H=B+Vector((.20+.05*tug,-.05,.03));a.reach('R',a.joint('RightHand').lerp(H+Vector((.085,0,.02)),k),(.2,-.5,-.9));a.reach('L',a.joint('LeftHand').lerp(z.near('Spine01',(.20,.24,.02)),k),(.3,.6,-.7));v=H-B;show(cl,k>.9);cl.location=(B+H)/2;cl.scale=(1,.55,v.length);cl.rotation_quaternion=v.to_track_quat('Z','Y');q=ease(t/d);cam(mix((-.35,-3.9,1.35),(-.3,-3.3,1.45),q),mix((-.05,0,1.25),(-.1,0,1.36),q),29,shake=.014,t=t,f=5,focus=(-.3,-.1,1.4))
    return fr
def s_said(d):
    R=eve('N');z=bald();a=tall()
    def fr(t):
        bounce(R,t,.03);z.at(-.30,-.12,-14).pose('idle',t,look=(-6,4));z.feel('flat' if t<.7 else 'angry');a.at(.32,.22,-34).pose('idle_talk',t,look=(-10,4));a.feel('talk' if int(t*8)%2 else 'talk2');q=ease(t/d);cam(mix((.25,-2.55,1.62),(.08,-2.1,1.66),q),(.0,0,1.55),31,shake=.01,t=t,f=5,focus=(-.1,-.1,1.6))
    return fr
def s_away(d):
    R=eve('N');z=bald();a=tall()
    def fr(t):
        bounce(R,t,.03);y=-.2-t*1.15;z.at(-.28,y,0).pose('walk',t,inplace=True);z.feel('flat');a.at(.62,2.3,-14).pose('talk',t);a.feel('talk' if int(t*8)%2 else 'laugh');cam((mix(.25,.1,t/d),y-3.1,1.5),(.02,y,1.38),29,shake=.014,t=t,f=6,focus=(-.2,y,1.5))
    return fr
def s_stop(d):
    R=eve('N');z=bald();a=tall();blades(0,.8,1.6,8000)
    def fr(t):
        s=.62;bounce(R,t,.03);y=1.0+1.15*min(t,s);w=ease(rng(t,s-.1,s+.12));z.at(-.27,y,180).pose('walk',min(t,s),inplace=True,mixin=[('mocap_idle',0,w)]);a.at(.27,.70,176).pose('idle_talk',t,look=(8,0));q=ease(t/d);cam(mix((-.35,-2.7,1.35),(-.22,-1.75,1.40),q),mix((.0,2,1.25),(-.1,2,1.30),q),29,shake=.012,t=t,f=4,focus=(-.1,1.6,1.4))
    return fr
def s_turn(d):
    R=eve('N');z=bald()
    def fr(t):
        bounce(R,t,.03);q=ease(rng(t,.12,.75));z.at(0,0,mix(180,4,q)).pose('idle',t*.35,look=(-34*q-8*math.sin(3.14*q),mix(0,11,q)),plant=True);z.feel('angry' if t<1.3 else 'stare');u=ease(t/d);cam(mix((.12,-2.5,1.52),(.0,-1.55,1.60),u),mix((0,0,1.45),(0,0,1.60),u),32,shake=.012,t=t,f=4,focus=(0,-.12,1.62))
    return fr
def s_ref(d):
    R=eve('N');r=ref();a=tall();z=bald()
    def fr(t):
        bounce(R,t,.04);r.at(-.30,-.3,-28).pose('jog',t*.8,look=(-24,0),inplace=True);r.feel('happy' if t<.8 else 'think');sat(a,.72,3.1,-40,t);props(a);a.feel('shout');z.at(-.05,5.0,40).pose('idle',t);z.feel('angry');q=ease(t/d);cam(mix((.35,-3.6,1.55),(.55,-3.2,1.65),q),mix((.0,1,1.12),(.05,1,1.18),q),27,shake=.014,t=t,f=9,focus=(0,.8,1.2))
    return fr
def headset(m):
    r=D.objects.new('hs',None);kib.S.collection.objects.link(r);k=mat('#15161a',.4,key='hsk');y=mat('#ffd21c',.5,key='hsy');t=tube([(math.cos(a/16*3.1416)*.156,0,math.sin(a/16*3.1416)*.150) for a in range(17)],.013,k);t.parent=r;[cyl(.05,.045,k,(s*.150,0,-.01),(0,90,0),parent=r) for s in(-1,1)];[cyl(.03,.05,y,(s*.153,0,-.01),(0,90,0),parent=r) for s in(-1,1)];w=tube([(.150,-.03,-.03),(.15,-.12,-.075),(.075,-.195,-.095)],.007,k);w.parent=r;sph(.018,k,(.07,-.197,-.095),seg=8,parent=r);return r
def s_official(d):
    R=eve('N');o=Man('toon-p6',**OK_);H=headset(o)
    def fr(t):
        bounce(R,t,.04);k=ease(rng(t,.35,.6));o.at(0,40,mix(-24,2,ease(rng(t,.05,.35)))).pose('idle',t*.35,look=(mix(-32,-24,k),0));o.reach('L',o.joint('LeftHand').lerp(o.near('Head',(.205,-.06,-.10)),k),(1,-.2,-.9));o.feel('shock' if t<.95 else 'talk' if int(t*8)%2 else 'talk2');o.on(H,'Head',(0,-.01,.09));q=ease(t/d);cam(mix((-.45,37.4,1.55),(-.1,38.0,1.62),q),(.02,40,1.52),32,shake=.012,t=t,f=4,focus=(0,39.9,1.6))
    return fr
def redcard(): return box((.10,.145,.006),flat('#f0142a',1.1),bev=.004)
def s_red(d):
    R=eve('N');r=ref();z=bald();c=redcard()
    def fr(t):
        bounce(R,t,.09,2.);r.at(.22,.75,-14).pose('idle',t*.35,look=(-8,0));k=out(rng(t,.05,.3));h=r.joint('RightHand').lerp(r.near('Spine01',(-.24,-.22,.72)),k);r.reach('R',h,(-1,-.1,-.3));r.feel('shout');p=r.joint('RightHand');c.location=p+Vector((0,-.03,.135));c.rotation_euler=(math.radians(82),0,math.radians(-8));c.scale=(1.5,)*3
        z.at(-.44,-.75,168).pose('idle',t,look=(0,mix(0,10,rng(t,.3,.9))));cam(mix((.1,-3.6,1.42),(.12,-3.1,1.5),ease(t/d)),(.0,.7,1.55),29,shake=.014,t=t,f=6,focus=(.1,.6,1.6))
    return fr
def s_past(d):
    R=eve('N');z=bald();C=cup((.42,-1.15,0),1.25)
    def fr(t):
        bounce(R,t,.03);q=t/d;x=mix(1.05,-.55,q);z.at(x,.25,-62).pose('slump_walk',t,inplace=True,look=(0,6));z.feel('sad');u=ease(q);cam(mix((.42,-4.15,1.35),(.18,-3.9,1.42),u),mix((.32,0,1.33),(.02,0,1.36),u),28,shake=.01,t=t,f=5,focus=(.3,-.4,1.4))
    return fr
def s_gone(d):
    sky('#ffb08a','#4a62b8',.9);w=mat('#39445c',.9,key='tw');box((.4,16,4),w,(-1.9,6,2));box((.4,16,4),w,(1.9,6,2));box((4.2,16,.4),w,(0,6,3.55));box((4.4,30,.1),mat('#2a3142',.9,key='tf'),(0,5,-.05));pitch('pitch').location=(0,75,-.12);R=[]
    for o in stand('N',rows=9,crowd=('crowd_blue_0','crowd_mixed_0'),roof=False): R.append(o)
    [box((.12,15,.10),flat('#ffe9c4',1.2),(s*1.62,6,3.1)) for s in(-1,1)];light('SUN',(3,30,14),(0,0,0),2.2,'#ffc79a');light('AREA',(-1.2,-4.6,3.),(0,0,1.4),150,'#fff0dc',1.6);z=bald()
    def fr(t):
        bounce(R,t,.03);y=1.6-t*.62;z.at(0,y,0).pose('slump_walk',t,inplace=True,look=(0,mix(8,-2,ease(rng(t,.6,1.6)))));z.feel('sad' if t<1.5 else 'blink' if t<1.6 else 'flat');cam((.12,mix(-3.3,-3.5,t/d),1.45),(0,1,1.12),28,shake=.01,t=t,f=5,focus=(0,y,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#ff8d7a','#c8202c',.7);cyc('#c81f2b');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),190,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#ffd8d0',1.4,shadow=False);z=bald();a=tall()
    z.at(-.02,-.35,14).pose('idle',.2,lean=8,look=(-10,8),inplace=True);z.feel('angry');a.at(.62,.75,-20).pose('idle',.1,inplace=True);a.feel('smug');cam((.10,-2.85,1.52),(.10,0,1.755),38,f=4.5,focus=(0,-.35,1.6))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l9']['e']+.10;w=word;g=T['l6']['e']+.12;hb=w('l1','headbutt')+.04
    C=[('hook',s_hook,0),('hit',s_hit,hb),('final',s_final,s('l2')-.1),('ten',s_ten,w('l2','and')-.06),('scored',s_scored,s('l3')-.12),('pull',s_pull,s('l4')-.1),('said',s_said,w('l4','and')-.05),('away',s_away,s('l5')-.1),('stop',s_stop,w('l5','And')-.06),('turn',s_turn,s('l6')-.1),('charge',s_charge,g),('slam',s_slam,g+1.05),('land',s_land,g+2.42),('ref',s_ref,s('l7')-.02),('official',s_official,w('l7','But')-.06),('red',s_red,s('l8')-.12),('past',s_past,w('l8','straight')-.10),('gone',s_gone,w('l8','And')-.06),('ask',s_ask,s('l9')-.10)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
