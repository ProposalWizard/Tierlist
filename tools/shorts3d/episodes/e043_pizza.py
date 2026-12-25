# 043 · The pizza mystery (the tunnel, October 2004). Words in e043_pizza.json.
from sets import *
RED=dict(shirt='#d0202c',trim='#ffffff',shorts='#f4f4f2',socks='#17181b',boots='#17181b',ink='#ffffff')
NAV=dict(shirt='#22336f',trim='#ffcf3a',shorts='#22336f',socks='#22336f',boots='#f4f4f2',ink='#ffcf3a',chest_ink='#ffcf3a')
P_=[('toon-p6','#e8b78f','#2a1a12'),('toon-p1','#8f5a3a','#17110f'),('toon-p3','#f0c6a0','#5b3a1f'),('toon-d1','#6b4029','#15100e'),('toon-p2','#eab892','#7a4a24'),('toon-d3','#a9714a','#1b1310')]
def man(i,kit,n): b,s,h=P_[i%6];return Man(b,skin=s,hair=h,**{**kit,'number':n})
def boss(): return Man('toon-mgr',skin='#eec3a4',hair='#b9bcc2',suit='#1c2333')
def kid(): return Man('toon-p5',scale=.95,skin='#efc19a',hair='#2b1a12',**{**NAV,'number':15})
def slice_(s=1.):
    """a slice of pizza lying flat, the tip towards -y"""
    r=D.objects.new('pz',None);kib.S.collection.objects.link(r);cr=mat('#c98238',.8,key='pzc');ch=mat('#ffc53d',.45,spec=.5,glow=.12,key='pzy');to=mat('#d8341c',.5,spec=.4,key='pzt');pe=mat('#a81f16',.5,spec=.5,key='pzp');gr=mat('#3f8f3a',.7,key='pzg')
    def tri(w,l,z0,z1,m,y=.13):
        P=[(-w,y),(0,y-l),(w,y)];v=[(a,b,z1) for a,b in P]+[(a,b,z0) for a,b in P];obj(mesh(v,[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)]),m,parent=r)
    tri(.118,.30,0,.012,cr);tri(.112,.285,.012,.019,to,.128);tri(.104,.262,.019,.026,ch,.124)
    for x,l in((-.045,.05),(.02,.075),(.05,.035)): sph(.014,ch,(x,.0-l*.6+.02,.006),(.8,.8,1.6),8,r)
    c=tube([(-.118+.236*k/8,.128+.014*math.sin(k/8*3.1416),.018) for k in range(9)],.024,cr);c.parent=r
    for x,y in((-.045,.07),(.045,.06),(.0,-.03)): cyl(.030,.010,pe,(x,y,.030),seg=18,parent=r)
    for x,y,a in((.0,.085,30),(-.02,.02,100),(.028,.0,60)): box((.030,.011,.006),gr,(x,y,.030),(0,0,a),parent=r)
    r.scale=(s,)*3;return r
def stain(s=1.):
    """a cartoon tomato mark"""
    r=D.objects.new('st',None);kib.S.collection.objects.link(r);m=mat('#e2391d',.4,spec=.5,glow=.12,key='stn');y=mat('#ffc53d',.4,glow=.12,key='sty')
    for x,z,q in((0,0,.070),(.065,.03,.036),(-.06,.04,.032),(.03,-.07,.036),(-.045,-.055,.028),(.095,-.03,.015),(-.095,-.01,.016),(.02,.092,.017)): sph(q,m,(x,0,z),(1,.22,1),14,r)
    for x,z,q in((.01,.015,.026),(-.03,-.025,.016)): sph(q,y,(x,-.012,z),(1,.3,1),10,r)
    r.scale=(s,)*3;return r
def tunnel(back=7.,door=True):
    kib.FOG[0]=None;sky('#fff0dc',strength=.55);light('AREA',(-.9,-3.6,2.6),(0,.4,1.2),95,'#fff3df',1.6);light('SUN',(4,-6,5),(0,0,0),1.2,'#ffe8cc',shadow=False);light('SUN',(-3,7,5),(0,0,0),.9,'#cfe0ff',shadow=False)
    W2=1.9;cr=mat('#f1e7d3',.9,key='wal');rd=mat('#a81e2a',.7,key='wrd');box((2*W2+.4,back+8,.1),mat('#59616e',.7,spec=.3,key='flo'),(0,back/2-4,-.05));box((2*W2+.4,back+8,.1),mat('#d9d3c6',.95,key='cei'),(0,back/2-4,3.05))
    for q in(-1,1): box((.1,back+8,1.95),cr,(q*(W2+.05),back/2-4,2.05));box((.12,back+8,1.08),rd,(q*(W2+.05),back/2-4,.54));box((.16,back+8,.07),mat('#ffffff',.6,key='ral'),(q*(W2+.05),back/2-4,1.10))
    for i in range(5): box((1.1,.28,.04),flat('#fffbea',1.5),(0,-1.6+i*2.1,2.98))
    box((2*W2,.1,3),cr,(0,back,1.5));box((2*W2,.12,1.08),rd,(0,back-.01,.54))
    if door: box((1.5,.1,2.2),mat('#2b3442',.6,key='dor'),(0,back-.04,1.1));box((.03,.12,2.2),mat('#8f98a8',.5,key='dor2'),(0,back-.06,1.1));words3d('KNOWITBALL',.34,flat('#ffffff',1.),(0,back-.08,2.52),depth=0)
def hand(m,sd,p,k=1.,pole=None): g=1 if sd=='L' else -1;return m.reach(sd,m.joint('LeftHand' if g>0 else 'RightHand').lerp(Vector(p),k),pole or (g*1.,.2,-.6))
def scrum(A,B,t,live=1.,push=1.):
    """two rows shoving each other, reds on the left. t stands still when everybody freezes"""
    for s_,G in((1,A),(-1,B)):
        for i,m in enumerate(G):
            x=(.40,.86,.52)[i]+.05*math.sin(t*7+i*2)*s_*live;y=(0,.55,1.35)[i];m.at(-s_*x,y,s_*(52,58,40)[i]).pose('ready_shuffle' if i else 'idle',t+i*.4+(.2 if s_<0 else 0),look=(0 if i else -16,0),lean=8)
    for i,(a,b) in enumerate(zip(A,B)):
        p=.05*math.sin(t*8+i)
        hand(a,'R',b.near('Spine01',(.10,-.17,.08+p)));hand(b,'L',a.near('Spine01',(-.10,-.17,.08-p)))
        if i==0: hand(a,'L',a.near('Head',(.38,-.24,.16+p*2)));hand(b,'R',b.near('Head',(-.38,-.24,.12-p*2)))
def loose(o,p,t,tilt=62,w=4.,a0=0.): o.location=p;o.rotation_mode='QUATERNION';o.rotation_quaternion=Quaternion((1,0,0),math.radians(tilt))@Quaternion((0,0,1),a0+t*w)@Quaternion((1,.3,0),.22*math.sin(t*3))
# ------------------------------------------------------------------ shots
def s_slice(d):
    tunnel();m=boss();z=slice_(1.15);W_=[man(0,RED,4)]
    def fr(t):
        m.at(-.24,.2,4).pose('idle',t*.5,look=(-16,0));m.feel('angry' if t<.9 else 'oh');W_[0].at(.95,2.2,-20).pose('idle_talk',t*.5);W_[0].feel('shout');q=t/d;loose(z,mix((.15,-2.40,1.23),(.10,-1.55,1.25),q),t,58,2.6,.4);cam(mix((.02,-3.75,1.50),(.0,-3.05,1.52),q),mix((-.02,0,1.40),(-.02,0,1.46),q),28,shake=.008,t=t,f=8,focus=(.1,-1.6,1.5))
    return fr
def s_boss(d):
    tunnel();m=boss();z=slice_(1.25);W_=[man(1,NAV,4),man(0,RED,5)]
    def fr(t):
        k=ease(rng(t,1.1,1.5));m.at(0,0,mix(-16,-6,k)).pose('idle_talk' if t<1.1 else 'idle',t*.7,look=(mix(-6,6,k),0));m.feel('angry' if t<1.15 else 'shock')
        for i,w in enumerate(W_): w.at((-.95,.95)[i],(1.5,2.0)[i],(24,-24)[i]).pose('idle_talk',t*.7+i);w.feel(('angry','shout')[i])
        q=ease(t/d);loose(z,mix((.34,-1.55,1.40),(.05,-.72,1.27),t/d),t,50,3.4);cam(mix((-.55,-2.75,1.45),(-.30,-2.15,1.58),q),mix((.04,0,1.45),(.06,0,1.52),q),30,shake=.008,t=t,f=5,focus=(0,-.1,1.55))
    return fr
def s_won(d):
    sky('#bfe0ff','#2f7fd6',.95);light('SUN',(-5,-13,8),(0,0,0),3.0,'#fff0d0',angle=.05);light('SUN',(9,8,8),(0,0,0),.9,'#cfe4ff',shadow=False);pitch('pitch');R=terrace(-14,14,46.,9,crowd=('crowd_red_0','crowd_red_1','crowd_mixed_0'),z0=1.,c='#5d6675',each=14.);box((30,.12,.95),mat('#a81e2a',.5,glow=.2,key='brd'),(0,45.2,.48));box((30,.13,.16),mat('#ffffff',.5,glow=.2,key='brd2'),(0,45.19,.86));A=[man(0,RED,8),man(4,RED,10),man(3,RED,5)];B=[man(1,NAV,14),man(2,NAV,3)]
    def fr(t):
        bounce(R,t,.2,2.4)
        for i,m in enumerate(A): m.at((-.72,.02,.74)[i],(.3,0,.35)[i]+40,(12,0,-12)[i],.10*abs(math.sin(t*6+i))).pose('idle',t+i,look=(-16,-4),curl=1.);[hand(m,sd,m.near('Head',(g*(.34+.04*math.sin(t*7+i)),-.10,.36+.05*math.sin(t*9+i)))) for sd,g in(('L',1),('R',-1))];m.feel(('laugh','shout','grin')[i])
        for i,m in enumerate(B): m.at((-1.25,1.28)[i],42.4+.3*i,(150,-160)[i]).pose('slump_walk',t+i,inplace=True)
        q=ease(t/d);cam(mix((.5,35.4,.95),(.1,36.2,1.25),q),mix((0,40,1.22),(0,40,1.36),q),27,shake=.012,t=t,f=6)
    return fr
def s_49(d):
    lab();N=[title3d(str(i),2.5,(0,0,2.05),'#ffe14a','#5b4300',.26) for i in(7,18,29,38,45,49)];u=title3d('UNBEATEN',.62,(0,-.1,3.62),'#ffffff','#0b2f4a',.09);m=man(1,NAV,14)
    def fr(t):
        k=min(5,int(t/.085));[show(o,i==k) for i,o in enumerate(N)];w=max(0,t-1.55);fall=min(1.45,2.6*w*w);o=N[k];o.rotation_euler=(-fall,0,0);o.location=(0,.0,2.05-min(1.0,1.2*w*w*1.3));o.scale=(1+.25*math.exp(-abs(t-.45)*9),)*3;pop(u,t,.5);u.rotation_euler=(0,math.radians(-22*ease(rng(t,1.55,1.75))),0);u.location=(0,-.1,3.62-.25*ease(rng(t,1.55,1.8)));m.at(0,-1.1,0).pose('idle' if t<1.6 else 'dejected',t if t<1.6 else 1.+(t-1.6),look=(-16,0) if t<1.6 else (0,0));m.feel('smug' if t<1.6 else 'worry');q=ease(t/d);cam(mix((-.6,-7.0,2.1),(.4,-6.2,2.0),q),(0,0,2.05),26,f=9)
    return fr
def s_push(d):
    tunnel();A=[man(0,RED,8),man(4,RED,10),man(3,RED,5)];B=[man(1,NAV,14),man(2,NAV,3),man(5,NAV,9)]
    def fr(t):
        scrum(A,B,t);[m.feel(('shout','angry','shout')[i]) for G in(A,B) for i,m in enumerate(G)];q=ease(t/d);cam(mix((-.35,-4.5,1.85),(.15,-3.7,1.65),q),mix((0,.2,1.12),(0,.2,1.25),q),25,shake=.03,t=t*1.6,f=7)
    return fr
def s_faces(d):
    tunnel();a=man(2,RED,16);b=man(1,NAV,14);W_=[man(4,RED,10),man(5,NAV,9)]
    def fr(t):
        j=.03*math.sin(t*9);a.at(-.29+j,0,58).pose('idle_talk',t,lean=7);b.at(.29+j,.04,-58).pose('idle',t,look=(-16,0),lean=7);hand(a,'R',b.near('Spine01',(.10,-.17,.10)));hand(b,'L',a.near('Spine01',(-.10,-.17,.06)));u=.05*math.sin(t*10);hand(b,'R',b.near('Head',(-.36,-.30,.05+u)));a.feel('shout' if int(t*4)%2==0 else 'angry');b.feel('angry' if int(t*4)%2==0 else 'shout')
        for i,w in enumerate(W_): w.at((-.85,.85)[i],1.1,(40,-40)[i]).pose('ready_shuffle',t+i);w.feel('shout')
        q=ease(t/d);cam(mix((.12,-2.7,1.45),(-.05,-2.15,1.55),q),mix((0,0,1.36),(0,0,1.47),q),29,shake=.02,t=t*1.5,f=5,focus=(0,-.05,1.5))
    return fr
def s_hand(d):
    tunnel();a=man(2,NAV,99);z=slice_(1.25);W_=[man(0,RED,8),man(3,RED,5)];tb=mat('#fbf7ee',.85,key='clo')
    def fr(t):
        k=ease(rng(t,.36,.54));a.at(-.78,-1.0,150).pose('idle',t*.5);H=Vector(mix((-.22,-1.12,1.38),(-.04,-.74,1.64),k));a.reach('L',H,(-.6,-.3,-1)) if False else a.reach('R',H,(-.5,-.4,-1));P=a.joint('RightHand')
        if t<.50: loose(z,P+Vector((.13,-.02,.07)),0,48,0,.5)
        else: u=(t-.50)/.6;loose(z,Vector((.09,-.76,1.71)).lerp(Vector((.35,1.6,1.95)),u)+Vector((0,0,.25*u*(1-u)*4)),t-.5,48,9,.5)
        for i,w in enumerate(W_): w.at((-.15,.62)[i],(2.3,2.6)[i],(150,-150)[i]).pose('idle_talk',t+i)
        q=ease(t/d);cam(mix((.10,-2.75,1.52),(.08,-2.55,1.62),q),mix((.0,0,1.50),(.05,0,1.72),q),30,shake=.012,t=t,f=5,focus=(-.2,-.9,1.6))
    return fr
def s_over(d):
    tunnel();A=[man(0,RED,8),man(4,RED,10)];B=[man(1,NAV,14),man(2,NAV,3)];z=slice_(1.3)
    def fr(t):
        G=A+B
        for i,m in enumerate(G): m.at((-.62,-.20,.24,.66)[i],(.0,.55,.5,.05)[i],(16,6,-6,-16)[i]).pose('idle',t*.5+i,look=(-16+mix(-14,14,t/d),-16));m.feel(('oh','shock','oh','shock')[i])
        x=t/d;loose(z,(mix(-.62,.62,x),-.55,1.92+.28*x*(1-x)*4),t,66,5.);q=ease(x);cam(mix((-.12,-3.2,1.40),(.12,-3.0,1.46),q),(0,0,1.60),27,shake=.01,t=t,f=6,focus=(0,-.3,1.7))
    return fr
def s_hit(d,at=.40):
    tunnel();m=boss();z=slice_(1.25);s_=stain(1.35);W_=[man(0,RED,8),man(1,NAV,14)]
    def fr(t):
        on=t>=at;k=ease(rng(t,at,at+.10));b=k*math.exp(-max(0,t-at)*4);m.at(0,.06*b,0).pose('idle',min(t,at)+.3*max(0,t-at),look=(-16,mix(0,14,ease(rng(t,at+.35,at+.7)))),lean=-7*b);m.feel('angry' if t<at-.12 else 'shock' if t<at+.95 else 'stare')
        if on: j=ease(rng(t,at+.05,at+.3));[hand(m,sd,m.near('Spine01',(g*.48,-.26,.02)),j,(g*1.,.4,-.5)) for sd,g in(('L',1),('R',-1))]
        C=m.near('Spine01',(.02,-.19,.05));m.on(s_,'Spine01',(.02,-.165,.05));pop(s_,t,at,.12,1.35)
        if not on: loose(z,Vector((.75,-1.7,1.75)).lerp(C,t/at),t,70,7)
        else: w=t-at;h=max(0,w-.35);loose(z,C+Vector((0,-.05-.10*min(1,h*3),-.10*min(w,.35)-4.9*h*h)),at+h*.5,84,7);show(z,z.location.z>.05)
        for i,w_ in enumerate(W_): w_.at((-.85,.85)[i],1.3,(20,-20)[i]).pose('idle',t*.5+i,look=(-16,0));w_.feel('oh' if on else 'shout')
        q=ease(t/d);cam(mix((.25,-3.0,1.42),(.05,-2.45,1.46),q),mix((0,0,1.30),(0,0,1.40),q),29,shake=.008+.05*math.exp(-abs(t-at)*9),t=t*2,f=6,focus=(0,-.1,1.4))
    return fr
def s_quiet(d):
    tunnel();A=[man(0,RED,8),man(4,RED,10)];B=[man(1,NAV,14),man(2,NAV,3)];m=boss();s_=stain(1.35);z=slice_(1.2)
    def fr(t):
        for i,a in enumerate(A+B): a.at((-.70,-1.02,.70,1.02)[i],(.1,1.05,.1,1.05)[i],(62,40,-62,-40)[i]).pose('ready_shuffle' if i%2 else 'idle',.4+i*.4,look=((-4,14,-26,-14)[i],0));a.feel(('shock','oh','stare','shock')[i])
        hand(A[0],'L',A[0].near('Head',(.36,-.26,.10)));hand(B[0],'R',B[0].near('Head',(-.36,-.26,.10)))
        m.at(0,1.5,0).pose('idle',.4,look=(-16,0));m.feel('stare' if t<.9 or t>1.0 else 'blink');m.on(s_,'Spine01',(.02,-.165,.05));loose(z,(.1,.75,.03),0,6,0,.6);q=t/d;cam(mix((0,-4.3,1.62),(0,-3.4,1.60),q),(0,.8,1.32),27,f=9)
    return fr
def s_who(d):
    tunnel();A=[man(2,NAV,3),man(1,NAV,14)];k=kid()
    def fr(t):
        A[0].at(-.56,.28,8).pose('idle',t*.6,look=(-16+(34 if t<.8 else -8),0));A[0].feel('look_l' if t<.8 else 'flat');A[1].at(.56,.30,-8).pose('idle',t*.6+1,look=(-16+(-30 if t<.8 else 0),0));A[1].feel('look_r' if t<.8 else 'worry');k.at(0,-.15,0).pose('idle',t*.6+.5,look=(-16+(0 if t<.7 else 16*math.sin((t-.7)*4)),-3));k.feel('stare' if t<.55 else 'look_r' if t<.95 else 'look_l' if t<1.3 else 'smug')
        j=ease(rng(t,.75,1.0));[hand(A[1],sd,A[1].near('Spine01',(g*.44,-.24,.10)),j) for sd,g in(('L',1),('R',-1))];q=ease(t/d);cam(mix((.1,-3.3,1.42),(0,-2.55,1.48),q),mix((0,0,1.28),(0,0,1.40),q),28,shake=.006,t=t,f=6)
    return fr
def s_years(d):
    lab();r=D.objects.new('cal',None);kib.S.collection.objects.link(r);r.location=(0,0,2.1);wh=mat('#ffffff',.8,key='pgw');rd=mat('#d0202c',.6,key='pgr');Y=list(range(2004,2018));PG=[]
    box((2.35,.12,2.35),mat('#22336f',.6,key='cbk'),(0,.16,-.02),bev=.03,parent=r);[tube([(x+0*.1,.02+.10*math.cos(a),1.12+.10*math.sin(a)) for a in [k/14*6.283 for k in range(14)]],.018,mat('#c9ced8',.3,.7,key='rng'),True).__setattr__('parent',r) for x in(-.75,-.25,.25,.75)]
    for i,y in enumerate(Y):
        h=D.objects.new('h',None);kib.S.collection.objects.link(h);h.parent=r;h.location=(0,.06-.0*i,1.10);box((2.2,.012,2.15),wh,(0,0,-1.10),parent=h);box((2.2,.014,.44),rd,(0,-.002,-.25),parent=h);words3d(str(y),.98,mat('#17203a',.8,key='pgk'),(0,-.012,-1.28),depth=0,parent=h);PG.append(h)
    a=kid()
    def fr(t):
        n=13;p=min(n,max(0,(t-.12)/(d-.42)*n))
        for i,h in enumerate(PG):
            u=min(1,max(0,(p-i)*.7)) if i<13 else 0;h.rotation_euler=(-math.radians(172)*ease(u),0,0);show(h,u<.62 and i<=p+1.6);h.location=(0,.06+.02*max(0,i-p),1.10)
        a.at(.0,-1.15,0).pose('idle',t,look=(-16,0));a.feel('look_l' if int(t*2.5)%2 else 'look_r');q=ease(t/d);cam(mix((-.35,-6.2,1.9),(.2,-5.5,1.95),q),(0,0,1.92),26,f=9)
    return fr
def studio():
    kib.FOG[0]=None;sky('#8a7cff','#2a1f6b',.6);cyc('#4a35b5');light('AREA',(-2.4,-3.2,3.6),(0,0,1.),200,'#fff4e6',2.);light('AREA',(2.8,1.4,2.8),(0,0,1.),130,'#b9a8ff',1.4,shadow=False);so=mat('#ff8a3c',.85,key='sof');box((2.5,.85,.42),so,(0,.15,.24),bev=.08);box((2.5,.28,.95),so,(0,.62,.62),bev=.09);[box((.26,.9,.66),so,(q*1.28,.15,.38),bev=.08) for q in(-1,1)]
    s=box((1.7,.06,.95),flat('#ffffff',.95),(0,2.6,2.35));box((1.6,.07,.86),flat('#1fa4d8',1.),(0,2.58,2.35));words3d('TV',.62,flat('#ffffff',1.1),(0,2.52,2.35),depth=0)
def s_tv(d,at=1.45):
    studio();a=Man('toon-p6',skin='#efc19a',hair='#2b1a12',shirt='#f4f4f2',trim='#f4f4f2',shorts='#2a3140',legs='#2a3140',socks='#2a3140',boots='#6b3f22',long=True,chest=None);h=Man('toon-mgr3',skin='#8f5a3a',hair='#17110f',suit='#2456c8')
    def fr(t):
        k=ease(rng(t,at,at+.3));a.at(-.42,-.12,14,.05).pose('seated_talk' if t<at else 'seated_idle',t,look=(mix(16,0,k),0));a.feel('talk' if t<at and int(t*6)%2 else 'happy' if t<at else 'grin');h.at(.58,-.12,-26,.05).pose('seated_idle',t+.5,look=(-10,0));h.feel('happy' if t<at+.15 else 'shock')
        if k>0: hand(a,'R',a.near('Head',(-.27,-.10,.34)),k,(-1,-.1,-.4))
        q=ease(t/d);cam(mix((.35,-4.3,1.45),(-.10,-3.3,1.35),q),mix((.05,0,1.05),(-.04,0,1.08),q),27,shake=.006,t=t,f=8)
    return fr
def s_17(d,at=.38):
    tunnel();k=kid();n=title3d('17',1.0,(0,.55,2.30),'#ffe14a','#5b4300',.12);z=slice_(1.1);P=cyl(.17,.014,mat('#ffffff',.3,spec=.6,key='pla'),(0,0,0),seg=30)
    def fr(t):
        k.at(0,0,0).pose('idle',t,look=(-16,0));C=k.near('Spine01',(0,-.36,.04));hand(k,'L',C+Vector((.17,.03,-.02)));hand(k,'R',C+Vector((-.17,.03,-.02)));P.location=C+Vector((0,-.03,.02));loose(z,C+Vector((0,-.05,.035)),0,8,0,.2);k.feel('happy' if t<1.0 else 'smug');pop(n,t,at);q=ease(t/d);cam(mix((-.35,-3.6,1.55),(.1,-2.9,1.62),q),mix((0,0,1.45),(0,0,1.56),q),28,shake=.008,t=t,f=6,focus=(0,-.1,1.5))
    return fr
def s_eat(d):
    tunnel();k=kid();z=slice_(1.15);m=boss();s_=stain(1.35)
    def fr(t):
        b=ease(rng(t,.35,.62));k.at(-.10,-.1,2).pose('idle',t*.7,look=(-24,3));T=k.near('Head',tuple(mix((-.20,-.40,-.42),(-.13,-.32,-.22),b)));hand(k,'R',T,1.,(-1,0,-.7));hand(k,'L',k.near('Spine02',(.22,-.12,.0)));H=k.joint('RightHand');loose(z,H+Vector((.06,-.06,.10)),0,48,0,math.pi);k.feel('grin' if t<.4 else ('oh' if int(t*5)%2 else 'happy') if t<1.35 else 'laugh')
        m.at(.66,2.0,-10).pose('idle',t*.5,look=(-16,0));m.feel('stare');m.on(s_,'Spine01',(.02,-.165,.05));q=ease(t/d);cam(mix((.25,-2.7,1.52),(.08,-2.15,1.55),q),mix((.04,0,1.30),(.03,0,1.33),q),28,shake=.006,t=t,f=5,focus=(-.1,-.2,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#ffd9cf','#c23a2a',.8);cyc('#d63a2e');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),210,'#fff8ec',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),150,'#ffffff',1.4,shadow=False);m=boss();z=slice_(1.9);m.at(-.16,-.25,4).pose('idle',.3,look=(-10,0));m.feel('shock');loose(z,(.27,-.95,1.27),0,66,0,2.5);cam((.05,-3.0,1.46),(.05,0,1.60),36,f=7,focus=(-.05,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word
    C=[('slice',s_slice,0),('boss',s_boss,w('l1','the')-.05),('won',s_won,s('l2')-.1),('n49',s_49,w('l2','after')-.06),('push',s_push,s('l3')-.1),('faces',s_faces,w('l3','pushing')-.05),('hand',s_hand,s('l4')-.1),('over',s_over,w('l4','his')-.02),('hit',s_hit,s('l5')-.08),('quiet',s_quiet,s('l6')-.08),('who',s_who,w('l6','And')-.08),('years',s_years,s('l7')-.1),('tv',s_tv,s('l8')-.05),('is17',s_17,w('l8','He')-.08),('eat',s_eat,w('l8','And')-.08)]
    # the second 'and' in the last line is the one that starts the last picture
    C[-1]=('eat',s_eat,w('l8','And',1)-.08);return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
