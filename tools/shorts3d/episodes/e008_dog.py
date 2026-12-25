# 008 · The dog who found the World Cup (block world). Real story: March 1966, the cup was stolen from a glass case, a ransom note asked for 15,000 pounds, and a black and white dog found it in newspaper by a car.
from blocks import *
RED='#d8232f';GOLD='#f2b51d'
def empty(loc=(0,0,0),par=None): o=D.objects.new('e',None);kib.S.collection.objects.link(o);o.location=loc;o.parent=par;return o
def gold(): return mat(GOLD,.22,spec=.9,rim=(.8,'#fff0a0'),glow=.22,key='gold')
def cup(s=1.,loc=(0,0,0),par=None):
    """the golden cup, about 1 m tall at s=1: blue stone foot, a stem with wings, an open bowl"""
    r=empty(loc,par);r.scale=(s,)*3;g=gold();b=P_('#2353a8');k=lambda R,h,z,r2=None,m=g: cyl(R,h,m,(0,0,z),r2=r2,seg=20,parent=r)
    k(.25,.14,.07,.24,b);k(.255,.05,.165);k(.22,.08,.23,.13);k(.10,.34,.42,.13);sph(.11,g,(0,0,.62),parent=r,seg=12);[box((.10,.07,.36),g,(q*.18,0,.60),(0,q*24,0),bev=.03,parent=r) for q in(-1,1)];k(.13,.24,.80,.31);k(.33,.06,.94);k(.27,.02,.975,None,P_('#a8740c'));return r
def cop(skin=0,face='flat',**k):
    b=Blok(skin=SKN[skin],shirt='#23305a',pants='#1c2440',hair='short',hairc=HRC[skin],face=face,shoes='#15161c',**k);N=P_('#1a2342');cyl(.37,.09,N,(0,-.02,.60),seg=20,parent=b.neck);cyl(.33,.26,N,(0,0,.76),r2=.27,seg=20,parent=b.neck);sph(.275,N,(0,0,.88),(1,1,.75),seg=14,parent=b.neck);box((.15,.05,.17),P_('#e8ecf4'),(0,-.32,.76),bev=.02,parent=b.neck);[box((.07,.03,.07),P_('#e8ecf4'),(0,-.22,z),bev=.01,parent=b.body) for z in(.22,.40,.58)];box((.82,.44,.09),P_('#11131c'),(0,0,.05),bev=.02,parent=b.body);return b
def case_(x=0,y=0,glow=True):
    box((1.15,1.15,.95),P_('#7a2230'),(x,y,.48),bev=.05);box((1.25,1.25,.10),P_('#e6c77a'),(x,y,.98),bev=.03);[box((.05,.05,1.35),P_('#e6c77a'),(x+a*.52,y+b*.52,1.70)) for a in(-1,1) for b in(-1,1)];box((1.15,1.15,.09),P_('#e6c77a'),(x,y,2.40),bev=.03);box((.72,.72,.06),P_('#2a3c78'),(x,y,1.06),bev=.02);[plane(1.0,1.33,flat('#d8f2ff',.5,alpha=.10),(x+a,y+b,1.70),r) for a,b,r in((0,-.53,(90,0,0)),(.53,0,(90,0,90)),(-.53,0,(90,0,90)))]
def hall(low='#b9a8c8',e=2.5):
    sky(low,low,.85);light('SUN',(-6,-9,12),(0,0,0),e,'#fff0d8',angle=.05);plane(40,40,P_('#a87a52'),(0,0,0));box((30,.3,9),P_('#6fa3cc'),(0,5.2,4.5));box((30,.36,.5),P_('#e9e2d2'),(0,5.1,.25));[box((.5,.5,8),P_('#e9e2d2'),(x,4.9,4),bev=.06) for x in(-4.4,4.4)];box((3.2,14,.03),P_('#b0303c'),(0,-2,.02))
def alarm(x,y,z):
    box((.5,.34,.12),P_('#33343c'),(x,y,z-.2),bev=.02);s=sph(.2,flat('#ff2a1c',1.5),(x,y,z),seg=14);l=light('POINT',(x,y-.5,z),(0,0,0),0,'#ff2a1c',.5,shadow=False)
    def f(t): k=.5+.5*math.sin(t*11);l.data.energy=60+420*k;s.scale=(.2*(1+.12*k),)*3
    return f
def street(dusk=True):
    """houses across the road, the near pavement where we stand (y<0), a kerb at y=0"""
    if dusk: sky('#ffb98a','#6a6fb8',.8);light('SUN',(-9,-8,8),(0,0,0),2.3,'#ffd2a0',angle=.05);light('SUN',(9,-6,8),(0,0,0),.5,'#b8c4ff',shadow=False)
    else: day()
    plane(90,60,P_('#6a707c'),(0,30,0));box((90,30,.16),P_('#cfc7b8'),(0,-15.,.0));box((90,.25,.2),P_('#efe9da'),(0,0,.02));box((90,3,.16),P_('#cfc7b8'),(0,8.4,0));[box((1.8,.18,.02),P_('#ffffff'),(-20+i*4,3.9,.02)) for i in range(11)]
    for i in range(7): house(-19.5+i*6.5,13,6,5.4,4.6+(i%3)*.4,('#b5583c','#a34a34','#c06a48')[i%3],('#4a3a44','#5a3a32')[i%2])
    [tree(x,9.2,.8) for x in(-9.5,-2.7,4.2,10.8)]
def car(x,y,c='#2e8f84'):
    """parked along x, its side towards us, front to the left"""
    r=empty((x,y,0));b=lambda s,cc,l,v=.08:box(s,P_(cc),l,bev=v,parent=r);b((4.1,1.7,.62),c,(0,0,.72),.16);b((2.2,1.5,.72),c,(.25,0,1.34),.16);[b((.86,1.54,.46),'#bfe6f7',(.25+q*.5,0,1.36),.04) for q in(-1,1)];b((.12,1.4,.44),'#bfe6f7',(-.84,0,1.33),.03);[b((.16,1.74,.18),'#dfe3ea',(q*2.03,0,.50),.05) for q in(-1,1)];[sph(.15,flat('#fff4c8',1.),(-2.05,q*.55,.80),seg=10,parent=r) for q in(-1,1)];b((.22,.05,.06),'#dfe3ea',(.35,-.87,.90),.02)
    for q in(-1,1):
        for w in(-1,1): cyl(.40,.26,P_('#22242c'),(q*1.28,w*.78,.40),(90,0,0),seg=24,parent=r);cyl(.23,.28,P_('#dfe3ea'),(q*1.28,w*.78,.40),(90,0,0),seg=20,parent=r)
    return r
NP='/tmp/news008.png'
def news():
    if not os.path.exists(NP):
        from PIL import ImageFont;F=REPO+'/tools/video-factory/assets/Anton.ttf';i=Image.new('RGB',(512,512),'#e9e4d4');d=ImageDraw.Draw(i);g=random.Random(5)
        for q in range(2): d.text((14,12+q*256),('DAILY NEWS','LATE EDITION')[q],'#26262a',font=ImageFont.truetype(F,64));d.rectangle((14,100+q*256,498,105+q*256),fill='#26262a');[d.rectangle((14+c*124,118+r*13+q*256,14+c*124+g.randint(70,112),123+r*13+q*256),fill='#77736a') for c in range(4) for r in range(10) if not(c==2 and r<7)];d.rectangle((264,116+q*256,372,204+q*256),fill='#8f8b80')
        i.save('/tmp/news008_%d.png'%os.getpid());os.replace('/tmp/news008_%d.png'%os.getpid(),NP)
    return mat(tex=NP,rough=.9,spec=.05,key='news')
def paper(prof,seed=3,j=.022,n=14,par=None):
    """crumpled newspaper: rings of (radius, height)"""
    g=random.Random(seed);v=[];uv=[];f=[]
    for k,(R,z) in enumerate(prof):
        for a in range(n+1): q=a%n;h=random.Random(seed*999+k*50+q);R_=max(.0,R+h.uniform(-j,j)*(2 if R>.1 else .5));A=q/n*6.2832+h.uniform(-.1,.1);v.append((R_*math.cos(A),R_*math.sin(A),z+h.uniform(-j,j)));uv.append((a/n*1.6,k/(len(prof)-1)))
    for k in range(len(prof)-1): f+=[(k*(n+1)+a,k*(n+1)+a+1,(k+1)*(n+1)+a+1,(k+1)*(n+1)+a) for a in range(n)]
    return obj(mesh(v,f,uv),news(),parent=par)
def parcel(s=1.):
    r=empty();r.scale=(s,)*3;paper([(.0,.0),(.24,.02),(.27,.2),(.25,.42),(.27,.62),(.31,.80),(.22,.93),(.07,1.0),(.13,1.10)],par=r);S_=P_('#a8743c');cyl(.285,.035,S_,(0,0,.32),seg=16,parent=r);cyl(.30,.035,S_,(0,0,.66),seg=16,parent=r);cyl(.09,.05,S_,(0,0,1.0),seg=12,parent=r);return r
def opened(s=1.):
    r=empty();r.scale=(s,)*3;paper([(.0,.0),(.28,.01),(.36,.12),(.40,.28),(.56,.36),(.66,.30)],seed=8,j=.035,par=r);cup(.95,(0,0,.03),r);return r
def owner(face='smile'): return Blok(skin=SKN[0],shirt='#7b8a4e',pants='#5a4636',hair='short',hairc='#4a2c18',face=face)
class Lead:
    """the lead, from the man's right hand to the dog's collar"""
    def __init__(s,m,d): s.m=m;s.d=d;s.o=tube([(0,0,0)]*9,.022,P_(RED))
    def go(s,sag=.25,arm=0):
        bpy.context.view_layer.update();a=s.m.arm[arm].matrix_world@Vector((0,-.05,-.72));b=s.d.neck.matrix_world@Vector((0,.12,.06));P=s.o.data.splines[0].points
        for i,p in enumerate(P): q=i/8;c=a.lerp(b,q);p.co=(c.x,c.y,max(.12,c.z-sag*4*q*(1-q)),1)
def pup(s=.95):
    g=Dog(scale=s,collar=RED)
    for o in g.body.children:
        if abs(o.location.y-.22)<.001 and o.type=='MESH': o.location.z=.099
    return g
def thief():
    b=Blok(skin=SKN[0],shirt='#33343c',pants='#26272e',hair='none',hat='beanie',hairc='#22232a',face='grin',glove='#17181f');[box((.09,.02,.24),P_('#17171b'),(q*.092,-.279,.335),bev=0,parent=b.neck) for q in()];[box((.81,.43,.10),P_('#e8e8ee'),(0,0,z),bev=.02,parent=b.body) for z in(.22,.46,.70)];return b
# ---- shots
def s_stolen(d):
    hall();case_(.55,2.6);A=alarm(.55,2.5,2.72);b=thief();c=cup(.95);p=cop(1,'shout')
    def fr(t):
        y=mix(.6,-1.7,t/d);x=mix(.15,-.12,t/d);b.at(x,y,4*math.sin(t*6)).pose('run',t);[setattr(a,'rotation_euler',(math.radians(-172),0,math.radians(0))) for a in b.arm];b.feel('grin');z=.86*(.78+.70+.72)+b.body.location.z*.86-.66;c.location=(x,y-.12,z);c.rotation_euler=(0,.10*math.sin(t*12),t*.8);p.at(-1.05,2.9-t*.5,10).pose('run',t);A(t);cam(mix((.45,-6.2,1.25),(.25,-6.5,1.35),t/d),(0,0,1.62),30,f=5,shake=.03,t=t*1.6,focus=(x,y,1.6))
    return fr
def s_police(d):
    street(False);B=[cop(0,'flat'),cop(3,'flat'),cop(1,'shock')];cyl(.36,.95,P_('#8d96a6'),(1.0,-1.25,.55),seg=20);lid=cyl(.40,.08,P_('#aab3c2'),(1,-1.2,1.05),seg=20);g=empty();tube([(.17*math.cos(a*.5236),0,.17*math.sin(a*.5236)) for a in range(12)],.03,P_('#22242c'),True).parent=g;box((.05,.05,.34),P_('#7a4a2c'),(0,0,-.34),bev=.01,parent=g)
    def fr(t):
        w=math.sin(t*13);B[0].at(-.70,-2.3,-8).set((4,4),(158,-20+7*w),hd=(12*math.sin(t*2.2),4));B[0].feel('flat' if t<d*.55 else 'sad');B[1].at(.62,-2.35,8).set((158,-20-7*w),(4,4),hd=(-14*math.sin(t*2),4));B[1].feel('flat')
        B[2].at(1.0,-.55,0).set((60,-8),(60,-8),lean=22,hd=(10*math.sin(t*4),16));lid.location=(1.5,-.95,1.35+.05*math.sin(t*5));lid.rotation_euler=(0,.5,0);show(g,False)
        cam(mix((.1,-8.6,1.8),(.05,-8.0,1.75),ease(t/d)),(.05,-1,1.45),30,f=5,shake=.012,t=t,focus=(0,-2.4,1.5))
    return fr
def s_case(d):
    hall();case_(0,0);A=alarm(0,.3,2.68);c=cup(.95,(0,0,1.09));p=cop(1,'bored');th=thief()
    def fr(t):
        k=ease(rng(t,d*.18,d*.52));g=ease(rng(t,d*.60,d*.95));x=mix(.2,1.9,g);th.at(x,1.35,mix(0,60,g)).set((92-30*(k-g*k),6),(92-30*(k-g*k),6),hd=(0,4),bz=.02*math.sin(t*9));c.location=(mix(0,x-.0,k if g==0 else 1),mix(0,.62,k),mix(1.09,1.25,k)) if g<=0 else (x+.45*math.sin(g),mix(.62,1.0,g),1.25);th.feel('smug' if t<d*.5 else 'grin')
        a=ease(rng(t,d*.74,d*.92));p.at(-1.02,-.35,mix(38,-62,a)).pose('idle',t);p.feel('bored' if t<d*.86 else 'shock');A(t if t>d*.8 else -.143);cam(mix((-.9,-6.4,1.75),(-.35,-5.7,1.75),ease(t/d)),(-.05,0,1.62),29,f=6,shake=.01,t=t)
    return fr
def s_months(d):
    hall();p=cop(0,'sad');box((2.5,.12,2.5),P_('#8a5a34'),(.0,4.6,2.95),bev=.05);M=[]
    for i,m in enumerate(('MARCH','APRIL','MAY','JUNE','JULY')):
        r=empty((0,4.50-.02*(4-i) if 0 else 4.42+.02*i,4.05));box((2.2,.015,2.15),P_('#fdfaf0'),(0,0,-1.1),parent=r);box((2.2,.02,.62),P_(RED if i<4 else '#2ea36b'),(0,-.01,-.32),parent=r);words3d(m,.46,flat('#ffffff',1.),(0,-.03,-.33),depth=0,parent=r)
        [box((.22,.012,.2),P_('#cfcabb'),(-.84+c*.28,-.012,-.86-q*.32),parent=r) for c in range(7) for q in range(4)]
        if i==4: X_=[sph(.38,P_('#c9692c'),(.0,-.12,-1.35),(1,.3,1),seg=18,parent=r),tube([(.52*math.cos(a*.2618),-.16,-1.35+.52*math.sin(a*.2618)) for a in range(24)],.035,P_(RED),True)];X_[1].parent=r
        M.append(r)
    def fr(t):
        for i,r in enumerate(M):
            k=ease(rng(t,.12+i*.36,.42+i*.36)) if i<4 else 0;r.rotation_euler=(math.radians(-150*k),0,0);show(r,k<.98)
        show(X_,t>1.36)
        p.at(-.62,2.6,162).set((4,3),(168,-22+6*math.sin(t*12)),hd=(-14,-10));cam(mix((.5,-1.9,2.1),(.3,-1.0,2.4),ease(t/d)),(0,4.4,2.75),29,f=6,shake=.01,t=t)
    return fr
def s_ransom(d):
    hall();n=empty((0,0,2.05));plane(2.1,2.5,P_('#f3ead2'),(0,0,0),(90,0,0),parent=n);g=random.Random(4);C=['#d8232f','#2f6fd0','#f2b51d','#17181f','#2ea36b','#ffffff'];L=[]
    def line(tx,z,s,w):
        x0=-(len(tx)-1)*w/2
        for i,ch in enumerate(tx):
            if ch==' ': continue
            c=C[(i*5+len(tx))%6];r=empty((x0+i*w,-.03-.004*(i%3),z),n);r.rotation_euler=(0,math.radians(g.uniform(-9,9)),0);box((w*.93,.012,s*1.18),P_(c),(0,0,0),parent=r);words3d(ch,s*.88,flat('#17181f' if c in('#ffffff','#f2b51d') else '#ffffff',1.),(0,-.012,0),depth=0,parent=r);L.append(r)
    line('PAY US',.84,.40,.30);line('£15,000',.18,.66,.285);line('OR NO CUP',-.55,.33,.215);h=[box((.34,.42,.34),P_('#17181f'),(q*1.02,-.02,-.75),bev=.1,parent=n) for q in(-1,1)]
    th=thief()
    def fr(t):
        n.location=(0,0,1.92+.02*math.sin(t*3));n.rotation_euler=(math.radians(-4),0,math.radians(2*math.sin(t*1.6)))
        for i,r in enumerate(L): k=out(rng(t,.02+i*.05,.16+i*.05));r.scale=(max(.01,k*(1+.25*math.sin(3.14*k))),)*3
        th.at(0,.55,0,1.82).set((4,2),(4,2),hd=(8*math.sin(t*2),6));th.feel('smug');cam(mix((.3,-6.3,2.3),(.1,-5.6,2.35),ease(t/d)),(0,0,2.2),30,f=6,shake=.01,t=t)
    return fr
def s_shock(d):
    hall();box((3.4,1.5,.14),P_('#7a4a2c'),(0,-.9,.92),bev=.04);[box((.2,1.2,.9),P_('#6a3f25'),(q*1.4,-.9,.45)) for q in(-1,1)];m=Blok(skin=SKN[4],shirt='#2b2f3d',pants='#2b2f3d',hair='short',hairc='#b9bcc6',face='shock',scale=1.);box((.26,.02,.55),P_('#ffffff'),(0,-.215,.5),parent=m.body);box((.10,.03,.44),P_(RED),(0,-.225,.46),parent=m.body);n=empty();box((.72,.012,.86),P_('#f3ead2'),(0,0,0),parent=n);p=cop(3,'shock');sf=cyl(.09,.5,P_('#22242c'),(1.15,-1.0,1.0),seg=12);c=box((.5,.4,.2),P_('#17181f'),(1.15,-1.,1.1),bev=.06)
    [box((1.2,.1,1.5),P_(k),(x,4.95,3.1),bev=.03) for x,k in((-1.7,'#e6c77a'),(1.8,'#e6c77a'))];[box((1.0,.12,1.3),P_(k),(x,4.93,3.1)) for x,k in((-1.7,'#3f9a48'),(1.8,'#c2453c'))]
    def fr(t):
        j=.012*math.sin(t*40);m.at(-.15,.1,0).set((70,-6),(70,-6),hd=(0,12 if t<d*.4 else -6),bz=.02*abs(math.sin(t*6)));m.feel('shock' if t<d*.6 else 'cry');n.location=(-.15+j,-.72,1.28);n.rotation_euler=(math.radians(-24),0,0);p.at(.92,.75,28).pose('idle',t,look=(-6,10));cam(mix((.5,-5.4,2.1),(.3,-4.7,2.05),ease(t/d)),(.12,0,1.72),30,f=5,shake=.012,t=t,focus=(0,0,1.8))
    return fr
def s_walk(d):
    street();m=owner();g=pup();L=Lead(m,g);[(cyl(.06,3.4,P_('#33343c'),(x,-.45,1.7),seg=10),sph(.2,flat('#ffe6a0',1.4),(x,-.45,3.45),seg=12)) for x in(-3.2,3.4)]
    def fr(t):
        x=mix(-1.25,.95,t/d);m.at(x-.55,-2.4,72).pose('walk',t,look=(-28,2));m.arm[0].rotation_euler=(math.radians(-42),0,0);m.feel('smile' if t%1.6>.12 else 'blink');g.at(x+.62,-2.85,58).pose('walk',t);L.go(.12);cam((x+mix(1.0,.5,ease(t/d)),-8.7,1.5),(x+.12,-2.2,1.3),29,f=5,shake=.015,t=t,focus=(x,-2.6,1.2))
    return fr
def s_front(d):
    street();m=owner('smile');g=pup();L=Lead(m,g)
    def fr(t):
        x=mix(2.2,-.1,t/d);m.at(x+.55,-2.0,-14).pose('walk',t,look=(0,6));m.arm[0].rotation_euler=(math.radians(-38),0,0);g.at(x-.30,-3.35,-6).pose('walk',t);L.go(.10);cam((x-.35,-6.6,.62),(x+.1,-2.6,1.22),29,f=4,shake=.015,t=t,focus=(x,-3.4,.8))
    return fr
def by_car():
    street();car(.55,.95);p=parcel(.62);p.location=(-1.28+.55-.62,-.22,.08);p.rotation_euler=(0,math.radians(10),.5);return p
def s_stop(d):
    p=by_car();m=owner();g=pup();L=Lead(m,g)
    def fr(t):
        k=rng(t,0,d*.38);s_=t<d*.38;m.at(mix(1.35,.78,ease(rng(t,0,d*.55))),-1.75,-80).pose('walk' if t<d*.5 else 'idle',t,look=(20,4));m.arm[0].rotation_euler=(math.radians(-50),0,0);m.feel('smile' if t<d*.6 else 'flat');g.at(mix(.55,-.45,k),mix(-1.7,-1.35,k),mix(-86,-150,ease(k))).pose('walk' if s_ else 'stand',t);L.go(.14);cam(mix((.5,-8.3,1.75),(.0,-7.7,1.6),ease(t/d)),(-.08,-.6,1.28),29,f=6,shake=.012,t=t,focus=(0,-1.4,1.))
    return fr
def s_stuck(d):
    p=by_car();m=owner('shout');g=pup();L=Lead(m,g)
    def fr(t):
        w=math.sin(t*9);m.at(.62+.03*w,-1.9,-72).set((78,-14),(78,-14),16,-18,lean=-20+3*w,hd=(26,0));m.feel('shout' if t<d*.7 else 'sad');g.at(-.62+.02*w,-1.5,-55).pose('sit',t);g.neck.rotation_euler.z=math.radians(10*math.sin(t*2));L.go(.0);cam(mix((-.4,-7.9,1.35),(-.1,-7.2,1.4),ease(t/d)),(.05,-1.2,1.22),29,f=5,shake=.015,t=t,focus=(0,-1.7,1.))
    return fr
def s_wheel(d):
    p=by_car();g=pup()
    def fr(t):
        w=math.sin(t*15);k=ease(rng(t,d*.25,d*.5));g.at(mix(-2.35,-2.02,k)+.02*w*k,-.62,mix(100,104,k)).pose('sniff',t);p.rotation_euler=(0,math.radians(10-5*k+4*w*k),.5);cam(mix((-1.75,-3.9,1.05),(-1.5,-3.3,.95),ease(t/d)),(-1.32,-.2,.62),29,f=4,shake=.01,t=t,focus=(-1.4,-.4,.5))
    return fr
def s_peel(d):
    p=by_car();m=owner('flat');g=pup();show(p,False);q=parcel(.72)
    def fr(t):
        k=ease(t/d);w=math.sin(t*12);m.at(.12,-1.0,0).set((58,-6),(58,-6),hd=(0,20),lean=6);m.feel('flat' if t<d*.6 else 'shock');q.location=(.12,-1.68,.60+.01*w);q.rotation_euler=(0,.06*w,.3+t*.2);g.at(-.70,-1.6,28).pose('sit',t);cam(mix((-.2,-5.6,1.65),(-.1,-4.7,1.6),k),(-.08,-1.2,1.35),29,f=5,shake=.01,t=t,focus=(.1,-1.5,1.3))
    return fr
def s_gold(d):
    p=by_car();show(p,False);o=opened(1.);o.location=(0,-2.3,.72);box((1.5,.9,.64),P_('#8a5a34'),(0,-2.3,.40),bev=.05) if 0 else None;m=owner('shock');g=pup();l=light('POINT',(0,-2.9,1.7),(0,0,0),0,'#ffcf4a',.4,shadow=False);R=[plane(.16,5.,flat('#ffe27a',1.,alpha=.35),(0,-1.55,1.45),(90,0,0)) for i in range(7)]
    def fr(t):
        k=out(rng(t,0,.35));l.data.energy=40*k*(1+.15*math.sin(t*9));o.location=(.04,-2.2,.62+.04*math.sin(t*3));o.rotation_euler=(0,0,t*.7);o.scale=(.80*(.7+.3*k),)*3;m.at(.16,-1.2,0).set((66,14),(66,14),hd=(0,6),bz=.02*abs(math.sin(t*8)));m.feel('shock');g.at(-.84,-1.6,34).pose('sit',t)
        for i,r in enumerate(R): r.rotation_euler=(math.radians(90),math.radians(i*180/7+t*25),0);r.location=(-.08,-.75,1.45);r.scale=(k,k,1)
        cam(mix((-.25,-7.2,1.95),(-.1,-6.3,1.9),ease(t/d)),(-.08,-1.8,1.5),30,f=6,shake=.012,t=t,focus=(0,-2.2,1.5))
    return fr
def medal(g,s=1.):
    y=-.455;[box((.05,.02,.34),P_('#2f6fd0'),(q*.075,y,.13),(0,q*24,0),parent=g.body) for q in(-1,1)];cyl(.125*s,.04,mat('#dfe5ee',.25,spec=.9,rim=.6,key='silv'),(0,y-.03,-.05),(90,0,0),seg=24,parent=g.body);cyl(.085*s,.05,P_('#aab4c4'),(0,y-.035,-.05),(90,0,0),seg=24,parent=g.body)
def s_medal(d):
    street(False);g=pup(1.35);medal(g,.85);box((1.7,1.5,.55),P_('#ffffff'),(0,-2.3,.33),bev=.05);box((1.72,.04,.3),P_(RED),(0,-3.05,.33));K=[owner('grin'),cop(1,'grin')]
    def fr(t):
        g.at(0,-2.35,6*math.sin(t*2),.60+.05*abs(math.sin(t*7))).pose('sit',t);K[0].at(-1.0,-1.35,10).pose('cheer',t);K[1].at(1.0,-1.3,-10).pose('cheer',t+.5);cam(mix((.5,-6.9,1.4),(.2,-6.0,1.5),ease(t/d)),(0,-2.0,1.45),30,f=5,shake=.012,t=t,focus=(0,-2.7,1.4))
    return fr
def tin(x,y,z): c=('#d8232f','#2f6fd0','#2ea36b')[int(abs(x*7+z*5))%3];cyl(.24,.46,P_('#cfd5df'),(x,y,z+.23),seg=18);cyl(.247,.33,P_(c),(x,y,z+.23),seg=18);box((.24,.02,.09),P_('#ffffff'),(x,y-.245,z+.23),bev=0);[sph(.055,P_('#ffffff'),(x+a*.12,y-.25,z+.23+b*.04),(1,.3,1),seg=8) for a in(-1,1) for b in(-1,1)]
def s_food(d):
    day('#ffe9c4','#ffd48a',(-5,-9,10),2.2);studs(40,40,'sand');box((26,.3,9),P_('#8fd0c4'),(0,4.2,4.5));T_=[]
    for r in range(6):
        n=6-r;b4=set(D.objects)
        for i in range(n): tin((i-(n-1)/2)*.52,1.3,r*.46)
        e=empty();[setattr(o,'parent',e) for o in set(D.objects)-b4 if o is not e and o.parent is None];T_.append(e)
    g=pup(1.1);medal(g,.85);cyl(.40,.24,P_('#d8232f'),(.0,-1.55,.12),r2=.33,seg=22);cyl(.34,.05,P_('#7a4a2c'),(0,-1.55,.25),seg=22);[sph(.10,P_('#8a5630'),(.17*math.cos(a),-1.55+.17*math.sin(a),.30),seg=8) for a in(0,1.3,2.6,3.9,5.2)]
    def fr(t):
        for i,e in enumerate(T_): k=rng(t,i*.14,i*.14+.2);e.location=(0,0,(1-out(k))*2.6);show(e,k>0)
        g.at(.0,-.55,8*math.sin(t*2),.05*abs(math.sin(t*8))).pose('sit',t);cam(mix((.5,-6.6,1.5),(.2,-6.0,1.6),ease(t/d)),(0,0,1.35),29,f=6,shake=.01,t=t,focus=(0,-.8,1.))
    return fr
def s_dinner(d):
    sky('#4a2c44','#4a2c44',.8);light('SUN',(-6,-9,11),(0,0,0),1.5,'#ffe6c0',angle=.05);plane(40,40,P_('#7a3a3a'),(0,0,0));box((26,.3,9),P_('#8d2f3c'),(0,4.6,4.5));[box((.5,.3,8),P_('#e6c77a'),(x,4.4,4),bev=.05) for x in(-3.,3.)];light('AREA',(0,-2.5,4.6),(0,1,1.2),190,'#ffe2a8',2.)
    [sph(.09,flat('#fff0b8',1.6),(.62*math.cos(a),2.6+.5*math.sin(a),3.55),seg=8) for a in[i*.785 for i in range(8)]];cyl(.62,.08,gold(),(0,2.6,3.42),seg=20);cyl(.03,2,gold(),(0,2.6,4.4),seg=8)
    box((6,1.5,.95),P_('#fdfaf2'),(0,-.55,.48),bev=.05);[(cyl(.27,.03,P_('#ffffff'),(x,-.85,.98),seg=20),cyl(.19,.05,P_('#dfe6f0'),(x,-.85,.985),seg=20)) for x in(-1.15,1.15)];cyl(.27,.03,P_('#ffffff'),(0,-.95,.98),seg=20);[cyl(.045,.3,P_('#b98a4a'),(q*.02,-.95,1.05+q*.03),(0,90,20*q),seg=8) for q in(-1,1)];[sph(.06,P_('#fff6e0'),(a*.16,-.95+b*.05,1.06),seg=8) for a in(-1,1) for b in(-1,1)]
    c=cup(.62,(.62,-.55,.96));g=pup(1.05);medal(g,.9);box((1.0,.9,1.),P_('#7a4a2c'),(0,.75,.5),bev=.05);P=[Blok(skin=SKN[i],shirt=RED,pants='#ffffff',num=n,front=str(n),hair=h,hairc=k,face='grin') for i,n,h,k in((0,6,'short','#d9a84a'),(4,10,'short','#5a3a22'),(0,9,'short','#1d1512'),(4,4,'spiky','#b5562c'))]
    def fr(t):
        g.at(0,.62,5*math.sin(t*2),1.02+.04*abs(math.sin(t*6))).pose('sit',t);c.rotation_euler=(0,0,t*.6)
        for i,p in enumerate(P): p.at((-1.12,1.12,-.62,.66)[i],(.95,.95,2.15,2.15)[i],(-14,14,-4,4)[i],(0,0,.35,.35)[i]).pose('cheer' if i>1 or t>d*.35 else 'idle',t,i*.4,look=((-24,24,0,0)[i] if t<d*.35 else 0,0))
        q=ease(t/d);cam(mix((.5,-5.7,2.35),(.0,-5.1,2.25),q),mix((0,.3,1.75),(0,.4,1.72),q),30,f=6,shake=.01,t=t,focus=(0,.3,1.8))
    return fr
def cover():
    kib.FOG[0]=None;sky('#3a8fe0','#1c5cb0',.9);cyc('#2478d0');light('AREA',(-3,-3.4,4),(0,0,1.2),420,'#fff0dc',2.);light('AREA',(3,-1,3),(0,0,1.2),160,'#c8e0ff',1.6,shadow=False);g=pup(1.42);g.at(-.48,.0,14).pose('sit',.0);medal(g);o=opened(1.08);o.location=(.56,-.35,.0);o.rotation_euler=(0,0,.5);cam((.05,-5.6,1.55),(.05,0,1.34),33,f=8,focus=(0,-.4,1.1))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word
    C=[('stolen',s_stolen,0),('police',s_police,w('l1','And')-.06),('case',s_case,s('l2')-.1),('months',s_months,w('l2','four')-.08),('ransom',s_ransom,s('l3')-.1),('shock',s_shock,w('l3','to')-.06),('walk',s_walk,s('l4')-.1),('front',s_front,w('l4','took')-.06),('stop',s_stop,s('l5')-.1),('stuck',s_stuck,w('l5','and')-.06),('wheel',s_wheel,s('l6')-.1),('peel',s_peel,w('l6','wrapped')-.06),('gold',s_gold,s('l7')-.08),('medal',s_medal,s('l8')-.12),('food',s_food,w('l8','a',1)-.05),('dinner',s_dinner,w('l8','and')-.05)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
