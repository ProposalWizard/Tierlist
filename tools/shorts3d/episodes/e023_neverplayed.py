# 023 · The footballer who never played (Brazil, 1980s). Facts in e023_neverplayed.json.
from sets import *
HIM=dict(skin='#d6a07a',hair='#1a110c')
KIT=[dict(shirt='#d0202c',trim='#17181b',shorts='#f4f4f2',socks='#d0202c',boots='#17181b'),dict(shirt='#f4f4f2',second='#17181b',pattern='stripes:.075',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#17181b',chest=None),dict(shirt='#1f8a3b',trim='#f4f4f2',shorts='#f4f4f2',socks='#1f8a3b',boots='#17181b'),dict(shirt='#2450b5',trim='#ffd21c',shorts='#f4f4f2',socks='#2450b5',boots='#17181b')]
BIB=dict(shirt='#ff8a1f',trim='#17181b',shorts='#17181b',socks='#f4f4f2',boots='#17181b')
P_=[('toon-p3','#6b4029','#15100e'),('toon-p1','#8f5a3a','#17110f'),('toon-p5','#e3b48e','#3a2416'),('toon-p6','#c98e62','#17110f'),('toon-d3','#5c3521','#1b1310')]
def man(i,kit,**k): b,s,h=P_[i%5];return Man(b,skin=s,hair=h,**{**kit,**k})
def boss(i=0): return Man(('toon-mgr','toon-mgr2','toon-mgr3')[i],skin=('#d9a27c','#8f5a3a','#c98e62')[i],hair=('#8d8d90','#17110f','#1b1310')[i],suit=('#3a4152','#6b4a2c','#23302c')[i])
class Kai(Man):
    """him: a big dark 1980s mullet and sunglasses. feel() is always called last, so the hair and glasses follow there"""
    def __init__(s,kit,shades=True,**k):
        super().__init__('toon-p2',**{**HIM,**kit,**k});m=mat('#1a110c',.55,spec=.4,rim=.35,key='mul');s.hr=D.objects.new('mullet',None);kib.S.collection.objects.link(s.hr);f=s.meta['face'];j=s.meta['joints']['Head'];ez=f['eyeY']-j[1];fy=-(f['frontZ']-j[2]);g=random.Random(3)
        for x,y,z,r,sc in [(0,.055,.035,.128,(.98,.80,1.10)),(0,.095,-.085,.105,(1.12,.62,1.0))]+[(q*.098,.045,-.055,.050,(.72,1.05,2.0)) for q in(-1,1)]+[(math.sin(a)*.125,.045+math.cos(a)*.085,-.155+.012*(k%2),.036,(1,1,1.2)) for k,a in enumerate(-1.5+3.0*k/8 for k in range(9))]: sph(r,m,(x,y,z),sc,seg=14,parent=s.hr)
        s.gl=D.objects.new('shades',None);kib.S.collection.objects.link(s.gl);k_=mat('#0a0b0e',.12,spec=1.,key='shd')
        for q in(-1,1): o=sph(.040,k_,(q*.046,fy-.004,ez-.004),(1,.28,.78),seg=14,parent=s.gl);box((.010,.17,.012),k_,(q*.092,fy+.085,ez+.008),parent=s.gl)
        box((.03,.012,.010),k_,(0,fy-.008,ez+.010),parent=s.gl);s.sh=shades;s.on_=True
    def feel(s,f): super().feel(f);s.on(s.hr,'Head',(0,0,0));s.on(s.gl,'Head',(0,0,0));show(s.hr,s.on_);show(s.gl,s.on_ and s.sh);return s
    def see(s,on): super().see(on);s.on_=on;show(s.hr,on);show(s.gl,on and s.sh)
def day(st='N',crowd=('crowd_red_0','crowd_yellow_0','crowd_mixed_0','crowd_blue_0'),roof=False):
    sky('#dff1ff','#4aa3e6',.95);light('SUN',(-9,-12,16),(0,0,0),3.2,'#fff1d2',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#cfe4ff',shadow=False);pitch('pitch');R=[];mat('#6fa9da',.9,glow=.05,key='bkw')
    for s in st: R+=stand(s,rows=7,crowd=crowd,roof=roof,board='#1b6e4f')
    return R
def brick():
    """the phone: long, grey, aerial on top. Its face (-y) is a toy"""
    g=mat('#8b9098',.5,key='ph1');r=D.objects.new('phone',None);kib.S.collection.objects.link(r);box((.082,.05,.25),g,(0,0,0),bev=.012,parent=r);cyl(.010,.15,mat('#22252b',.5,key='ph2'),(.026,0,.19),parent=r);box((.064,.008,.05),mat('#7dffb0',.4,glow=.5,key='ph3'),(0,-.026,.078),parent=r)
    for i in range(9): sph(.0115,mat(('#ff3b30','#ffd21c','#2f8cff','#35c759','#ff7ad1','#ff8a1f')[(i*5+i//3)%6],.35,glow=.15,key='phb%d'%((i*5+i//3)%6)),((i%3-1)*.024,-.026,.024-.031*(i//3)),(1,.6,1),seg=10,parent=r)
    sph(.021,mat('#ffd21c',.4,glow=.15,key='phs'),(0,-.024,-.088),(1,.4,1),seg=12,parent=r);[sph(.0032,mat('#17181b',.5,key='phe'),(q*.007,-.034,-.082),seg=6,parent=r) for q in(-1,1)];t=tube([(math.sin(a/6*2-1)*.011,-.0335,-.0885-math.cos(a/6*2-1)*.007) for a in range(7)],.0016,mat('#17181b',.5,key='phe'));t.parent=r;return r
def ear(m,ph,t):
    """holds the phone to his right ear"""
    m.reach('R',m.near('Head',(-.215,-.07,-.17)),(-1,-.1,-1));m.on(ph,'Head',(-.150,-.035,.045));ph.rotation_quaternion=ph.rotation_quaternion@Quaternion((0,0,1),math.pi/2)
def bench(x=0,y=0,w=2.6):
    k=mat('#b9854f',.8,key='bnc');box((w,.42,.07),k,(x,y,.44),bev=.01);box((w,.06,.36),k,(x,y+.26,.74),bev=.01);[box((.07,.36,.42),mat('#4a4f59',.6,key='bnl'),(x+q*(w/2-.25),y,.21)) for q in(-1,1)]
def sit(m,x,y,t,face=0,**k): m.at(x,y,face).pose('seated_idle',t,**k);h=m.joint('Hips');m.root.location+=Vector((x,y,.56))-h;return m
def refman(): return Man('toon-p3',skin='#c98e62',hair='#2a1a10',shirt='#17181b',trim='#f4f4f2',shorts='#17181b',socks='#17181b',boots='#17181b',chest=None)
# ------------------------------------------------------------------ shots
def s_hook(d):
    R=day('N');A=[Kai(k) for k in KIT];cuts=(0,.80,1.45,2.0)
    def fr(t):
        bounce(R,t,.08);i=max(j for j in range(4) if t>=cuts[j]);w=t-cuts[i]
        for j,m in enumerate(A): m.see(j==i);m.at(0,30,4,.05*math.sin(3.14*rng(w,0,.22))).pose('idle_relaxed',t,look=(-5,-2));[m.reach(s,m.near('Spine02',(q*.21,-.05,.0)),(q*1.,.5,.1)) for s,q in(('L',1),('R',-1))];m.feel('grin')
        q=ease(t/d);cam(mix((-.4,26.6,1.35),(.05,27.3,1.45),q),mix((0,30,1.2),(0,30,1.28),q),28,shake=.012,t=t,f=4)
    return fr
def s_never(d):
    R=day('N');bench(0,40,3.);m=Kai(KIT[3]);A=[man(1,KIT[3],number=8),man(3,KIT[3],number=4)];g=man(0,KIT[0],number=9)
    def fr(t):
        bounce(R,t,.05);sit(m,0,39.95,t,look=(-6,-2));m.reach('R',m.near('Spine01',(.13,-.20,-.10)),(-1,-.2,-.4));m.reach('L',m.near('Spine01',(-.13,-.23,-.13)),(1,-.2,-.4));m.feel('smug')
        for i,a in enumerate(A): sit(a,(-.95,.95)[i],40,t+i,look=((-18,22)[i],0));a.feel(('flat','think')[i])
        g.at(mix(-2.6,3.2,t/d),38.0,90).pose('sprint',t);g.feel('shout');q=ease(t/d);cam(mix((.3,35.0,1.35),(.05,35.7,1.3),q),mix((0,40,1.0),(0,40,1.02),q),27,shake=.012,t=t,f=3,focus=(0,39.8,1.2))
    return fr
def s_miss(d,c=1.62):
    R=day('N');m=Kai(KIT[2],shades=False,number=10);b=Ball('ball_classic');A=[man(0,KIT[2],number=5),man(2,KIT[2],number=7)]
    def fr(t):
        bounce(R,t,.04);y0=32.3;m.at(-.12,y0,0).pose('mocap_kick_l',max(0,1.40+(t-c)),loop=False,look=(0,mix(0,18,rng(t,c+.35,c+.6))));m.feel('grin' if t<c-.1 else 'shout' if t<c+.2 else 'shock');b.at((.22,30.0,.11),(1,0,0,.4))
        for i,a in enumerate(A): a.at((-1.25,1.2)[i],(34.6,35)[i],(12,-12)[i]).pose('idle',t+i,look=((8,-8)[i],4));a.feel(('happy' if t<c+.1 else ('shock','oh')[i]))
        q=ease(t/d);cam(mix((.75,25.6,1.05),(.55,26.4,1.1),q),mix((0,31,.95),(0,30.6,1.0),q),27,shake=.012,t=t,f=7)
    return fr
def s_clubs(d):
    R=day('N');A=[Kai(KIT[i]) for i in(0,1,3)];B=[boss(i) for i in range(3)];cuts=(0,.62,1.2)
    def fr(t):
        bounce(R,t,.05);i=max(j for j in range(3) if t>=cuts[j]);H=Vector((.02,29.82,1.02+.035*math.sin(t*13)))
        for j in range(3):
            a,b=A[j],B[j];a.see(j==i);b.see(j==i);a.at(-.34,30,38).pose('idle',t,look=(-26,0));a.reach('R',H+Vector((-.03,0,0)),(-.6,.2,-1));a.feel('grin');b.at(.37,30,-38).pose('idle',t+1,look=(24,0));b.reach('R',H+Vector((.01,-.02,0)),(.2,.6,-1));b.feel('happy')
        q=ease(t/d);cam(mix((.25,26.2,1.4),(.0,26.8,1.45),q),(0,30,1.22),28,shake=.012,t=t,f=5)
    return fr
def s_unfit(d):
    R=day('N');m=Kai(KIT[3]);b=boss(2)
    def fr(t):
        bounce(R,t,.04);m.at(-.42,30,14).pose('idle',t,look=(-18+9*math.sin(t*7),4));m.reach('R',m.near('RightUpLeg',(-.05,-.15,-.17)),(-1,.3,.1));m.reach('L',m.near('Spine01',(.40,-.26,.08+.03*math.sin(t*8))),(1,.1,-.9));m.feel('sad');b.at(.50,30.35,-22).pose('idle',t+1,look=(20,4+3*math.sin(t*5)));b.reach('R',b.near('Head',(-.03,-.20,-.23)),(-1,-.2,-.9));b.feel('think');q=ease(t/d);cam(mix((-.2,26.3,1.4),(-.1,26.8,1.42),q),(0,30,1.2),28,shake=.012,t=t,f=5)
    return fr
def cones(P): [cyl(.12,.26,mat('#ffd21c',.6,key='con'),(x,y,.13),r2=.02,seg=14) for x,y in P]
def trees(y=20):
    g=random.Random(6)
    for i in range(14): x=-14+i*2.2+g.uniform(-.6,.6);yy=y+g.uniform(0,4);cyl(.18,2.4,mat('#7a5636',.9,key='trk'),(x,yy,1.2),seg=8);[sph(g.uniform(1.1,1.6),mat(c,.95,spec=.05,key='lf'+c),(x+g.uniform(-.7,.7),yy,2.8+j*.8),seg=8) for j,c in enumerate(('#3f8f3f','#56a848'))]
def s_train(d):
    day('');trees(16);cones([(x*1.3,y) for x in(-1.6,1.6) for y in(-2,0,2,4,6)]);m=Kai(BIB,shades=False);A=[man(i,BIB) for i in(0,1,3)]
    def fr(t):
        y=4.4-t*1.7;m.at(.28,y,0).pose('jog',t,look=(mix(0,30,ease(rng(t,1.2,1.5))),0));m.feel('happy' if t<1.2 else 'look_l')
        for i,a in enumerate(A): a.at((-.55,-.95,1.02)[i],y+(.6,-.5,.9)[i],0).pose('jog',t+.23*i+.1);a.feel(('happy',None,'grin')[i])
        cam((mix(.5,.2,t/d),y-4.6,1.35),(.02,y,1.15),27,shake=.02,t=t,f=5)
    return fr
def lie(m,x,y,k,t,face=60):
    """falls on his back: k 0 standing .. 1 down, holding his thigh"""
    X=(1,0,0);w=ease(k);m.at(x,y,face).pose('idle',.3,turn=[('Spine02',X,16*w),('LeftUpLeg',X,-62*w),('LeftLeg',X,88*w),('RightUpLeg',X,-14*w),('RightLeg',X,26*w)],look=(0,18*w),curl=.3);a=math.radians(face);m.root.rotation_euler=(math.radians(-80*w),0,a);h=m.joint('Hips');z=mix(h.z,.17,w*w);g=Vector((x-math.sin(a)*.25*w,y+math.cos(a)*.25*w,z));m.root.location+=g-h
    if w>.3:
        j=ease(rng(k,.4,1.));T=m.joint('LeftUpLeg').lerp(m.joint('LeftLeg'),.62)
        for s,o in(('L',(.09,0,0)),('R',(-.09,0,0))): m.reach(s,m.joint('LeftHand' if s=='L' else 'RightHand').lerp(T+Vector((0,0,.06))+m.root.rotation_euler.to_matrix()@Vector(o),j),(0,0,1))
    return m
def s_fall(d):
    day('');trees(16);cones([(-1.7,2),(1.7,2),(-1.7,5),(1.7,5)]);m=Kai(BIB,shades=False);A=[man(i,BIB) for i in(0,1)]
    def fr(t):
        lie(m,.1,1.2,rng(t,.08,.62),t,62);m.feel('shout')
        for i,a in enumerate(A): a.at((-.95,1.25)[i],(3.2,3.5)[i]-.4*min(t,.4),(10,-10)[i]).pose('idle',t+i,look=(0,14));a.feel('shock')
        q=ease(t/d);cam(mix((.2,-3.3,1.25),(.1,-3.0,1.2),q),mix((0,1.6,1.0),(0,1.6,.8),q),27,shake=.02,t=t,f=6)
    return fr
def s_hold(d):
    day('');trees(16);m=Kai(BIB,shades=False);A=[man(i,BIB) for i in(0,1)]
    def fr(t):
        lie(m,0,1.2,1,t,62);pk=t>.95;m.feel('shut,worry,laugh' if not pk else 'left,one,smirk' if t<1.55 else 'shut,worry,laugh');m.root.rotation_euler.x+=.03*math.sin(t*9)*(not pk);m.on(m.hr,'Head',(0,0,0))
        for i,a in enumerate(A): a.at((-.75,.85)[i],(2.7,2.9)[i],(8,-10)[i]).pose('idle',t+i,look=(0,20));a.feel('worry')
        q=ease(t/d);h=m.joint('Head');cam(mix((-.75,-2.0,1.6),(-.85,-1.2,1.4),q),mix((-.35,1.5,.72),(-.45,1.5,.62),q),27,shake=.012,t=t,f=6,focus=h)
    return fr
def s_phone(d):
    R=day('N');m=Kai({**KIT[0]});ph=brick();A=[man(1,KIT[0],number=8),man(2,KIT[0],number=6)]
    def fr(t):
        bounce(R,t,.05);y=36-t*1.05;m.at(0,y,4).pose('walk_confident' if True else 'walk',t,look=(4,-3));ear(m,ph,t);m.feel('talk' if int(t*6)%2 else 'smug')
        for i,a in enumerate(A): a.at((-1.15,1.25)[i],38.2,(-12,14)[i]).pose('idle',t+i,look=((14,-14)[i],0));a.feel(('oh','shock')[i])
        cam((mix(.5,.15,t/d),y-3.5,1.42),(0,y,1.28),28,shake=.016,t=t,f=4)
    return fr
def s_offers(d,T0=(.35,1.05,1.75)):
    lab();m=Kai(KIT[0]);ph=brick();C=[]
    for i,x in enumerate((-.66,0,.66)): c=under([box((.68,.05,.44),mat('#ffffff',.8,key='ofc'),(0,0,0),bev=.03)],0,(x,.3,(2.55,3.05,2.55)[i]));w=words3d('OFFER',.21,flat('#1f8a3b',1.),(0,-.032,0),depth=0,parent=c);k=cross(.5);k.location=(x,.10,(2.55,3.05,2.55)[i]);C.append((c,k))
    def fr(t):
        m.at(0,-.2,2).pose('idle_relaxed',t,look=(5*math.sin(t*5),-2));ear(m,ph,t);m.reach('L',m.near('Spine01',(.40+.07*math.sin(t*9),-.27,.06)),(1,.1,-.9));m.feel('talk' if int(t*6)%2 else 'smug')
        for i,(c,k) in enumerate(C): pop(c,t,.02+i*.10);pop(k,t,T0[i])
        q=ease(t/d);cam(mix((-.3,-5.2,1.75),(.2,-4.7,1.8),q),(0,0,1.92),27,shake=.01,t=t,f=9)
    return fr
def s_toy(d):
    R=day('N');m=Kai(KIT[0]);ph=brick()
    def fr(t):
        bounce(R,t,.03);m.at(-.05,30,6).pose('idle',t,look=(-8,4));p=Vector((.14,29.30,1.42));k=ease(rng(t,.28,.75));ph.scale=(1.25,)*3;ph.location=p;ph.rotation_mode='XYZ';ph.rotation_euler=(math.radians(-4),math.radians(6),math.pi*(1-k)+.12*math.sin(t*3));m.reach('L',p+Vector((.03,.075,-.15)),(.4,.1,-1));m.feel('smug' if t<.7 else 'grin');q=ease(t/d);cam(mix((.10,27.5,1.5),(.10,27.95,1.48),q),(.06,30,1.46),32,shake=.01,t=t,f=5,focus=p)
    return fr
def s_warm(d):
    R=day('N');bench(-.35,40.2,2.4);m=Kai(KIT[3]);b=boss(0);a=man(1,KIT[3],number=8)
    def fr(t):
        bounce(R,t,.05);sit(m,-.45,40.15,t,look=(mix(0,26,ease(rng(t,.2,.6))),-6));m.feel('smug' if t<1.0 else 'shock');sit(a,-1.2,40.2,t+1,look=(24,0));a.feel('happy');b.at(.62,39.35,-30).pose('idle',t,look=(-30 if t<.8 else 10,4));j=ease(rng(t,.55,.9));b.reach('L',b.joint('LeftHand').lerp(b.near('Spine01',(.52,-.42,.12)),j),(1,.1,-.7));b.feel('talk' if int(t*7)%2 else 'angry');q=ease(t/d);cam(mix((.35,35.0,1.5),(.15,35.6,1.45),q),mix((0,40,1.12),(0,40,1.15),q),27,shake=.012,t=t,f=6)
    return fr
def s_fans(d):
    R=day('N');m=Kai(KIT[3],number=14);F=[man(i,k,number=None) for i,k in((0,KIT[0]),(2,KIT[0]),(3,KIT[0]))];g=mat('#d8dce2',.35,1,key='ral');[cyl(.03,6,g,(0,42.0,z),(0,90,0)) for z in(1.02,.6)];[cyl(.03,1.05,g,(x,42.0,.52)) for x in(-2,-1,0,1,2)]
    def fr(t):
        bounce(R,t,.15,2.4)
        for i,f in enumerate(F): f.at((.05,.52,1.0)[i],42.45,(-34,-34,-30)[i]).pose('idle',t+i,lean=8);f.reach('R',f.near('Head',(-.24,-.30,.12+.07*math.sin(t*11+i*2))),(-1,0,-.6));f.feel('shout')
        m.at(-.52,40.9,74).pose('idle',t*1.4,lean=6);m.reach('R',m.near('Spine01',(-.18,-.52,.22+.05*math.sin(t*13))),(-1,.2,-.5));m.reach('L',m.near('Spine01',(.42,-.24,.16+.05*math.sin(t*12))),(1,.2,-.6));m.feel('shout');q=ease(t/d);cam(mix((.35,36.9,1.5),(.1,37.4,1.5),q),(.06,41.6,1.28),27,shake=.025,t=t*1.5,f=7)
    return fr
def s_red(d):
    R=day('N');m=Kai(KIT[3]);r=refman();c=box((.10,.008,.145),mat('#ff1f2a',.5,glow=.45,key='redc'),(0,0,0))
    def fr(t):
        bounce(R,t,.10);r.at(.46,30.2,-22).pose('idle',t,look=(18,0));j=ease(rng(t,.02,.24));r.reach('R',r.joint('RightHand').lerp(r.near('Head',(-.14,-.16,.40)),j),(-1,-.1,-.2));c.location=r.joint('RightHand')+Vector((-.01,-.05,.13));c.rotation_euler=(0,.12,.1);r.feel('angry');m.at(-.46,30,18).pose('idle',t,look=(-14,-6));m.feel('shock' if t<.35 else 'grin');q=ease(t/d);cam(mix((.15,26.3,1.5),(0,27.0,1.55),q),(0,30,1.42),28,shake=.012,t=t,f=5)
    return fr
def s_off(d):
    R=day('N');m=Kai(KIT[3]);r=refman();c=box((.10,.008,.145),mat('#ff1f2a',.5,glow=.45,key='redc'),(0,0,0));b=boss(0)
    def fr(t):
        bounce(R,t,.08);y=34-t*.95;m.at(0,y,2).pose('walk_confident',t,look=(0,-3));m.reach('L',m.near('Head',(.40,-.16,.04+.04*math.sin(t*9))),(1,0,-.8)) if t>.7 else None;m.feel('grin');r.at(-1.15,36.4,10).pose('idle',t);r.reach('R',r.near('Head',(-.14,-.16,.40)),(-1,-.1,-.2));c.location=r.joint('RightHand')+Vector((-.01,-.05,.13));r.feel('angry');b.at(1.3,36.8,-10).pose('idle',t);[b.reach(s,b.near('Head',(q*.17,-.04,.15)),(q*1.,-.1,-.4)) for s,q in(('L',1),('R',-1))];b.feel('shock');q=ease(t/d);cam((mix(.35,.05,q),y-mix(3.4,2.9,q),1.45),(0,y,1.25),28,shake=.014,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#7fb6ff','#1450c8',.85);cyc('#1f62e0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),230,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),180,'#fff0c8',1.4,shadow=False);m=Kai(KIT[0]);ph=brick();m.at(0,0,4).pose('idle_relaxed',.4,look=(4,-2));m.feel('grin');ear(m,ph,0);m.reach('L',m.near('Spine01',(.36,-.30,.10)),(1,.1,-.9));m.feel('grin');ph.location+=Vector((.0,-.055,-.10));cam((.05,-2.85,1.42),(.0,0,1.54),36,f=6,focus=(0,-.1,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('hook',s_hook,0),('never',s_never,w('l1','And')-.06),('miss',s_miss,s('l2')-.12),('clubs',s_clubs,s('l3')-.12),('unfit',s_unfit,w('l3','he',1)-.1),('train',s_train,s('l4')-.12),('fall',s_fall,w('l4','he')-.05),('hold',s_hold,w('l4','and')-.02),('phone',s_phone,s('l5')-.12),('offers',s_offers,w('l5','turning')-.08),('toy',s_toy,s('l6')-.12),('warm',s_warm,s('l7')-.12),('fans',s_fans,s('l8')-.12),('red',s_red,w('l8','sent')-.12),('off',s_off,w('l8','before')+.0)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
