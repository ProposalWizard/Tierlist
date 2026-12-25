# 018 · He kicked their free kick away (Zaire v Brazil, World Cup, June 1974). Words in e018_freekick.json.
from sets import *
GRN=dict(shirt='#138a43',trim='#ffd91a',shorts='#ffd91a',socks='#138a43',boots='#17181b',ink='#ffd91a',chest=None)
YEL=dict(shirt='#ffd91a',trim='#138a43',shorts='#2456c4',socks='#f4f4f2',boots='#17181b',ink='#138a43',chest=None)
BLK=dict(shirt='#1b1c22',trim='#f4f4f2',shorts='#1b1c22',socks='#1b1c22',boots='#17181b',chest=None)
G_=[('toon-p1','#4a2c1c','#0f0b0a'),('toon-p3','#5c3521','#120e0c'),('toon-d1','#43281a','#0f0b0a'),('toon-p6','#54301f','#120e0c'),('toon-d2','#5c3521','#120e0c')]
Y_=[('toon-p2','#c98d64','#2a1a12'),('toon-p5','#e0a67e','#3a2418'),('toon-d3','#7d4c31','#17110f'),('toon-p6','#b77a52','#1b1310')]
B0=28.;WL=35.
def him(): return Man('toon-p1',skin='#4a2c1c',hair='#0f0b0a',**GRN,number=2)
def g(i,n): b,s,h=G_[i];return Man(b,skin=s,hair=h,**GRN,number=n)
def y(i,n): b,s,h=Y_[i];return Man(b,skin=s,hair=h,**YEL,number=n)
def ref(): return Man('toon-p2',skin='#eab892',hair='#4a3020',**BLK)
def day(st='N',net=True):
    q=kib.S.eevee;q.taa_render_samples=3;q.use_gtao=False;q.use_soft_shadows=False;kib.S.camera.data.dof.use_dof=False;kib.S.render.resolution_percentage=90
    sky('#d8f0ff','#3f9fe8',.95);light('SUN',(-9,-12,16),(0,0,0),3.3,'#fff1d2',angle=.05);light('SUN',(10,6,9),(0,0,0),.9,'#bfe0ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=9,crowd=('crowd_mixed_0','crowd_yellow_0','crowd_mixed_1','crowd_green_0'))
    if net and 'N' in st: goal(52.5,1)
    return R
def hipy(t): H=kib.CL['h_mocap_kick_l'];f=min(max(t*30,0),len(H)-1);i=int(f);j=min(i+1,len(H)-1);return float(H[i][2]+(H[j][2]-H[i][2])*(f-i))/100
def runkick(m,t,c,bx=0.,by=B0,k0=.75,v=6.,sp=1.5):
    """he sprints in along -y and his foot meets the ball at second c"""
    w=1.40+(t-c)*(sp if t<c else 1.);x=bx-.02;r=by+2.25
    if w>=k0: m.at(x,r,0).pose('mocap_kick_l',w,loop=False)
    else: m.at(x,r-hipy(k0)+(k0-w)/sp*v,0).pose('sprint',t*1.05)
    return w
def fly(b,t,c,p0,vel,gr=5.):
    w=max(0,t-c);b.at((p0[0]+vel[0]*w,p0[1]+vel[1]*w,max(.11,p0[2]+vel[2]*w-gr*w*w)),(1,.2,0,w*16))
def wall(ms,t,face=0,skip=None,f='shock'):
    for i,(m,x) in enumerate(ms): m.at(x,WL+.05*(i%2),face).pose('idle',t+i*.7,look=(0,0));m.feel(f)
def s_burst(d):
    R=day();a=him();W_=[(g(1,5),-1.15),(g(2,8),-.45),(g(3,4),.95)];b=Ball('ball_classic');blades(0,B0-1,2.6,9000);Y=y(0,10)
    def fr(t):
        bounce(R,t,.05);c=.95;runkick(a,t,c,.05);a.feel('shout');wall(W_,t);fly(b,t,c,(.05,B0,.11),(-.55,-15,4.2));Y.at(1.25,B0+.7,115).pose('idle',t);Y.feel('shock');cam(mix((-.75,B0-4.1,.75),(-.5,B0-3.9,1.05),ease(t/d)),mix((.1,33,1.15),(.1,B0+1.6,1.05),ease(rng(t,.1,c))),26,shake=.018+.05*math.exp(-abs(t-c)*7),t=t,f=6,focus=(0,B0+1.5,1.2))
    return fr
def s_purpose(d):
    R=day();a=him();W_=[(g(1,5),-.95),(g(3,4),.95)]
    def fr(t):
        bounce(R,t,.04);a.at(0,30,mix(14,0,ease(t/.7))).pose('idle_relaxed',t,look=(0,2));a.feel('smug' if not 1.0<t<1.1 else 'blink')
        for i,(m,x) in enumerate(W_): m.at(x,32.4+i*.3,-14*(1 if x>0 else -1)).pose('idle',t+i);m.feel(('shock','oh')[i])
        cam(mix((-.5,26.9,1.5),(-.1,27.6,1.55),ease(t/d)),(0,30,1.42),34,shake=.012,t=t,f=3.4,focus=(0,30,1.5))
    return fr
def s_cup(d):
    R=day('NEW');goal(-52.5,-1);A=[g(1,5),g(2,8),him(),g(3,4)];Y=[y(0,10),y(2,7)];b=Ball('ball_classic',r=.16)
    def fr(t):
        bounce(R,t,.10,2.2);wall([(m,(i-1.5)*.62) for i,m in enumerate(A)],t,f=None)
        for i,m in enumerate(Y): m.at((-1.0,.9)[i],B0-1.4-i*.4,180).pose('idle',t+i)
        b.at((0,B0,.16));q=ease(t/d);cam(mix((-5.5,8,8),(-1.8,18.5,3.6),q),mix((0,46,3.5),(0,37,1.6),q),mix(23,27,q),f=12,shake=.012,t=t)
    return fr
def s_set(d):
    R=day();A=[g(1,5),g(2,8),him(),g(3,4)];Y=[y(0,10),y(2,7)];b=Ball('ball_classic');blades(0,B0,2.2,8000)
    def fr(t):
        bounce(R,t,.04);wall([(m,(i-1.5)*.60) for i,m in enumerate(A)],t,f='worry');A[2].feel('stare')
        for i,m in enumerate(Y): m.at((-.80,.85)[i],(B0-.7,B0-.3)[i],(172,-168)[i]).pose('idle' if i else 'ready_shuffle',t+i,look=((-8,0),(8,0))[i])
        b.at((0,B0,.11));q=ease(t/d);cam(mix((.3,B0-6.2,1.75),(0,B0-5.2,1.6),q),(0,WL-2,.9),mix(26,28,q),shake=.012,t=t,f=6,focus=(0,WL-3,1.2))
    return fr
def s_whistle(d):
    R=day();r=ref();wh=cyl(.016,.075,mat('#5d636e',.4,key='whs'),rot=(90,0,0));A=[g(1,5),g(3,4)]
    def fr(t):
        bounce(R,t,.04);r.at(0,24,-6).pose('idle_relaxed',t,look=(0,0),lean=-3*ease(t/.3));r.feel('oh');p=r.mouth(.012);r.head(wh,p,(90,0,0));r.reach('R',r.joint('RightHand').lerp(r.near('Head',(-.20,-.04,.40)),ease(t/.35)),(-1,.1,-.2))
        for i,m in enumerate(A): m.at((-1.25,1.2)[i],27.5,0).pose('idle',t+i)
        cam(mix((.35,21.0,1.5),(.08,21.4,1.5),ease(t/d)),(0,24,1.45),34,shake=.012+.01*(t>.1),t=t*2,f=3.2)
    return fr
def s_out(d):
    R=day();a=him();W_=[(g(1,5),-1.0),(g(2,8),-.42),(g(3,4),1.0)]
    def fr(t):
        bounce(R,t,.05);u=max(0,t-.18);yy=WL-5.2*u*min(1,.45+u);a.at(.30,yy,0).pose('sprint' if u else 'idle',t*1.05);a.feel('angry');wall(W_,t,f='shock' if t>.3 else None)
        for i,(m,x) in enumerate(W_): m.at(x,WL,(-22,-30,26)[i]*(-1)*ease(rng(t,.25,.5))).pose('idle',t+i)
        cam((-1.0+.3*t,yy-3.6,1.0+.15*t),(.15,yy+.5,1.12),25,shake=.03,t=t*1.6,f=6,focus=(.2,yy,1.2))
    return fr
def s_kick(d):
    R=day('E',False);a=him();b=Ball('ball_classic');Y=[y(0,10),y(1,9)]
    def fr(t):
        bounce(R,t,.05);c=.42;runkick(a,t,c,0.);a.feel('shout');fly(b,t,c,(0,B0,.11),(.2,-5.2,4.6),3.)
        for i,m in enumerate(Y): m.at((1.5,2.3)[i],(B0-.4,B0+1.5)[i],-70+i*20).pose('idle',t+i);m.feel('shock')
        cam(mix((-4.9,B0+.5,.85),(-4.6,B0-.3,1.15),ease(t/d)),mix((0,B0+.8,1.05),(0,B0-.75,1.45),ease(rng(t,c-.1,d))),25,shake=.015+.05*math.exp(-abs(t-c)*7),t=t,f=6)
    return fr
def s_mouths(d):
    R=day();Y=[y(0,10),y(2,7),y(1,9)]
    def fr(t):
        bounce(R,t,.05)
        for i,m in enumerate(Y): m.at((-.62,.05,.70)[i],(30.0,30.7,30.1)[i],(10,0,-10)[i]).pose('idle_relaxed',t+i*.6,look=(mix(-8,8,ease(t/d)),mix(2,-8,ease(t/d))));m.feel('shock')
        Y[0].reach('L',Y[0].near('Head',(.155,-.05,.09)),(1,0,-.3));Y[0].reach('R',Y[0].near('Head',(-.155,-.05,.09)),(-1,0,-.3));cam(mix((-.25,25.5,1.45),(.15,26.0,1.5),ease(t/d)),(.03,30.2,1.38),31,shake=.012,t=t,f=5)
    return fr
def s_laugh(d):
    R=day('N',False);Y=[y(0,10),y(2,7),y(3,3)];T_=Tears(Y[1])
    def fr(t):
        bounce(R,t,.22,3.)
        for i,m in enumerate(Y): m.at((-.68,.02,.72)[i],(49.6,48.9,49.7)[i],(12,0,-12)[i]).pose('idle_relaxed',t*1.3+i,lean=5+5*math.sin(t*13+i*1.7),look=(0,-4+4*math.sin(t*13+i)));m.feel('laugh')
        for m,s_,q in((Y[0],'R',-1),(Y[2],'L',1)): m.reach(s_,m.near('Spine02',(q*.05,-.22,.04)),(q,-.2,-.3))
        k=Y[1];k.reach('R',k.near('Spine01',(-.26,-.62,.10)),(-1,.2,-.6));T_.at(t);cam(mix((.35,44.8,1.35),(-.1,45.2,1.45),ease(t/d)),(.02,49.4,1.36),29,shake=.015,t=t,f=6)
    return fr
def s_rules(d):
    lab();light('AREA',(.3,-3.2,2.1),(0,0,1.5),70,'#ffffff',1.2,shadow=False);a=him();cv=mat('#c4202c',.55,key='cov');pg=mat('#fbf6e6',.8,key='pag');bk=under([box((.42,.03,.56),cv,(0,-.05,0),bev=.006),box((.40,.07,.53),pg,(.012,0,0)),box((.42,.03,.56),cv,(0,.05,0),bev=.006),words3d('RULES',.115,flat('#ffffff',1.),(0,-.069,.10),depth=0),box((.26,.004,.012),flat('#ffffff',1.),(0,-.068,.05)),sph(.06,flat('#ffffff',1.),(0,-.066,-.1),sc=(1,.08,1))]);v=tick(.62);v.location=(.34,-.1,2.10)
    def fr(t):
        a.at(0,0,-4).pose('idle_relaxed',t,look=(0,-7));p=a.near('Spine01',(.02,-.42,-.10));k=out(t/.25);p.z-=.25*(1-k);bk.location=p;bk.rotation_euler=(math.radians(-8),0,math.radians(-6));a.reach('L',p+Vector((.21,.06,-.08)),(1,.3,-.7));a.reach('R',p+Vector((-.21,.06,-.08)),(-1,.3,-.7));a.feel('smug');pop(v,t,.42);cam(mix((-.40,-3.2,1.55),(.05,-2.8,1.6),ease(t/d)),(.02,0,1.42),28,shake=.008,t=t,f=5,focus=(0,-.2,1.5))
    return fr
def room():
    kib.FOG[0]=None;sky('#59616e','#39404c',.55);w=mat('#5f7f8c',.9,key='rw');box((9,.2,5),w,(0,2.4,2.5));box((9,9,.1),mat('#74695c',.9,key='rf'),(0,0,-.05));wd=mat(tex=tx('wood'),uvscale=(1.4,.8),rough=.8,key='sbw');box((5,.5,.09),wd,(0,1.75,.50));[box((.1,.4,.46),wd,(x,1.75,.23)) for x in(-2,0,2)];box((5,.06,.14),wd,(0,2.27,1.85))
    for x,c in((-1.25,'#138a43'),(1.15,'#138a43')): m=mat(c,.8,key='hs'+c);box((.52,.05,.62),m,(x,2.2,1.48),bev=.02);[box((.24,.05,.2),m,(x+s*.33,2.2,1.68),(0,s*28,0)) for s in(-1,1)]
    light('AREA',(-1.6,-2.4,3.4),(0,0,1.2),330,'#fff0d8',1.4);light('AREA',(2.4,-.5,2.6),(0,0,1.2),170,'#bcd8ff',1.4,shadow=False)
def envelope():
    pa=mat('#f0dba8',.85,key='env');p2=mat('#dcc285',.85,key='env2');dk=mat('#6b5228',.95,key='envd');F=obj(mesh([(-.19,.012,.11),(.19,.012,.11),(0,.03,.225)],[(0,1,2)]),p2);k=obj(mesh([(-.19,-.0175,.055),(.19,-.0175,.055),(0,-.0175,-.05)],[(0,1,2)]),p2)
    return under([box((.38,.006,.23),dk,(0,.012,-.003)),box((.38,.012,.17),pa,(0,-.008,-.03)),F,words3d('PAY',.10,flat('#3a2f1c',1.),(0,-.020,-.022),depth=0)]+[o for o in(k,) if show(k,False) or True])
def s_unpaid(d):
    room();a=him();e_=envelope();e_.scale=(1.18,)*3
    def fr(t):
        a.at(0,0,0).pose('idle_relaxed',t,look=(0,mix(12,17,ease(t/d))));p=a.near('Spine01',(0,-.40,.02));f=ease(rng(t,.62,.92));wob_=.10*math.sin(t*22)*rng(t,.95,1.05)*(1-rng(t,1.5,1.8));e_.location=p+Vector((0,0,wob_*.35));e_.rotation_euler=(math.radians(14),f*math.pi+wob_,0);a.reach('L',p+Vector((.245,.05,-.05+wob_*.35)),(1,.3,-.7));a.reach('R',p+Vector((-.245,.05,-.05+wob_*.35)),(-1,.3,-.7));a.feel('worry' if t<1.0 else 'sad');cam(mix((.4,-2.9,1.6),(.08,-2.5,1.62),ease(t/d)),(0,0,1.33),30,shake=.006,t=t,f=4,focus=(0,-.2,1.4))
    return fr
def s_furious(d):
    room();a=him();e_=envelope()
    def fr(t):
        k=1.+.012*math.sin(t*50);a.at(0,0,0).pose('idle_relaxed',t,lean=6,look=(0,-2+math.sin(t*37)*.8));a.feel('angry');p=a.near('Spine01',(-.15,-.36,.13));a.reach('R',p,(-1,.2,-.8));a.grip((.35,1.));e_.location=p+Vector((0,-.05,.07));e_.scale=(.62,1.2,.8);e_.rotation_euler=(.4,.7+.05*math.sin(t*40),.5);cam(mix((-.22,-1.95,1.52),(.0,-1.5,1.55),ease(t/d)),(0,0,1.50),33,shake=.012,t=t*2,f=3,focus=(0,-.15,1.55))
    return fr
def card(c): return box((.10,.008,.145),flat(c,1.05),(0,0,0))
def arms(a,t,up=0.):
    for s,q in(('L',1),('R',-1)): a.reach(s,a.near('Spine01',(q*(.52),-.30,.0+up+.03*math.sin(t*5+q))),(q*.4,.4,-1))
def s_sentoff(d):
    R=day();a=him();r=ref();Y=y(0,10)
    def fr(t):
        bounce(R,t,.05);a.at(.26,29,-6).pose('idle_relaxed',t,lean=3,look=(-6,0));arms(a,t,.10*ease(rng(t,.2,.5)));a.feel('shout' if int(t*5)%2 else 'angry');r.at(-.50,27.7,165).pose('idle',t);Y.at(1.3,32.2,-14).pose('idle',t);Y.feel('oh');cam(mix((.35,23.9,1.65),(.15,24.4,1.6),ease(t/d)),(.02,29,1.32),30,shake=.012,t=t,f=5,focus=(.1,29,1.5))
    return fr
def s_world(d):
    R=day('NEW');a=him();r=ref();Y=[y(0,10),y(2,7)];Z=[g(1,5),g(3,4)]
    def fr(t):
        bounce(R,t,.14,2.4);a.at(0,20,0).pose('idle_relaxed',t,lean=-3,look=(0,-6));arms(a,t,.22);a.feel('shout');r.at(-1.3,21.4,-60).pose('idle',t)
        for i,m in enumerate(Y+Z): m.at((-2.6,2.4,-1.5,1.7)[i],(24,23.5,26,26.5)[i],(-30,30,-14,16)[i]).pose('idle',t+i);m.feel('shock')
        q=ease(t/d);cam(mix((.3,16.4,1.2),(1.4,10,4.0),q),mix((0,20,1.4),(0,30,3.6),q),mix(27,22,q),shake=.012,t=t,f=9)
    return fr
def s_yellow(d):
    R=day();a=him();r=ref();c=card('#ffe100')
    def fr(t):
        bounce(R,t,.05);r.at(-.46,29.3,20).pose('idle_relaxed',t,look=(0,0));k=out(rng(t,.12,.42));p=r.joint('RightHand').lerp(r.near('Head',(-.20,-.20,.36)),k);r.reach('R',p,(-1,.1,-.2));r.grip((.3,.7));c.location=r.joint('RightHand')+Vector((.0,-.05,.17));c.rotation_euler=(0,.08,.15);r.feel('stare' if t<1.2 else 'talk')
        a.at(.44,29.7,-14).pose('idle_relaxed',t,look=(-16,-4 if t<1.6 else 4));a.feel('shout' if t<.45 else 'shock' if t<2.0 else 'sad');u=1-ease(rng(t,1.7,2.1))
        if u>0: [a.reach(s,a.joint(n).lerp(a.near('Spine01',(q*.40,-.34,-.02)),u),(q*.4,.4,-1)) for s,n,q in(('L','LeftHand',1),('R','RightHand',-1))]
        cam(mix((.25,24.7,1.5),(-.04,25.5,1.52),ease(t/d)),(0,29.4,1.30),31,shake=.012,t=t,f=5,focus=(0,29.4,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#ff9a8a','#d2252f',.85);cyc('#e02b36');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),260,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#ffe0d8',1.4,shadow=False);a=him();Y=y(0,10);b=Ball('ball_classic',r=.15);a.at(-.28,-.2,8).pose('idle_relaxed',.3,look=(-4,2));a.reach('L',a.near('Spine01',(.24,-.40,.10)),(1,.2,-.7));a.feel('smug');b.at(tuple(a.joint('LeftHand')+Vector((-.02,-.10,.17))),(.3,.2,1,.8));Y.at(.48,.55,-12).pose('idle_relaxed',.6,look=(-14,0));Y.feel('shock');cam((.05,-3.2,1.46),(.05,0,1.60),36,f=5,focus=(-.2,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('burst',s_burst,0),('purpose',s_purpose,w('l1','But')-.06),('cup',s_cup,s('l2')-.1),('set',s_set,w('l2','The',1)-.06),('whistle',s_whistle,s('l3')-.1),('out',s_out,w('l3','And')-.05),('kick',s_kick,w('l3','and',1)-.12),('mouths',s_mouths,w('l3','away')+.22),('laugh',s_laugh,s('l4')-.08),('rules',s_rules,s('l5')-.1),('unpaid',s_unpaid,s('l6')-.1),('furious',s_furious,w('l6','And')-.05),('sentoff',s_sentoff,s('l7')-.1),('world',s_world,w('l7','in')-.05),('yellow',s_yellow,s('l8')-.1)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
