# 020 · The save that wasn't allowed (World Cup quarter-final, 2 July 2010). Facts in e020_handball.json.
from sets import *
SKY=dict(shirt='#6cb8ee',trim='#ffffff',shorts='#17181b',socks='#17181b',boots='#f4f4f2',ink='#17181b')
WHT=dict(shirt='#ea0000',trim='#ffd21c',shorts='#ea0000',socks='#ea0000',boots='#1c8a45',ink='#ffd21c')
KEP=dict(shirt='#f5cf1d',trim='#17181b',shorts='#17181b',socks='#f5cf1d',boots='#17181b',long=True,gloves='#f4f4f4',number=1)
KEG=dict(shirt='#f07a22',trim='#17181b',shorts='#f07a22',socks='#f07a22',boots='#17181b',long=True,gloves='#f4f4f4',number=22)
REF=dict(shirt='#1c1d24',trim='#f2f2f2',shorts='#1c1d24',socks='#1c1d24',boots='#17181b',chest=None)
W_=[('toon-p3','#5c3521','#120e0c'),('toon-p1','#a9714a','#2a1a12'),('toon-d3','#6b4029','#d9b25a'),('toon-p6','#8f5a3a','#17110f')]
S_=[('toon-p2','#e2ad86','#3a2416'),('toon-p6','#d9a27a','#1d130d'),('toon-p3','#d9a27a','#2a1a10')]
_M=Man
class Man(_M):
    def pose(s,c,t,**k):
        if c=='idle': l=k.get('look',(0,0));k['look']=(l[0]-30,l[1])
        return super().pose(c,t,**k)
def hero(): return Man('toon-p5',skin='#dba783',hair='#1a120d',**SKY,number=9)
def wh(i,n): b,s,h=W_[i%4];return Man(b,skin=s,hair=h,**WHT,number=n)
def bl(i,n): b,s,h=S_[i%3];return Man(b,skin=s,hair=h,**SKY,number=n)
def night(st='N'):
    sky('#2c4f8f','#0c1838',.9);light('SUN',(-5,-14,8),(0,0,0),3.0,'#fff8ea',angle=.05);light('SUN',(6,14,8),(0,0,0),2.8,'#f2f4ff',angle=.05,shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=8,crowd=('crowd_mixed_0','crowd_sky_0','crowd_mixed_1','crowd_yellow_0'),board='#12305f')
    return R
def spin(b,p,t,w=12): b.at(p,(1,.15,0,t*w));return b
def up(m,c,w=.15):
    """both hands up, palms round the point c"""
    c=Vector(c);m.reach('L',c+Vector((w,.10,-.09)),(1,0,-.4));m.reach('R',c+Vector((-w,.10,-.09)),(-1,0,-.4))
def arms(m,z=.55,x=.42):
    """both arms in the air: goal!"""
    h=m.joint('Head');a=m.root.rotation_euler.z;X=Vector((math.cos(a),math.sin(a),0));Z=Vector((0,0,1));m.reach('L',h+X*x+Z*z,X-Z*.3);m.reach('R',h-X*x+Z*z,-X-Z*.3)
def bat(b,m,t,c,frm,to,h):
    """the ball comes from frm to the hands at h, at time c, and is knocked away to `to`"""
    h=Vector(h)
    if t<c: p=Vector(frm).lerp(h,t/c)
    else: p=h.lerp(Vector(to),(t-c)/.8);p.z+=.5*(t-c)-2.2*(t-c)**2;p.z=max(.11,p.z)
    spin(b,p,t,9);q=ease(rng(t,c-.45,c-.03));k=out(rng(t,c,c+.16));lo=m.near('Spine01',(0,-.4,.1));up(m,lo.lerp(h+Vector((0,.12-.32*k,.02+.05*k)),q))
def s_hands(d):
    R=night();light('AREA',(.3,49.2,1.2),(0,52.2,1.7),45,'#fff4e2',1.2,shadow=False);goal(52.5,1);m=hero();b=Ball('ball_classic');a=bl(1,4);h=(.05,51.72,2.02)
    def fr(t):
        T_=.45+t*.45;bounce(R,t,.06);m.at(.05,52.2,0,.10*ease(rng(T_,.1,.5))).pose('idle',t,look=(0,-14),curl=.05);bat(b,m,T_,.62,(.9,47.6,1.5),(-1.0,46.5,2.5),h);m.feel('shout');a.at(-1.55,52.9,28).pose('ready_shuffle',t);a.feel('shock')
        q=ease(t/d);cam(mix((.6,48.8,1.45),(.3,49.3,1.55),q),(.02,52.2,1.66),29,shake=.012+(.03*math.exp(-(t-.38)*6) if t>.38 else 0),t=t,f=5,focus=(.05,52.1,1.6))
    return fr
def s_worked(d):
    R=night();goal(52.5,1);m=hero()
    def fr(t):
        bounce(R,t,.05);m.at(0,50.5,0).pose('idle',t,look=(0,mix(12,0,ease(rng(t,.3,.6)))),curl=.05);H=m.joint('Head');m.reach('L',H+Vector((.27,-.30,-.10)),(.5,0,-1));m.reach('R',H+Vector((-.27,-.30,-.10)),(-.5,0,-1));m.feel('look_l' if t<.12 else 'oh' if t<.4 else 'grin');q=ease(t/d);cam(mix((.3,48.0,1.62),(.1,48.35,1.58),q),(0,50.5,1.46),32,shake=.01,t=t,f=3.4,focus=(0,50.4,1.5))
    return fr
def s_board(d):
    night();B=scoreboard((0,30,4.6),'#6cb8ee','#ea0000',((1,1,'119:58'),(1,1,'119:59')))
    def fr(t): B(0 if t<.75 else 1);q=ease(t/d);cam(mix((-2.2,14.2,2.4),(.9,15.8,3.5),q),(0,30,4.6),27,f=9,shake=.015,t=t)
    return fr
def s_header(d):
    R=night('S');A=[wh(0,3),wh(1,15)];D_=[bl(0,2),bl(1,6)];b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.05);c=.62;j=lambda a: .48*max(0,1-((t-a)/.42)**2);z=j(c);m=A[0];m.at(.05,45,180,z).pose('idle',t,look=(0,mix(-22,10,ease(rng(t,c-.12,c+.06)))),lean=mix(-10,14,ease(rng(t,c-.12,c+.08))));m.reach('L',m.near('Spine01',(.52,-.1,.12)),(1,.3,-.4));m.reach('R',m.near('Spine01',(-.52,-.1,.12)),(-1,.3,-.4));m.feel('shout');h=Vector((.05,45.30,1.72+.48))
        p=arc((3.2,41.5,2.4),h,.7,t/c) if t<c else h.lerp(Vector((-.75,49.2,2.0)),(t-c)/.55);spin(b,p,t)
        A[1].at(1.0,43.0,172).pose('jog',t);A[1].feel('shout')
        for i,e in enumerate(D_): e.at((-1.05,1.0)[i],(44.4,45.1)[i],(195,170)[i],.7*j(c+.05)).pose('idle',t+i,look=(0,-15));e.feel('worry')
        q=ease(t/d);cam(mix((-.35,49.4,1.15),(-.1,49.0,1.3),q),(.05,45,1.66),26,shake=.015,t=t,f=5,focus=(0,45.1,1.8))
    return fr
def s_goingin(d):
    R=night('S');m=hero();b=Ball('ball_classic');goal(52.5,1,back=False);A=[wh(0,3),wh(1,15),wh(2,10)]
    def fr(t):
        bounce(R,t,.07);u=t/d;m.at(-.27,51.9,172).pose('ready_shuffle',t);m.feel('shock');spin(b,arc((.6,47.4,2.2),(.33,51.3,2.0),.2,u),t,8)
        for i,a in enumerate(A):
            a.at((.15,1.25,.75)[i],(48.2,48.0,46.6)[i],180,.12*abs(math.sin(t*7+i))).pose(('idle','jog','idle')[i],t+i,**({'inplace':True} if i==1 else {}));h=a.joint('Head');Z=Vector((0,0,1));U=Vector((1,0,0));a.feel(('grin','shout','laugh')[i])
            if i==0: arms(a)
            elif i==1: a.reach('R',h+U*.22+Z*(.46+.06*math.sin(t*12)),(1,0,-.4))
            else: a.reach('L',h-U*.62-Z*.02,(-1,0,-.5));a.reach('R',h+U*.62-Z*.02,(1,0,-.5))
        q=ease(u);cam(mix((.45,55.9,1.6),(.3,55.4,1.6),q),(.12,49,1.45),29,shake=.012,t=t,f=5,focus=(.2,48,1.6))
    return fr
def s_hit(d):
    R=night('NW');goal(52.5,1);m=hero();b=Ball('ball_classic');h=(0,51.72,2.02);blades(0,51.6,2.4,7000)
    def fr(t):
        bounce(R,t,.06);m.at(0,52.2,0,.12*ease(rng(t,.05,.35))).pose('idle',t,look=(0,-14),curl=.05);bat(b,m,t*.9,.40,(.3,49.6,1.8),(.9,47.6,2.4),h);m.feel('angry' if t<.45 else 'shout');q=ease(t/d);cam(mix((2.7,49.4,.75),(2.3,49.7,.9),q),(.0,51.95,1.55),29,shake=.012+(.05*math.exp(-(t-.45)*7) if t>.45 else 0),t=t,f=5,focus=(0,52,1.7))
    return fr
def s_likegk(d):
    lab();m=hero();k=Man('toon-p6',skin='#d9a27a',hair='#1d130d',**KEP);B=[Ball('ball_classic') for _ in range(2)]
    def fr(t):
        for i,(a,x) in enumerate(((m,.52),(k,-.52))): a.at(x,0,(-6,6)[i]).pose('idle',t,look=(0 if i==0 else mix(0,42,ease(rng(t,.55,.8))),-4),curl=.1);c=(x,-.34,2.02+.03*math.sin(t*5));up(a,c,.15);spin(B[i],c,.3)
        m.feel('grin');k.feel('smug' if t<.6 else 'shock');q=ease(t/d);cam(mix((-.35,-4.3,1.6),(.2,-3.9,1.6),q),(0,0,1.45),28,f=8,shake=.008,t=t)
    return fr
def s_red(d):
    R=night('N');r=Man('toon-p3',skin='#dba783',hair='#2a1a10',**REF);c=box((.085,.008,.125),flat('#f01822',1.1),(0,0,0));m=hero()
    def fr(t):
        bounce(R,t,.06);r.at(-.12,40,0).pose('idle',t,look=(0,0));k=out(rng(t,.0,.28));r.reach('R',r.near('Spine01',(-.35,-.25,-.2)).lerp(r.near('Head',(-.20,-.16,.42)),k),(-1,0,-.3));r.grip((.35,.7));p=r.joint('RightHand');c.location=p+Vector((.0,-.05,.155));c.rotation_euler=(0,math.radians(-6),0);c.scale=(1.5,)*3;r.feel('shout' if t<.8 else 'angry');m.at(.66,40.35,-22).pose('idle',t,look=(-26,-4));m.feel('shock')
        q=ease(t/d);cam(mix((-.1,35.7,1.4),(.1,36.1,1.48),q),(.27,40,1.62),29,shake=.012,t=t,f=4,focus=(.1,39.9,1.6))
    return fr
def s_spot(d):
    R=night();goal(52.5,1);k=Man('toon-p6',skin='#d9a27a',hair='#1d130d',**KEP);b=Ball('ball_classic');blades(0,41.5,1.6,12000);cyl(.13,.006,mat('#ffffff',.9,key='spot'),(0,41.5,.004))
    def fr(t): bounce(R,t,.05);spin(b,(0,41.5,.12),0);k.at(.35*math.sin(t*4),52.2,0).pose('ready_shuffle',t);arms(k,.3,.6);q=ease(t/d);cam(mix((.42,39.75,.30),(.15,40.0,.36),q),(.02,45,1.05),30,shake=.008,t=t,f=9,focus=(0,42.5,.3))
    return fr
def cloth():
    """the front of his shirt pulled up over his nose"""
    v=[];f=[];n=18;k=9
    for j in range(k+1):
        for i in range(n+1): w=j/k;a=math.radians((-74+148*i/n)*(1-.35*w));r=.205+.012*w+.005*math.sin(i*2.1+j*.7)*(.4+w);v.append((math.sin(a)*r*.95,-math.cos(a)*r+.005,.012*math.cos(a*2.2)-.25*w))
    for j in range(k):
        for i in range(n): q=j*(n+1)+i;f.append((q,q+1,q+n+2,q+n+1))
    return obj(mesh(v,f),mat('#6cb8ee',.8,key='cloth'),smooth=True)
def s_cry(d):
    R=night('N');m=hero();c=cloth();T_=[(sph(.013,mat('#8fe0ff',.12,glow=.4,spec=.8,key='tear'),seg=8),g,u) for g in(-1,1) for u in(0,.5)]
    def fr(t):
        bounce(R,t,.05);m.at(.05,44-t*.75,2).pose('walk',t*.85,look=(0,8));m.feel('sad');m.on(c,'Head',(0,0,-.055));m.reach('L',m.near('Head',(.17,-.21,-.17)),(1,0,-.8));m.reach('R',m.near('Head',(-.17,-.21,-.17)),(-1,0,-.8));m.grip(.8);[(setattr(o,'location',m.near('Head',(g*(.062+.012*((t*1.3+u)%1)),-.195,.012-.075*((t*1.3+u)%1)))),setattr(o,'scale',(.011,.009,.017))) for o,g,u in T_];q=t/d;cam(mix((.5,40.6,1.45),(.35,39.9,1.45),q),(.04,44-t*.75,1.34),32,shake=.015,t=t,f=3.6)
    return fr
def s_taker(d):
    # v2: they wore all red that night
    R=night('S');a=wh(0,3);b=Ball('ball_classic')
    def fr(t): bounce(R,t,.06);a.at(0,39.6,180).pose('idle',t,look=(0,mix(20,0,ease(rng(t,.25,.6)))));a.feel('blink' if .15<t<.25 else 'think' if t<.6 else 'angry');spin(b,(-.05,41.5,.12),0);q=ease(t/d);cam(mix((.55,43.6,.55),(.3,43.1,.75),q),(0,39.7,1.12),27,shake=.01,t=t,f=5,focus=(0,39.7,1.5))
    return fr
def s_hope(d):
    R=night('S');A=[wh(i,n) for i,n in((1,15),(2,10),(3,7))]
    def fr(t):
        bounce(R,t,.06)
        for i,a in enumerate(A):
            x=(-.72,0,.72)[i];a.at(x,(.1,0,.12)[i],180+(-6,0,6)[i]).pose('idle',t+i*.8,look=(0,-4))
            h=a.joint('Head');U=Vector((-1,0,0));F=Vector((0,1,0));Z=Vector((0,0,1));a.feel(('worry','oh','think')[i])
            if i==0: a.reach('L',h+U*.045+F*.30-Z*.24,U-Z*.7);a.reach('R',h-U*.045+F*.30-Z*.24,-U-Z*.7);a.grip(.05)
            elif i==1: a.reach('L',h+U*.17-F*.02+Z*.17,U-F*.2);a.reach('R',h-U*.17-F*.02+Z*.17,-U-F*.2)
            else: a.reach('R',h-U*.04+F*.25-Z*.10,-U-Z);a.reach('L',h+U*.02+F*.20-Z*.38,U-Z*.8);a.grip(.8,'R')
        q=ease(t/d);cam(mix((-.5,4.5,1.5),(.15,3.9,1.55),q),(0,0,1.38),28,shake=.01,t=t,f=5)
    return fr
def tunnel(front=True):
    """a tunnel mouth: the pitch is on the -y side, the corridor goes to +y"""
    kib.FOG[0]=None;sky('#33507e','#152340',.8);w=mat('#e9edf2',.8,key='tw');bl_=mat('#2f6fb8',.7,key='tb');fl=mat('#7d858f',.9,key='tf')
    plane(40,30,mat('#4f9a3c',.95,key='gr'),(0,-15.2,0));box((9,12,.1),fl,(0,5.8,-.05))
    for x0,x1 in((-6,0),(2.2,7)): c=(x0+x1)/2;L=x1-x0;box((L,.35,3.4),w,(c,0,1.7));box((L+.01,.37,1.0),bl_,(c,0,.5))
    for x,y0 in((-.1,1.4),(2.3,.1)): c=(y0+9)/2;box((.2,9-y0,3.4),w,(x,c,1.7));box((.22,9-y0,1.0),bl_,(x,c,.5))
    box((.2,1.6,3.4),w,(-1.5,.9,1.7));box((1.34,.2,3.4),w,(-.9,1.6,1.7));box((1.6,1.6,.1),w,(-.8,.9,3.0))
    box((13,.35,1.4),bl_,(0,0,3.6));box((2.6,9,.1),w,(1.1,4.6,3.0));box((2.6,.2,3.4),mat('#20344f',.9,key='te'),(1.1,8.6,1.7))
    for y in(1.6,4.2,6.8): box((.9,.25,.06),flat('#fffbe8',1.6),(1.1,y,2.92))
    light('AREA',(1.1,2.4,2.8),(1.1,2.2,0),70,'#fff4dc',1.4,shadow=False);light('AREA',(2.5,-5,4),(.4,0,1.4),330,'#fff8ea',2.);light('AREA',(-3,-4,3),(.4,0,1.4),110,'#cfe2ff',2.,shadow=False)
def s_peep(d):
    tunnel();m=hero()
    def fr(t):
        o=ease(rng(t,.1,.55));m.at(-.42+.10*o,.50,0);m.root.rotation_euler=(0,math.radians(4+17*o),0);m.pose('idle',t,look=(-8,0));m.reach('R',(.05,-.17,1.08),(-.3,.8,-1));m.feel('look_r' if t<.7 else 'worry' if t<1.3 else 'blink' if t<1.38 else 'worry');q=ease(t/d);cam(mix((.95,-3.7,1.55),(.55,-2.8,1.5),q),mix((.40,0,1.42),(.30,0,1.45),q),30,shake=.01,t=t,f=5,focus=(.1,.3,1.5))
    return fr
def s_kick(d):
    # v2: they wore all red that night
    R=night();goal(52.5,1);a=wh(0,3);k=Man('toon-p6',skin='#d9a27a',hair='#1d130d',**KEP);b=Ball('ball_classic')
    def fr(t): c=.20;bounce(R,t,.06);a.at(-.02,39.25,180).pose('mocap_kick_l',1.40+t-c,loop=False);p=Vector((0,41.5,.12)).lerp(Vector((.5,52.5,2.5)),max(0,t-c)/.45);spin(b,p,max(0,t-c),16);k.at(-.4*rng(t,c,.6),52.1,0).pose('ready_shuffle',t);q=t/d;cam(mix((1.15,36.6,1.5),(1.0,37.0,1.55),q),(.15,46,1.35),30,shake=.02,t=t,f=8,focus=(0,42,1))
    return fr
def s_bar(d):
    R=night();G=goal(52.5,1);k=Man('toon-p6',skin='#d9a27a',hair='#1d130d',**KEP);b=Ball('ball_classic');z0=G[2].location.z
    def fr(t):
        c=.12;w=t-c;bounce(R,t,.06);h=Vector((.32,52.33,2.52));p=Vector((.2,49.6,2.0)).lerp(h,t/c) if w<0 else h+Vector((.10*w,-1.3*w,2.0*w-1.0*w*w));spin(b,p,t,14);s=.075*math.exp(-w*3.2)*math.sin(w*46) if w>0 else 0;G[2].location.z=z0+s;G[2].rotation_euler.y=(G[2].rotation_euler.y if t<0 else math.radians(90)+s*.10)
        k.at(-.42,52.0,0,.18*math.sin(3.14*rng(t,0,.6))).pose('idle',t,look=(-14,-24));k.reach('L',(.05,51.85,2.18),(1,0,-.3));k.reach('R',(-.72,51.8,1.95),(-1,0,-.4));k.feel('shock');q=ease(t/d);cam(mix((.6,48.5,1.5),(.35,48.9,1.6),q),(.02,52.4,2.12),27,shake=.012+(.05*math.exp(-w*5) if w>0 else 0),t=t*1.5,f=6,focus=(.1,52.3,2.2))
    return fr
def s_mad(d):
    tunnel();m=hero()
    def fr(t): m.at(1.1,.55,0,.22*abs(math.sin(t*7.5))).pose('idle',t,look=(8*math.sin(t*9),0));s=.10*math.sin(t*15);m.reach('L',m.near('Head',(.36,-.12,.34+s)),(1,0,-.4));m.reach('R',m.near('Head',(-.36,-.12,.34-s)),(-1,0,-.4));m.grip(1.);m.feel('laugh');q=ease(t/d);cam(mix((1.35,-2.8,1.4),(1.0,-2.3,1.5),q),(1.1,.5,1.62),28,shake=.02,t=t,f=5)
    return fr
def s_pile(d):
    R=night();light('AREA',(0,36.4,1.3),(0,40.5,.7),110,'#fff4e2',1.6,shadow=False);P_=[bl(1,4),bl(0,2),bl(2,6)];h=hero();E=[bl(1,8),bl(0,11)];g=random.Random(3);CF=[(box((.09,.012,.06),flat(g.choice(['#6cb8ee','#ffffff','#ffd84a']),1.),(0,0,0)),g.uniform(-2.5,2.5),g.uniform(38.5,43),g.uniform(0,5),g.uniform(.6,1.2)) for _ in range(60)]
    def fr(t):
        bounce(R,t,.18,2.4)
        for i,(m,x,z) in enumerate(((P_[0],-.33,-.06),(P_[1],.33,-.06),(P_[2],-.04,.19),(h,.03,.46))):
            f=0 if i<3 else (1-ease(rng(t,.0,.38)));w=.025*math.sin(t*8+i*1.7);m.at(x,41.4,0,z+w+f*.9);m.root.rotation_euler=(math.radians(84),0,math.radians((-7,7,3,-2)[i]+2*math.sin(t*6+i)));m.pose('idle',t+i,look=(0,-80));p=m.joint('Head');m.reach('L',p+Vector((.42,-.28,.05+(.25+.08*math.sin(t*11) if i==3 else -.05))),(1,0,.2));m.reach('R',p+Vector((-.42,-.28,.05+(.25-.08*math.sin(t*11) if i==3 else -.05))),(-1,0,.2));m.feel(('grin','laugh','happy','laugh')[i])
        for i,m in enumerate(E): m.at((-.95,.98)[i],(41.5,41.7)[i],(24,-24)[i],.10*abs(math.sin(t*6+i))).pose('idle',t+i,lean=6);arms(m);m.feel(('shout','grin')[i])
        for o,x,y,z,v in CF: o.location=(x+.2*math.sin(t*2+z),y,(z-t*v)%5);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam(mix((.4,35.9,.95),(.1,36.3,1.0),q),(0,40.5,.30),30,shake=.012,t=t,f=6,focus=(0,39.9,1.1))
    return fr
def cover():
    kib.FOG[0]=None;sky('#c9b8f5','#5a35b0',.85);cyc('#6a3fc8');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#ffffff',1.4,shadow=False);m=hero();r=Man('toon-p3',skin='#dba783',hair='#2a1a10',**REF);k=box((.15,.014,.215),flat('#f5101c',1.1),(0,0,0))
    m.at(-.27,-.25,6).pose('idle',.3,look=(-4,0),curl=.05);H=m.joint('Head');m.reach('L',H+Vector((.25,-.26,-.20)),(.5,0,-1));m.reach('R',H+Vector((-.25,-.26,-.20)),(-.5,0,-1));m.feel('grin');r.at(.52,.35,-8).pose('idle',.6,look=(-10,0));r.reach('R',r.joint('Head')+Vector((-.33,-.22,-.13)),(-.6,0,-1));r.grip((.3,.6));k.location=r.joint('RightHand')+Vector((.0,-.07,.20));k.rotation_euler=(0,math.radians(-7),0);r.feel('angry');cam((.05,-3.3,1.46),(.05,0,1.62),36,f=6,focus=(-.2,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('hands',s_hands,0),('worked',s_worked,w('l1','And')-.06),('board',s_board,s('l2')-.10),('header',s_header,w('l2','World')-.06),('goingin',s_goingin,s('l3')-.10),('hit',s_hit,w('l3','So')-.08),('likegk',s_likegk,w('l3','like')-.06),('red',s_red,s('l4')-.12),('spot',s_spot,w('l4','Penalty')-.08),('cry',s_cry,s('l5')-.12),('taker',s_taker,s('l6')-.06),('hope',s_hope,w('l6','other')-.06),('peep',s_peep,s('l7')-.08),('kick',s_kick,w('l8','It')-.16),('bar',s_bar,w('l8','bar')-.12),('mad',s_mad,w('l8','And')-.10),('pile',s_pile,w('l8','won')-.06)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
