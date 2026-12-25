# 002 · Why did this ball boy duck? (Brazil's free kick in France, June 1997). Facts in e002_duck.json.
from sets import *
KK=dict(skin='#7d4c31',hair='#1a1210',bald='clean',shirt='#ffd21c',trim='#1f8a3b',shorts='#2450b5',socks='#f4f4f2',boots='#17181b',number=6,ink='#1f7a36',chest_ink='#1f7a36')
FRA=dict(shirt='#2143a8',trim='#e2303f',shorts='#f4f4f2',socks='#d2232f',boots='#17181b')
GK=dict(skin='#eab892',bald='clean',shirt='#ff8420',trim='#1b1d22',shorts='#1b1d22',socks='#1b1d22',boots='#f4f4f2',long=True,number=16)
BOY=dict(skin='#f0c8a2',hair='#5b3a1f',shirt='#f4f4f2',trim='#2143a8',shorts='#2143a8',socks='#f4f4f2',boots='#2143a8',chest_ink='#2143a8')
B0=(1.6,17.5);WALL=26.65
def _flight(th=.378904,K=.0046350,L=11.7119,y0=B0[1],x0=B0[0],y1=54.25,end=60):
    """the ball's path from above: the slower it goes, the tighter it turns (dθ/ds grows with distance)"""
    x,y,s=x0,y0,0;P=[(x,y,0)]
    while y<y1 and s<end: th-=K*math.exp(s/L)*.1;x+=math.sin(th)*.1;y+=math.cos(th)*.1;s+=.1;P.append((x,y,s))
    return P
FL=_flight();SL=FL[-1][2]
def way(u,P=FL,top=1.75,end=.72):
    """u 0..1 along the flight -> x,y,z"""
    s=min(max(u,0),1)*P[-1][2];i=min(int(s*10),len(P)-2);k=min(1,s*10-i);a,b=P[i],P[i+1];x=u if u<1 else 1
    return Vector((mix(a[0],b[0],k),mix(a[1],b[1],k),.11+(end-.11)*x+4*top*x*(1-x)))
def spin(b,p,t,w=26): b.at(p,(.18,.1,1,t*w))
def eve(st='N',fill=.9,crowd=None):
    sky('#ffd3a3','#3d73cf',.95);R=[]
    for s in st: R+=stand(s,crowd=crowd or (('crowd_blue_0','crowd_mixed_0','crowd_blue_1','crowd_mixed_1') if s in 'NE' else ('crowd_yellow_0','crowd_blue_1','crowd_yellow_1','crowd_mixed_0')))
    light('SUN',(-14,-9,16),(0,0,0),3.1,'#fff0d8',angle=.06);light('SUN',(9,14,8),(0,0,0),fill,'#bcd4ff',shadow=False);pitch('pitch');return R
def wallmen(): return [Man(b,skin=s,hair=h,number=n,**FRA) for b,s,h,n in (('toon-p5','#f4d3b4','#1c1a1a',8),('toon-p1','#c98e62','#1b1310',14),('toon-p6','#eab58c','#5b3a1f',15),('toon-p2','#f0c6a0','#2a1a10',7))]
def fold(m,t,k):
    """ducks: k 0 standing .. 1 bent double with both hands over his head"""
    m.pose('sit_down',.5*k,look=(0,-14*k),curl=.12,plant=True)
    if k>.05:
        for sd,g in (('L',1),('R',-1)): a=m.joint('LeftHand' if g>0 else 'RightHand');T=m.near('Head',(g*.105,-.02,.135));P=m.near('Head',(g*1.,-.35,.1))-m.joint('Head');m.reach(sd,a.lerp(T,ease(min(1,k*1.25))),P)
def boy(): return Man('toon-k1',**BOY)
BX,BY=8.35,54.3
# ------------------------------------------------------------------ shots
def s_duck(d):
    R=eve('N');k=boy();b=Ball('ball_modern');light('AREA',(6.6,50.6,2.4),(BX,BY,1.1),70,'#fff2e0',1.6,shadow=False)
    def fr(t):
        bounce(R,t,.04);x=ease(rng(t,.42,.78));k.at(BX,BY,-6);fold(k,t,x)
        if x<.05: k.pose('idle',t,look=(6,-2))
        k.feel(None if t<.12 else 'shock' if x<.85 else 'worry');b.o.hide_render=True;q=ease(rng(t,0,.5));cam(mix((BX-.25,51.0,1.18),(BX-.12,51.85,1.0),q),mix((BX,BY,1.22),(BX,BY,.82),ease(rng(t,.42,.9))),38,shake=.012,t=t,f=2.6)
    return fr
def s_past(d):
    R=eve('SE');goal(52.5,1,back=False);n=SoftNet();k=boy();b=Ball('ball_modern');W_=wallmen();kk=Man('toon-p3',**KK);tr=Trail([way(i/120) for i in range(121)],.035,'#ffffff',1.,.4);E_=way(1.)
    def fr(t):
        bounce(R,t,.04);hit=1.42;x=rng(t,0,hit);u=mix(.26,1.,x**.9);w=t-hit;p=way(u) if w<0 else Vector((E_.x-.1*w,E_.y+.55*out(min(1,w/.12))*math.exp(-max(0,w-.12)*3),max(.11,E_.z-1.6*w*w)));n.at(p.x,p.z,0 if w<0 else p.y-E_.y+.02);spin(b,p,t);b.o.scale=(.11*1.4,)*3;tr.at(u,max(0,u-.15) if w<0 else 1);k.at(BX,BY,-4);fold(k,t,ease(rng(t,.30,.62)));k.feel('shock')
        for i,m in enumerate(W_): m.at(.55+i*.62,WALL,180).pose('idle',t+i)
        kk.at(1.3,18.6,180).pose('idle',t);q=ease(rng(t,.62,1.35));c=Vector(mix((BX+.5,58.1,1.85),(BX+.1,58.4,1.75),q));cam(c,(mix(p.x-.4,p.x+.35,q),p.y,mix(1.3,.95,q)),mix(31,24,q),shake=.02,t=t,focus=mix((BX,BY,1.),p,ease(rng(t,.5,.9))),f=4)
    return fr
def s_net(d):
    R=eve('SW');goal(52.5,1,back=False);n=SoftNet();b=Ball('ball_modern');g=Man('toon-p7',**GK);hit=Vector((1.45,54.32,.86));light('AREA',(-1.5,55.6,3.),(1.2,52,1.2),120,'#fff2e0',2.,shadow=False)
    def fr(t):
        bounce(R,t,.05);a=.34;x=rng(t,0,a);w=t-a
        if w<0: p=Vector((3.5,52.4,.86)).lerp(hit,x);spin(b,p,t);n.at(hit.x,hit.z,0)
        else: k=.62*math.exp(-w*1.5)*abs(math.cos(min(w*4.2,1.57+9)))if False else .6*(out(min(1,w/.12)))*math.exp(-max(0,w-.12)*2.6);z=max(.11,hit.z-.5*2.6*max(0,w-.16)**2);dy=k*.92-.0;p=Vector((hit.x-.12*min(w,1),hit.y-.05+dy*(1 if w<.5 else 1),z));p.y=min(p.y,54.5+dy);spin(b,p,min(t,a)+.4*(1-math.exp(-w*2)));n.at(p.x,p.z,k)
        g.at(-.35,51.75,0).pose('idle',t*.8,look=(64*ease(rng(t,.95,1.5)),-6*ease(rng(t,.95,1.5))),turn=[('Spine01',(0,0,1),16*ease(rng(t,1.,1.6)))]);g.feel(None if t<1.05 else 'shock');q=ease(t/d);cam(mix((.95,58.9,1.2),(.45,57.7,1.42),q),mix((.85,53,1.02),(.35,52.3,1.25),q),26,shake=.012+.03*math.exp(-max(0,w)*5)*(w>0),t=t*(1 if w<0 else 1),f=4,focus=(1.6,53.6,1))
    return fr
def s_far(d):
    R=eve('N');goal(52.5,1);W_=wallmen();g=Man('toon-p7',**GK);kk=Man('toon-p3',**KK);b=Ball('ball_modern');blades(1.6,17,2.6,12000);T=title3d('35 METRES',2.7,(.7,42,5.0),'#ffffff','#0b2145',.3);ln=Trail([(1.6+(-.2)*i/20,18+i*34/20,.05) for i in range(21)],.075,'#ffe14a',1.1)
    def fr(t):
        bounce(R,t,.05);b.at((*B0,.11),(1,0,0,.4));ln.at(out(rng(t,.25,1.0)));show(T,t>.62);s=1.9*0+1*(.7+.3*out(rng(t,.62,.85)));T.scale=(s,)*3
        for i,m in enumerate(W_): m.at(.35+i*.62,WALL,0).pose('idle',t+i*.7)
        g.at(-.3,51.6,0).pose('ready_shuffle',t);kk.at(.35,17.2-t*.35,170).pose('idle',t,look=(-14,-12));q=ease(t/d);cam(mix((2.05,14.7,.34),(1.75,12.4,2.0),q),mix((1.2,27,.9),(.95,40,2.5),q),mix(28,30,q),shake=.012,t=t,focus=mix((1.6,17.5,.1),(1,30,1),ease(rng(t,.2,.9))),f=5)
    return fr
def s_run(d):
    R=eve('S');k=Man('toon-p3',**KK);b=Ball('ball_modern');blades(1.6,17.6,2.4,15000);light('AREA',(3.4,17.5,2.4),(1.6,12,1.1),130,'#fff2e0',2.,shadow=False)
    def fr(t):
        bounce(R,t,.05);b.at((*B0,.11),(1,0,0,.4));y=mix(8.6,15.2,rng(t,0,d));k.at(1.5,y,180).pose('sprint',t*1.02,look=(0,-6));k.feel('angry');cam(mix((1.95,19.4,.34),(1.85,19.1,.24),t/d),mix((1.5,12,.95),(1.52,14.4,.86),ease(t/d)),mix(34,30,t/d),shake=.03,t=t,focus=(1.5,y,1.1),f=3.2)
    return fr
def s_strike(d):
    R=eve('E');k=Man('toon-p3',**KK);b=Ball('ball_modern');blades(1.7,17.4,1.6,17000,.04);tr=Trail([way(i/90) for i in range(91)],.02,'#ffffff',1.,.35);light('AREA',(3.6,16.6,1.8),(1.6,17.3,.3),90,'#fff2e0',1.4,shadow=False);g=random.Random(3);bits=[(box((.012,.05,.008),mat('#5fae45',.9,key='bit'),(0,0,-1)),g.uniform(-.7,1.3),g.uniform(.4,1.7),g.uniform(.7,2.0),g.uniform(0,6)) for _ in range(26)]
    def fr(t):
        bounce(R,t,.04);c=.62;tt=1.40+(t-c)*(.42 if t<c+.5 else .42);k.at(B0[0]-.02,B0[1]-2.27,180).pose('mocap_kick_l',tt,loop=False);k.feel('shout');w=t-c
        if w<0: b.at((*B0,.11),(1,0,0,.4));b.o.scale=(.11,)*3;tr.at(0)
        else: u=min(.3,.012+w*.13);p=way(u);spin(b,p,w,22);s=math.exp(-w*9)*.26;b.o.scale=(.11*(1+s*.5),.11*(1-s),.11*(1+s*.5));tr.at(u,max(0,u-.10))
        for o,vx,vy,vz,a in bits: q=max(0,w)*.8;o.location=(B0[0]+vx*q,B0[1]+vy*q*.9,(.04+vz*q-4.4*q*q) if w>0 else -1);o.rotation_euler=(a+q*9,a+q*7,a)
        q=ease(rng(t,c+.05,d));cam(mix((3.05,16.9,.26),(2.55,16.2,.38),q),mix((1.62,17.38,.24),(2.5,20.2,.62),q),mix(44,34,q),shake=.012+.03*math.exp(-abs(w)*7),t=t,focus=mix((1.6,17.4,.2),(2.3,19.5,.6),q),f=2.4)
    return fr
def s_wide(d):
    R=eve('N');goal(52.5,1);W_=wallmen();g=Man('toon-p7',**GK);b=Ball('ball_modern');tr=Trail([way(i/90) for i in range(91)],.02,'#ffffff',1.,.45);ky=boy()
    def fr(t):
        bounce(R,t,.05);u=mix(.09,.58,rng(t,0,d)**.9);p=way(u);spin(b,p,t,24);b.o.scale=(.11*1.25,)*3;tr.at(u,max(0,u-.13));j=rng(t,.0,.62)
        for i,m in enumerate(W_): m.at(1.05+i*.6,WALL,0).pose('mocap_header_stand',.25+j*.62+i*.03,loop=False);m.feel('shock' if i%2 else 'worry')
        g.at(-.3,51.6,0).pose('ready_shuffle',t);ky.at(BX,BY,0).pose('idle',t);c=way(max(0,u-.10));q=ease(rng(t,.12,d));b.o.scale=(.11*mix(1.25,2.1,q),)*3;cam((mix(c.x-.55,5.0,q),mix(c.y-1.5,p.y-13.,q),mix(c.z+.5,3.0,q)),(mix(p.x-.55,5.0,q),p.y+mix(6,12,q),mix(1.45,1.0,q)),mix(24,25,q),shake=.025,t=t,focus=p,f=6)
    return fr
def s_still(d):
    R=eve('N');goal(52.5,1);g=Man('toon-p7',**GK);light('AREA',(1.5,48.6,2.6),(0,51.6,1.4),90,'#fff2e0',1.6,shadow=False)
    def fr(t):
        bounce(R,t,.04);g.at(0,51.6,0).pose('idle',t,look=(mix(4,34,ease(rng(t,.1,.7))),3));g.feel('look_l' if t<.62 else 'flat' if t<.74 else 'smug');q=ease(t/d);cam(mix((-.45,48.4,1.5),(-.2,49.3,1.55),q),(.05,51.6,1.42),36,shake=.01,t=t,f=2.8)
    return fr
def lab(): kib.FOG[0]=None;sky('#7fd8f2','#1b98cf',1.);cyc('#1ca6d9');light('AREA',(-3.5,-3,5),(0,0,1.3),420,'#ffffff',2.4);light('AREA',(4,-2,2.5),(0,0,1.3),120,'#d5f0ff',2.,shadow=False)
def streams(lift,n=9,z=1.):
    """air lines past the ball seen from behind it: they come at us, wrap round it, and leave to the right when it spins"""
    O=[]
    for i in range(n):
        x0=mix(-1.9,1.9,i/(n-1));P=[]
        for k in range(61):
            y=mix(5.4,-3.2,k/60);r=.98;f=x0*(1+.62*math.exp(-(y/1.05)**2)/(abs(x0)+.55)) if abs(x0)>.01 else (.9*math.exp(-(y/1.)**2));bend=lift*(1/(1+math.exp((y+.35)*2.2)))*(.55+.25*max(0,-y));P.append(((f+bend)*z,y*z,1.35+.12*math.sin(i*2.1)))
        O.append([Trail(P,.032,'#ffffff',1.1) for _ in range(3)])
    return O
def flow(O,t,v=.42):
    for i,g in enumerate(O):
        for j,tr in enumerate(g): a=(t*v+j/3+i*.137)%1;b=min(1,a+.20);tr.at(b,a)
def s_air(d):
    lab();r=D.objects.new('h',None);kib.S.collection.objects.link(r);b=Ball('ball_modern',r=.9,rough=.3);O=streams(0.);A=streams(1.);rings=[]
    for h,rr in ((1.35,1.12),(1.66,1.02),(1.04,1.02)): rings.append([Trail([(math.cos(a/40*4.2+q*2.094)*rr,math.sin(a/40*4.2+q*2.094)*rr,h) for a in range(41)],.04,'#bff3ff',1.15) for q in range(3)])
    def fr(t):
        b.at((0,0,1.35),(.12,.05,1,t*5.4));on=ease(rng(t,1.42,1.75));f=t>1.55;flow(A if f else O,t);[tr.at(0) for g in (O if f else A) for tr in g]
        for g in rings:
            for q,tr in enumerate(g): u=(t*.9+q*.33)%1;tr.at(min(1,u+.28),u) if t>1.42 else tr.at(0)
        q=ease(t/d);cam(mix((.9,-6.2,2.5),(-.5,-5.6,3.5),q),(0,.1,1.25),27,f=8)
    return fr
def s_push(d):
    lab();b=Ball('ball_modern',r=.66,rough=.3);O=streams(1.,9,.74);m=mat('#ff5a3c',.45,glow=.35,key='arw');a=arrow(1.25,.40,.60,m,.2);T=title3d('PUSH',.62,(0,0,3.),'#ffffff','#b3271a',.14,rot=(70,0,0))
    def fr(t):
        x=mix(-.15,-.95,ease(rng(t,.5,1.9)));b.at((x,0,1.35),(.12,.05,1,2+t*5.4));flow(O,t);s=out(rng(t,.14,.36));a.scale=(max(.01,s),)*3;a.location=(x+2.02-.10*math.sin(t*9),0,1.42);a.rotation_euler=(math.radians(35),0,math.pi);T.location=(x+1.5,.1,2.12);show(T,t>.36);q=ease(t/d);cam(mix((.1,-5.9,4.4),(-.05,-6.3,4.5),q),(.05,.1,1.3),26,f=8)
    return fr
class Bars:
    """two gauges at the top of the picture: SPEED and BEND"""
    def __init__(s):
        s.r=D.objects.new('hud',None);kib.S.collection.objects.link(s.r);k=lambda c,g=1.: flat(c,g);s.f=[]
        for i,(n,c) in enumerate((('SPEED','#ffe14a'),('BEND','#ff5a3c'))):
            y=-.078*i;box((.50,.066,.001),k('#0b1c33',.6),(.0,y,-.001),parent=s.r);words3d(n,.047,k('#ffffff'),(-.085,y-.001,.004),(0,0,0),0,parent=s.r,align='RIGHT');s.f.append((box((1,.042,.001),k(c),(0,y,.002),parent=s.r),y))
    def at(s,sp,be,d=1.):
        for (o,y),v in zip(s.f,(sp,be)): w=.295*max(.01,v);o.scale=(w,1,1);o.location=(-.062+w/2,y,.002)
        stick(s.r,0,.66,d,.78)
def s_fast(d):
    R=eve('E');b=Ball('ball_modern');H=Bars();tr=Trail([(1.,i*1.4,1.25) for i in range(-12,40)],.05,'#ffffff',1.,.45);y0=8.
    def fr(t):
        bounce(R,t,.04);y=y0+t*15;p=Vector((1.,y,1.25));spin(b,p,t,30);b.o.scale=(.11,)*3;u=(y/1.4+12)/51;tr.at(u,u-.05);H_=ease(t/d);cam((-2.15+.4*H_,y-1.5+.8*H_,1.05),(1.05,y+.12,1.27),40,shake=.03,t=t*2.,focus=p,f=2.);H.at(1-.03*math.sin(t*20),.05,2.9)
    return fr
def topview(): 
    sky('#cfe3ff',strength=.8);light('SUN',(-14,-9,22),(0,0,0),3.4,'#fff4e4',angle=.05);pitch('pitch');goal(52.5,1);return stand('N',crowd=('crowd_blue_0','crowd_mixed_0','crowd_blue_1','crowd_mixed_1'),roof=False)
def s_line(d):
    topview();W_=wallmen();g=Man('toon-p7',**GK);kk=Man('toon-p3',**KK);b=Ball('ball_modern',r=.34);P=[way(i/120)+Vector((0,0,.2)) for i in range(121)];tr=Trail(P,.15,'#ffe14a',1.1);H=Bars();ky=boy()
    def fr(t):
        u=.02+.47*ease(rng(t,.0,d));p=way(u)+Vector((0,0,.35));spin(b,p,t,12);b.o.scale=(.34,)*3;tr.at(u)
        for i,m in enumerate(W_): m.at(.35+i*.62,WALL,0).pose('idle',t+i)
        kk.at(1.2,18.4,180).pose('idle',t);g.at(-.2,51.4,0).pose('ready_shuffle',t);ky.at(BX,BY,0).pose('idle',t);q=ease(t/d);cam(mix((2.6,9.5,25),(3.4,20.,25),q),mix((2.4,28.,0),(3.2,34.,0),q),25,f=16,shake=.02,t=t);H.at(mix(1,.72,rng(t,.3,d)),mix(.04,.16,rng(t,.3,d)),6.)
    return fr
def s_slow(d):
    R=eve('W');b=Ball('ball_modern');H=Bars()
    def fr(t):
        bounce(R,t,.04);u=mix(.50,.60,rng(t,0,d));p=way(u);spin(b,p,t,15);b.o.scale=(.11,)*3;q=ease(t/d);cam((p.x+mix(1.5,1.05,q),p.y-mix(.9,1.5,q),p.z+mix(.1,.35,q)),(p.x,p.y+.05,p.z),44,f=2.,focus=p);H.at(mix(.70,.42,ease(t/d)),mix(.18,.36,ease(t/d)),1.6)
    return fr
def s_tight(d):
    topview();W_=wallmen();g=Man('toon-p7',**GK);b=Ball('ball_modern',r=.34);tr=Trail([way(i/120)+Vector((0,0,.2)) for i in range(121)],.15,'#ffe14a',1.1);a0=way(.45);a1=way(.47);dr=(a1-a0).normalized();ghost=[Trail([a0+dr*(j*1.25)+Vector((0,0,.0)),a0+dr*(j*1.25+.7)],.09,'#ffffff',1.,.75) for j in range(1,11)];H=Bars();ky=boy()
    def fr(t):
        u=mix(.45,.975,rng(t,.1,d-.25)**1.12);p=way(u)+Vector((0,0,.35));spin(b,p,t,12);b.o.scale=(.34,)*3;tr.at(u)
        for j,o in enumerate(ghost): o.at(1 if t>.18+j*.05 else 0)
        for i,m in enumerate(W_): m.at(.35+i*.62,WALL,0).pose('idle',t+i)
        g.at(-.2,51.4,0).pose('ready_shuffle',t);ky.at(BX,BY,0);fold(ky,t,ease(rng(t,1.0,1.4)));q=ease(t/d);cam(mix((3.6,27.,21),(4.0,39.,15.5),q),mix((3.6,42.,0),(3.9,51.5,0),q),26,f=16,shake=.02,t=t);v=rng(t,0,d-.2);H.at(mix(.42,.16,v),mix(.36,1.,v),6.)
    return fr
def s_swing(d):
    R=eve('N');goal(52.5,1);b=Ball('ball_modern');tr=Trail([way(i/120) for i in range(121)],.03,'#ffffff',1.,.5);g=Man('toon-p7',**GK);k=boy()
    def fr(t):
        bounce(R,t,.05);x=rng(t,0,d);u=mix(.665,.962,x**.95);p=way(u);spin(b,p,t,16);b.o.scale=(.11*1.3,)*3;tr.at(u,max(0,u-.16));g.at(1.5,51.6,0).pose('idle',t,look=(30,0));g.feel('look_l');k.at(BX,BY,0);fold(k,t,1.);q=ease(x);cam(mix((5.7,37.2,1.9),(5.0,40.6,1.45),q),mix((6.3,52,1.35),(4.9,53,1.05),q),mix(27,30,q),shake=.02,t=t,focus=p,f=5)
    return fr
def s_post(d):
    R=eve('N');O=goal(52.5,1);post=O[1];b=Ball('ball_modern');light('AREA',(1.6,50.4,1.6),(3.6,52.5,.8),50,'#fff2e0',1.,shadow=False);h=Vector((3.52,52.42,.84))
    def fr(t):
        bounce(R,t,.04);c=.2;w=t-c;p=Vector((4.55,51.1,.95)).lerp(h,min(1,t/c)) if w<0 else h+Vector((-1.35*w*1.6,1.1*w*1.5,-.35*w));spin(b,p,t,14);b.o.scale=(.11,)*3;post.location.x=3.72+(.018*math.exp(-w*7)*math.sin(w*70) if w>0 else 0);cam((2.55,50.55,.62),(3.45,52.45,.92),40,shake=.01+(.05*math.exp(-w*8) if w>0 else 0),t=t*3,focus=(3.6,52.4,.84),f=2.4)
    return fr
def s_in(d):
    R=eve('NE');goal(52.5,1,back=False);n=SoftNet();b=Ball('ball_modern');g=Man('toon-p7',**GK);hit=Vector((1.55,54.32,.66));light('AREA',(-2.8,49.4,2.4),(-.6,51.4,1.5),80,'#fff2e0',1.4,shadow=False)
    def fr(t):
        bounce(R,t,.16 if t>.3 else .04,2.2);a=.26;w=t-a
        if w<0: p=Vector((3.3,52.7,.82)).lerp(hit,rng(t,0,a));spin(b,p,t);n.at(hit.x,hit.z,0)
        else: k=.6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);z=max(.11,hit.z-1.4*max(0,w-.14)**2);p=Vector((hit.x-.1*w,54.24+k*.9,z));spin(b,p,a+.3*(1-math.exp(-w*2)));n.at(p.x,p.z,k)
        g.at(-.75,51.2,-34).pose('idle',t*.7,look=(-10+88*ease(rng(t,.34,.62)),-5));g.feel('flat' if t<.5 else 'shock');q=ease(t/d);cam(mix((-1.95,48.2,1.55),(-1.75,48.65,1.55),q),mix((.35,52.6,1.18),(.2,52.5,1.25),q),28,shake=.012,t=t,focus=(-.6,51.4,1.5),f=6)
    return fr
def s_closer(d,miss=1.6):
    topview();g=Man('toon-p7',**GK);G=Trail([way(i/120)+Vector((0,0,.2)) for i in range(121)],.15,'#7dff6a',1.05);Q=_flight(y0=33.2,x0=.9,end=24.);z_=lambda u:way(u,Q,1.5,1.2)+Vector((0,0,.25));N_=Trail([z_(i/100) for i in range(101)],.17,'#ff4b3a',1.1);b=Ball('ball_modern',r=.36);k=Man('toon-p3',**KK);A=title3d('35 M',2.25,(9.5,37.5,.6),'#7dff6a','#0f3d1c',.2,rot=(40,0,0));C=title3d('20 M',2.5,(-2.3,36.4,.6),'#ff6a55','#5c0d16',.2,rot=(40,0,0));m=flat('#ff4b3a',1.1);X=[box((2.6,.5,.2),m,(9.6,55.2,1.),(0,0,a)) for a in(45,-45)]
    def fr(t):
        G.at(1.);u=out(rng(t,.72,miss))*1.;N_.at(u);p=z_(u);spin(b,p,t,12);b.o.scale=(.36,)*3;k.at(.5,33.9 if t>.0 else 17.,180).pose('mocap_kick_l',min(2.2,.9+t*.9),loop=False);k.root.location=(.9,33.2-2.2,0);g.at(-.2,51.4,0).pose('ready_shuffle',t);show(A,True);show(C,t>.35);s=.7+.3*out(rng(t,.35,.55));C.scale=(s,)*3;[setattr(o,'hide_render',t<miss+.02) for o in X];q=ease(t/d);cam(mix((2.9,17.,29),(3.3,24.,27),q),mix((2.7,38.,0),(3.0,41.,0),q),25,f=16,shake=.02,t=t)
    return fr
def s_peek(d):
    R=eve('N');k=boy();light('AREA',(6.6,50.6,2.4),(BX,BY,1.1),70,'#fff2e0',1.6,shadow=False)
    def fr(t):
        bounce(R,t,.16,2.2);x=1-ease(rng(t,.12,.6));k.at(BX,BY,-6);fold(k,t,x)
        if x<.05: k.pose('idle',t,look=(-34,-4))
        k.feel('worry' if t<.3 else 'oh');cam((BX-.12,mix(51.85,51.3,ease(t/d)),mix(1.0,1.15,ease(t/d))),(BX,BY,mix(.82,1.18,ease(rng(t,.1,.7)))),38,shake=.012,t=t,f=2.6)
    return fr
def cover():
    kib.FOG[0]=None;sky('#7fd8f2','#1b98cf',.8);cyc('#1ca6d9');light('AREA',(-2.6,-3.,3.6),(0,0,1.1),210,'#fff4e2',2.);light('AREA',(2.6,1.4,2.4),(0,0,1.1),170,'#d5f0ff',1.4,shadow=False);k=boy();b=Ball('ball_modern',r=.11);k.at(-.10,.1,-6).pose('ready_shuffle',.3,look=(-8,12),curl=.12,plant=True)
    for sd,g in (('L',1),('R',-1)): k.reach(sd,k.near('Head',(g*.155,-.02,.075)),k.near('Head',(g*1.,-.2,.0))-k.joint('Head'))
    k.feel('shock');b.at((.30,-.95,.86),(.3,.2,1,.8));cam((.06,-2.55,1.06),(.05,0,1.19),35,f=5,focus=(0,-.1,1.1))
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('closer')+1.15
    C=[('duck',s_duck,0),('past',s_past,1.52),('net',s_net,3.42),('far',s_far,s('far')-.1),('run',s_run,8.1),('strike',s_strike,9.2),('wide',s_wide,s('wide')-.05),('still',s_still,12.28),('air',s_air,s('see')-.06),('push',s_push,17.15),('fast',s_fast,s('fast')-.06),('line',s_line,21.35),('slow',s_slow,s('slow')-.04),('tight',s_tight,25.46),('swing',s_swing,s('back')-.06),('post',s_post,30.66),('in',s_in,31.28),('closer',s_closer,s('closer')-.06),('peek',s_peek,e('closer')+.2)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
