# 028 · 149-0, all own goals (Madagascar, 31 October 2002). Facts in e028_149.json.
from sets import *
NAV=dict(shirt='#1d2f73',trim='#ffffff',shorts='#1d2f73',socks='#1d2f73',boots='#f4f4f2',ink='#ffffff')
GRN=dict(shirt='#28a55a',trim='#ffffff',shorts='#ffffff',socks='#28a55a',boots='#17181b',ink='#ffffff')
KEP=dict(shirt='#f5cf1d',trim='#17181b',shorts='#17181b',socks='#f5cf1d',boots='#17181b',long=True,gloves='#f4f4f4',number=1)
REF=dict(shirt='#1c1d24',trim='#f2f2f2',shorts='#1c1d24',socks='#1c1d24',boots='#17181b',chest=None)
P_=[('toon-p3','#6b4029','#15100e'),('toon-p1','#8f5a3a','#17110f'),('toon-d1','#7a4a2e','#120e0c'),('toon-p6','#8a5636','#17110f'),('toon-d2','#6b4029','#15100e'),('toon-p5','#a9714a','#1b1310')]
_M=Man
class Man(_M):
    """the idle move looks to his left: straighten the head"""
    def pose(s,c,t,**k):
        if c=='idle': l=k.get('look',(0,0));k['look']=(l[0]-30,l[1])
        return super().pose(c,t,**k)
def man(i,kit,n=None): b,s,h=P_[i%6];return Man(b,skin=s,hair=h,**{**kit,**({'number':n} if n else {})})
def day(st='N'):
    sky('#d8f3ff','#2f9be8',.95);light('SUN',(-5,-14,9),(0,0,0),2.9,'#fff3d6',angle=.05);light('SUN',(6,14,9),(0,0,0),2.0,'#fff3e2',angle=.05,shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=6,crowd=('crowd_mixed_0','crowd_blue_0','crowd_green_0','crowd_mixed_1'),roof=False,board='#1b6e8f')
    return R
def spin(b,p,t,w=12): b.at(p,(1,.15,0,t*w));return b
def XZ(m): a=m.root.rotation_euler.z;return m.joint('Head'),Vector((math.cos(a),math.sin(a),0)),Vector((math.sin(a),-math.cos(a),0)),Vector((0,0,1))
def hand(m,sd,x,f,z,ex=.8):
    """a hand x to his side, f in front, z above his head joint"""
    h,X,F,Z=XZ(m);g=1 if sd=='L' else -1;m.reach(sd,h+X*g*x+F*f+Z*z,X*g*ex-Z)
def arms(m,z=.5,x=.40): hand(m,'L',x,.05,z);hand(m,'R',x,.05,z)
def shrug(m): hand(m,'L',.42,.28,-.32);hand(m,'R',.42,.28,-.32)
def heap(y=52.5,side=1,top=1.15,full=1.,r=.125,seed=4):
    """a goal full of balls"""
    b=Ball('ball_classic',r=r).o;b.location=(0,y+side*1.5,-3);g=random.Random(seed);st=r*1.75
    for i in range(int(7.1/st)):
        for j in range(int(2.0/st)):
            x=-3.5+i*st+g.uniform(-.03,.03);d=.05+j*st+(st/2 if i%2 else 0);h=(top*min(1,.12+d/1.35)*(.8+.2*math.sin(x*1.7+1))*full)
            for k in range(2):
                z=h-k*r*1.7
                if z<r*.6: z=r if k==0 else None
                if z is None or d>.95+(2.44-z)/2.44*1.0: continue
                o=b.copy();kib.S.collection.objects.link(o);o.location=(x,y+side*d,z+g.uniform(-.03,.03));o.rotation_quaternion=Quaternion((g.random(),g.random(),g.random(),g.random())).normalized()
def nums(L,size,loc,c='#ffe14a',edge='#5b4300',face=0): return [title3d(str(n),size,loc,c,edge,.2,rot=(90,0,face)) for n in L]
def count(O,t,T_):
    """shows the number whose time has come; each one jumps in"""
    k=max([i for i,a in enumerate(T_) if t>=a] or [-1])
    for i,o in enumerate(O): show(o,i==k);(pop(o,t,T_[i],.14) if i==k else None)
def board(loc,s=1.):
    r=D.objects.new('bd',None);kib.S.collection.objects.link(r);r.location=loc;r.scale=(s,)*3;wd=mat(tex=tx('wood'),uvscale=(1.4,.8),rough=.8,key='sbw');box((6.2,.3,3.2),wd,(0,.2,0),bev=.05,parent=r);box((5.8,.1,2.8),mat('#1d2a24',.8,key='sbd'),(0,.03,0),parent=r);[box((.28,.28,6),wd,(q*2.6,.3,-3.6),parent=r) for q in(-1,1)];return r
def s_board(d):
    R=day();L=[0,4,11,23,37,52,66,79,93,108,121,134,149];r=board((0,30,3.45),.62);O=[words3d(f'{n} - 0',2.0,flat('#ffe14a' if n==149 else '#ffffff',1.05),(0,-.08,0),depth=0,parent=r) for n in L];a=man(0,NAV,9);b=man(5,GRN,7)
    def fr(t):
        bounce(R,t,.05);k=min(len(L)-1,int(rng(t,.0,1.0)*(len(L)-1)+.001));[show(o,i==k) for i,o in enumerate(O)];a.at(-.52,28.6,8).pose('idle',t);hand(a,'L',.12,.30,-.36);hand(a,'R',.12,.34,-.30);a.feel('smug');b.at(.55,28.7,-8).pose('idle',t+.6,look=(0,-6));shrug(b);b.feel('shock')
        q=ease(t/d);cam(mix((-.35,23.4,1.5),(.1,24.2,1.6),q),(0,29.4,2.05),27,f=8,shake=.012+.03*(1-rng(t,.9,1.2)),t=t*2,focus=(0,29,1.6))
    return fr
def s_balls(d):
    R=day();goal(52.5,1);heap(top=1.35);k=man(3,KEP)
    def fr(t): bounce(R,t,.05);k.at(.05,52.75,0,-.42).pose('idle',t,look=(0,0));shrug(k);k.feel('worry' if t<.6 else 'oh');q=ease(t/d);cam(mix((.7,47.4,1.75),(.3,48.4,1.6),q),(.0,52.6,1.12),28,f=6,shake=.012,t=t)
    return fr
def net_in(b,n,t,c,hit,a,h):
    """the ball from a at time c into the net at h at time hit"""
    a,h=Vector(a),Vector(h);w=t-hit
    if t<c: p=a.copy()
    elif w<0: p=a.lerp(h,rng(t,c,hit))
    else: p=Vector((h.x,h.y,max(.13,h.z-2.2*max(0,w-.12)**2)))
    k=0 if w<0 else .55*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.6)
    if n: n.at(h.x,p.z if w>0 else 1.2,k);p.y+=max(0,k*.9-.05)*n.q
    spin(b,p,min(t,hit),15)
def s_own(d):
    R=day('S');goal(52.5,1,back=False);n=SoftNet();a=man(0,NAV,9);k=man(3,KEP);b=Ball('ball_classic');W_=[man(1,GRN,10),man(5,GRN,7)]
    def fr(t):
        c=.40;bounce(R,t,.05);a.at(-.45,46.4,180).pose('mocap_kick_l',1.40+t-c,loop=False);a.feel('angry');k.at(1.0,51.2,168).pose('idle',t);hand(k,'R',.5,.15,-.35);k.feel('smug');net_in(b,n,t,c,.74,(-.42,48.65,.11),(-.12,54.3,1.05))
        for i,m in enumerate(W_): m.at((-1.7,.75)[i],(44.6,44.0)[i],180).pose('idle',t+i);shrug(m);m.feel('shock')
        cam(mix((.3,58.2,1.5),(.1,57.6,1.55),ease(t/d)),(.12,50,1.25),31,shake=.012+(.03*math.exp(-(t-.74)*5) if t>.74 else 0),t=t,f=6,focus=(0,51,1.2))
    return fr
def s_angry(d):
    R=day();r=Man('toon-p6',skin='#a9714a',hair='#1b1310',**REF);A=[man(0,NAV,9),man(1,NAV,4),man(4,NAV,6)]
    def fr(t):
        bounce(R,t,.05);r.at(0,10,0).pose('idle',t,look=(18*math.sin(t*4),0));r.feel('worry' if t<1. else 'flat');shrug(r)
        for i,m in enumerate(A): f=(62,-62,0)[i];x=(-.74,.74,.42)[i];y=(9.55,9.55,11.0)[i];m.at(x+.05*math.sin(t*9+i),y,f+(0,0,-16)[i]).pose('idle',t*1.5+i,look=((-14,14,0)[i],6),lean=8);j=.07*math.sin(t*11+i*2);hand(m,('R','L','L')[i],.22,.42,.05+j);hand(m,('L','R','R')[i],.34,.30,-.25-j);m.feel('shout' if int(t*5+i)%3 else 'angry')
        q=ease(t/d);cam(mix((-.5,5.2,1.6),(.25,5.7,1.6),q),(0,10,1.36),29,shake=.02,t=t*1.5,f=5)
    return fr
def s_kickoff(d):
    R=day('S');A=[man(0,NAV,9),man(1,NAV,10)];b=Ball('ball_classic');W_=[man(5,GRN,7),man(2,GRN,8)];w=.88
    def fr(t):
        bounce(R,t,.05);k=ease(rng(t,w,w+.30));u=max(0,t-w-.2)
        for i,m in enumerate(A): m.at((-.55,.55)[i],.15+2.6*u,180*k+(0 if k>0 else 0)).pose('idle' if t<w+.2 else 'run',t+i*.3);m.feel('angry')
        spin(b,(mix(.42,-.25,ease(rng(t,.2,.6))),mix(-.55,.9,ease(rng(t,w-.1,w+.35)))+3.0*u,.11),t,8)
        for i,m in enumerate(W_): m.at((-1.15,1.2)[i],-3.6,180).pose('idle',t+i);m.feel('oh')
        q=ease(t/d);cam(mix((.5,6.2,1.35),(.2,6.8,1.5),q),(0,0,1.15),27,shake=.015,t=t,f=6) if False else cam(mix((.5,-5.2,1.3),(.15,-4.8,1.5),q),(0,.4,1.2),27,shake=.015,t=t,f=6,focus=(0,.2,1.3))
        [m.see(False) for m in W_]
    return fr
def front(d,L,T_,n0,cut=0,seed=4,who=(0,9)):
    """from the front: shot after shot into their own net, the number jumps"""
    R=day();goal(52.5,1,back=False);n=SoftNet();heap(top=1.2,full=n0,seed=seed) if n0 else None;O=nums(L,3.,(0,56.0,4.7));k=man(3,KEP);a=man(who[0],NAV,who[1]);B=[Ball('ball_classic') for _ in T_]
    def fr(t):
        bounce(R,t,.05);count(O,t,T_);k.at(1.75,51.5,-24).pose('idle',t);hand(k,'R',.5,.1,-.30);k.feel('smug');j=max([i for i,h in enumerate(T_) if t>=h-.42] or [0]);c=T_[j]-.26;x=(-.5,.35,-.1,.5)[(j+cut)%4];a.at(x,43.3,180).pose('mocap_kick_l',1.40+(t-c),loop=False)
        for i,b in enumerate(B): xi=(-.5,.35,-.1,.5)[(i+cut)%4];net_in(b,n if i==j else None,t,T_[i]-.26,T_[i],(xi+.02,45.55,.11),((-1.6,.9,-.4,1.7)[(i+cut)%4],54.2,(1.2,1.5,.9,1.3)[i%4]));b.o.hide_render=t<T_[i]-.42 and i>0
        w=t-T_[j];q=ease(t/d);cam(mix((-1.2+cut*.7,38.6,1.7),(-.7+cut*.4,39.3,1.8),q),(.05,50,2.35),31,shake=.012+(.03*math.exp(-w*6) if w>0 else 0),t=t,f=8,focus=(0,48,1.5))
    return fr
def s_score(d): return front(d,[1],[.42],0)
def s_again(d): return front(d,[2,3],[.40,1.0],0,1,who=(1,10))
def s_again2(d): return front(d,[38,71,96],[.22,.50,.78],.8,2,who=(2,4))
def s_watch(d):
    R=day();r=Man('toon-p6',skin='#a9714a',hair='#1b1310',**REF);T=title3d('36 SECONDS',.42,(0,40.6,2.42),'#ffe14a','#5b4300',.1);w=cyl(.036,.018,mat('#f4f4f2',.3,key='wf'),(0,0,0));st=cyl(.044,.03,mat('#17181b',.5,key='ws'),(0,0,0));g=random.Random(5);b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.05);r.at(0,40,0).pose('idle',t,look=(6,mix(4,24,ease(rng(t,.05,.35)))));h,X,F,Z=XZ(r);r.reach('L',h+X*.05+F*.36-Z*.24,X-Z*.4);r.grip((.9,.4));p=r.joint('LeftHand').lerp(r.joint('LeftForeArm'),.18);st.location=p+Vector((0,-.02,.028));w.location=p+Vector((0,-.03,.040));st.rotation_euler=w.rotation_euler=(math.radians(35),0,0);r.feel('think' if t<.9 else 'worry');pop(T,t,.42);x=(t*1.1)%1.;spin(b,arc((-3.2,46,1.),(3.4,46.5,1.2),1.5,x),t);q=ease(t/d);cam(mix((-.35,36.9,1.72),(.1,37.3,1.66),q),(0,40,1.66),31,shake=.01,t=t,f=5)
    return fr
def mug():
    r=D.objects.new('mug',None);kib.S.collection.objects.link(r);m=mat('#fbfbf7',.3,key='mug');cyl(.042,.10,m,(0,0,0),parent=r);cyl(.036,.004,mat('#8a4f22',.4,key='tea'),(0,0,.051),parent=r);o=tube([(.04+.028*math.sin(a/8*3.1416),0,.03-.06*a/8) for a in range(9)],.007,m);o.parent=r;return r
def sitter(m,x,y,f,t): m.at(x,y,f,-.02).pose('seated_idle',t)
def seat(x,y,c='#e8e2d2'): box((.46,.40,.40),mat(c,.8,key='seat'+c),(x,y+.06,.20),bev=.03)
def s_other(d):
    R=day();A=[man(5,GRN,7),man(1,GRN,10),man(2,GRN,4)];X=(-.70,0,.70);[seat(x,20) for x in X];c=mug()
    def fr(t):
        bounce(R,t,.05)
        for i,m in enumerate(A): sitter(m,X[i],20,(-6,0,6)[i],t+i);m.feel(('flat','think','blink' if int(t*2)%2 else 'flat')[i])
        h,H,F,Z=XZ(A[1]);k=ease(rng(t,.4,.8));A[1].reach('R',h-H*.09+F*mix(.36,.28,k)-Z*mix(.32,.19,k),-H-Z);p=A[1].joint('RightHand');c.location=p+Vector((.045,-.055,.075));hand(A[0],'R',.02,.17,-.17);q=ease(t/d);cam(mix((-.5,15.1,1.25),(.1,15.6,1.2),q),(0,20,.98),27,shake=.01,t=t,f=6)
    return fr
def s_tea(d):
    R=day();m=man(1,GRN,10);seat(0,20);c=mug();n=man(5,GRN,7);seat(.75,20.7)
    def fr(t): bounce(R,t,.05);sitter(m,0,20,0,t);h,H,F,Z=XZ(m);m.reach('R',h-H*.10+F*.28-Z*.19,-H-Z);c.location=m.joint('RightHand')+Vector((.05,-.05,.07));m.feel('look_l' if t<.35 else 'look_r');sitter(n,.75,20.7,-8,t+1);n.feel('flat');q=t/d;cam(mix((-.2,17.7,1.3),(-.12,17.95,1.28),q),(.10,20,1.18),31,shake=.008,t=t,f=3)
    return fr
def s_fans(d):
    R=day();F_=[Man(b,skin=s,hair=h,shirt=c,trim=c,shorts='#2b3550',socks='#ffffff',boots='#e9e9e9',chest=None) for (b,s,h),c in zip((P_[0],P_[1],P_[5],P_[2]),('#e2574c','#f2a81d','#8a4bc2','#2aa6b8'))];K=[(box((.20,.006,.10),flat('#fff6d8',1.),(0,0,0)),box((.05,.008,.10),flat('#e2574c',1.),(0,0,0))) for _ in F_];w=mat('#1b6e8f',.6,key='wl');box((9,.2,1.0),w,(0,29.2,.5));words3d('KNOWITBALL',.55,flat('#ffffff',1.),(0,29.08,.55),depth=0);box((9,3,.5),mat('#8d8a84',.9,key='cc'),(0,31,.25))
    def fr(t):
        bounce(R,t,.12,2.)
        for i,m in enumerate(F_): s=math.sin(t*10+i*1.9);m.at((-.78,.0,.78,.40)[i],(29.95,29.8,29.95,31.0)[i],(10,0,-10,0)[i],(.5,.5,.5,.85)[i]+.05*abs(s)).pose('idle',t*1.4+i);hand(m,'R',.30+.07*s,.20,.36);hand(m,'L',.28,.34,-.22-.05*s);m.feel('shout' if int(t*5+i)%3 else 'angry');p=m.joint('RightHand')+Vector((0,-.05,.14));[(setattr(o,'location',p+Vector((e,0,0))),setattr(o,'rotation_euler',(0,.3*s,0))) for o,e in zip(K[i],(0,.075))]
        q=ease(t/d);cam(mix((-.5,25.0,1.7),(.2,25.6,1.75),q),(0,29.8,1.78),28,shake=.02,t=t*1.5,f=6)
    return fr
def s_world(d):
    lab();e=earth((0,.6,1.02),.98);O=title3d('149 - 0',.95,(0,.2,2.62),'#ffe14a','#5b4300',.14);a=man(0,NAV,9)
    def fr(t): e.rotation_euler=(.35,.2,1.2+t*.7);pop(O,t,.12);a.at(.05,-1.0,0).pose('idle',t);hand(a,'L',.10,.30,-.36);hand(a,'R',.10,.34,-.30);a.feel('smug');q=ease(t/d);cam(mix((-.5,-5.6,1.65),(.15,-5.0,1.65),q),(0,0,1.55),28,shake=.008,t=t,f=9)
    return fr
def s_won(d):
    R=day();goal(52.5,1);heap(top=1.5);A=[man(1,GRN,10),man(5,GRN,7)];X=(-.36,.44);[seat(x,47) for x in X];c=mug();O=title3d('WE WON?',.42,(0,48.2,2.35),'#ffffff','#0b2f4a',.1)
    def fr(t):
        bounce(R,t,.08);k=ease(rng(t,.3,.7))
        for i,m in enumerate(A): sitter(m,X[i],47,(5,-5)[i],t+i)
        h,H,F,Z=XZ(A[0]);A[0].reach('R',h-H*mix(.10,.26,k)+F*.32-Z*mix(.14,-.02,k),-H-Z);c.location=A[0].joint('RightHand')+Vector((.045,-.05,.075));A[0].feel('smug' if t<.5 else 'grin');shrug(A[1]);A[1].feel('oh' if t<.9 else 'happy');pop(O,t,.45);q=ease(t/d);cam(mix((.35,42.3,1.35),(.05,43.0,1.35),q),(.03,47,1.10),29,shake=.01,t=t,f=6)
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffd98a','#f29a1d',.85);cyc('#f5a11c');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#ffeccc',1.4,shadow=False);a=man(0,NAV,9);b=man(5,GRN,7);g=random.Random(3);a.at(-.32,-.2,8).pose('idle',.3,look=(-4,2));a.feel('smug');hand(a,'L',.17,.32,-.46);hand(a,'R',.17,.32,-.46);b.at(.42,.35,-12).pose('idle',.6,look=(-10,0));shrug(b);b.feel('shock');H,X,F,Z=XZ(a);Ball('ball_classic',r=.14).at(H+F*.42-Z*.42,(.3,.2,1,.8));cam((.05,-3.3,1.46),(.05,0,1.60),36,f=6,focus=(-.2,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('board',s_board,0),('balls',s_balls,w('l1','goals')-.06),('own',s_own,w('l1','All')-.08),('angry',s_angry,s('l2')-.10),('kickoff',s_kickoff,s('l3')-.10),('score',s_score,w('l3','and')-.10),('again',s_again,s('l4')-.10),('again2',s_again2,w('l4','And')-.08),('watch',s_watch,s('l5')-.10),('other',s_other,s('l6')-.10),('tea',s_tea,w('l6','and')-.06),('fans',s_fans,s('l7')-.08),('world',s_world,s('l8')-.12),('won',s_won,w('l8','in')-.06)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
