# 021 · The haircut that took everybody's mind off his leg (World Cup 2002). Facts in e021_triangle.json.
from sets import *
from mathutils.bvhtree import BVHTree
SK='#a8714a';HR='#15100e'
YEL=dict(shirt='#ffd21c',trim='#1f8a3b',shorts='#1f4fb5',socks='#ffffff',boots='#c9ced6',ink='#1f8a3b')
WHT=dict(shirt='#f4f4f2',trim='#17181b',shorts='#17181b',socks='#f4f4f2',boots='#17181b',ink='#17181b')
KG=dict(shirt='#6d7686',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#f4f4f2',long=True,number=1,ink='#ffffff')
def shell(m,rows,c,rough=.85):
    """a skin of hair laid on his real head shape. rows: lists of (turn from the front, height angle, thickness); at() it with wear()"""
    m.at(0,0,0).pose('idle',0);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();e=m.me.evaluated_get(dg);me=e.to_mesh();M=m.me.matrix_world;B=BVHTree.FromPolygons([M@v.co for v in me.vertices],[tuple(p.vertices) for p in me.polygons]);e.to_mesh_clear()
    J=m.joint('Head');C=m.near('Head',(0,-.01,.10));X=[(m.near('Head',a)-J)/m.scale for a in((1,0,0),(0,1,0),(0,0,1))];V=[];n=len(rows[0])
    for r in rows:
        for az,el,h in r:
            a,b=math.radians(az),math.radians(el);d=(X[0]*math.sin(a)*math.cos(b)-X[1]*math.cos(a)*math.cos(b)+X[2]*math.sin(b)).normalized();p=B.ray_cast(C+d*.7,-d)[0] or C+d*.16;p=p+d*h-J;V.append(tuple(p.dot(x)/m.scale/x.length for x in X))
    F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n-1)];o=obj(mesh(V,F),mat(c,rough,spec=.2,key='hair'+c),smooth=True);o.scale=(m.scale,)*3;m.hairs=getattr(m,'hairs',[])+[o];return o
def half_moon(m,low=20,w=50,tall=42,c=HR,th=.011):
    n=26;k=12;R=[]
    for j in range(k+1):
        v=j/k;r=[]
        for i in range(n+1): u=-1+2*i/n;top=tall*math.sqrt(max(0,1-u*u))**.9;edge=min(v,1-v)*top/7.;edge=min(1,edge,(1-abs(u))*7);r.append((u*w,low+v*top+2.5*u*u,-.006+(th+.006)*math.sqrt(max(0,edge))))
        R.append(r)
    return shell(m,R,c)
def bob(m,c):
    R=[]
    for j in range(15):
        el=88-j*10.5;R.append([(az,el,.034+.012*(j/14) if 0<i<30 else -.004) for i,az in enumerate([(62 if el<42 else 62-(el-42)*1.35)+(360-2*(62 if el<42 else 62-(el-42)*1.35))*q/30 for q in range(31)])])
    return shell(m,R,c,.7)
def wear(m):
    for o in getattr(m,'hairs',[]): m.on(o,'Head',(0,0,0))
def star(kit=YEL,moon=True,**k):
    m=Man('toon-p3',skin=SK,hair=HR,bald='clean' if moon else 'beard',**{**kit,**({'number':9} if kit is YEL else {}),**k})
    if moon: half_moon(m)
    return m
def kid(i):
    b,s,c,t=(('toon-k1','#c98d62','#ffd21c','#1f8a3b'),('toon-k2','#8f5a3a','#38a3e0','#ffffff'),('toon-k2','#eab890','#ff7d4a','#ffffff'),('toon-k1','#6b4029','#6fcf6a','#ffffff'))[i];m=Man(b,skin=s,hair=HR,bald='clean',shirt=c,trim=t,shorts='#1f4fb5',socks='#ffffff',boots='#17181b',chest=None);half_moon(m);return m
def mum(): m=Man('toon-p2',skin='#eab890',hair='#7a3f22',bald='clean',shirt='#b04fc0',trim='#ffffff',shorts='#2d3e66',legs='#2d3e66',socks='#2d3e66',boots='#f4f4f2',long=True,chest=None);bob(m,'#7a3f22');return m
def reporter(i):
    b,s,h,c=(('toon-mgr2','#8f5a3a','#17110f','#2a3a5e'),('toon-mgr','#e6b48e','#8d8d92','#5a4636'),('toon-mgr3','#d9a079','#3a2418','#44604a'),('toon-mgr2','#e6b48e','#5a3a22','#6a2f3a'))[i];return Man(b,skin=s,hair=h,suit=c)
def mic(c):
    k=mat('#17181b',.4,key='mic');return under([cyl(.016,.17,k,(0,0,.0)),sph(.036,mat('#2b2d33',.95,key='foam'),(0,0,.115),sc=(1,1,1.15)),box((.062,.062,.055),mat(c,.5,key='mf'+c),(0,0,.045),bev=.006)])
def aim(o,p,tgt,off=.075):
    d=(Vector(tgt)-Vector(p)).normalized();o.location=Vector(p)+d*off;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
def clippers(): return under([box((.045,.05,.15),mat('#1d2433',.35,key='clp'),(0,0,0),bev=.014),box((.05,.02,.035),mat('#d5dae2',.25,.8,key='clb'),(0,0,.09),bev=.003),box((.012,.054,.04),mat('#ff4b3a',.4,key='clr'),(0,0,-.01))])
def cup(s=1.):
    g=mat('#f4b92e',.22,.75,glow=.16,rim=.5,key='gold');gr=mat('#1f8a4d',.35,key='malach');o=under([cyl(.075,.04,g,(0,0,.02)),cyl(.073,.02,gr,(0,0,.05)),cyl(.07,.03,g,(0,0,.075)),cyl(.068,.018,gr,(0,0,.098)),cyl(.062,.15,g,(0,0,.18),r2=.036),cyl(.036,.11,g,(0,0,.305),r2=.078),sph(.088,g,(0,0,.405))]+[tube([(math.cos(a0+i*.32)*(.068-.026*math.sin(i/11*3.1416)+.012*i/11),math.sin(a0+i*.32)*(.068-.026*math.sin(i/11*3.1416)+.012*i/11),.11+.024*i) for i in range(12)],.013,g) for a0 in(0,2.09,4.19)]);o.scale=(s,)*3;return o
def strap(m,s=1.):
    w=mat('#f7f7f5',.9,key='strap');return under([cyl(.117,.15,w,(0,0,0)),cyl(.119,.018,mat('#ff4b3a',.7,key='strapr'),(0,0,.035)),cyl(.119,.018,mat('#ff4b3a',.7,key='strapr'),(0,0,-.035))])
def onleg(o,m):
    a=m.joint('LeftUpLeg');b=m.joint('LeftLeg');d=(a-b).normalized();o.location=a.lerp(b,.86);o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');return o.location.copy()
def arena(st='N',cr=('crowd_yellow_0','crowd_mixed_0','crowd_yellow_1','crowd_green_0')):
    sky('#9fd0ff','#2a63c9',.85);light('SUN',(-8,-12,14),(0,0,0),3.1,'#fff3da',angle=.05);light('SUN',(9,7,8),(0,0,0),1.,'#bcd8ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=9,crowd=cr,board='#1b4f9e')
    return R
def bathroom():
    kib.FOG[0]=None;sky('#dff3f5','#9fd4dd',.8);light('AREA',(-1.6,-1.8,2.9),(0,.4,1.4),42,'#fff6e8',1.2);light('AREA',(1.8,-1.,2.2),(0,.6,1.4),32,'#d5f0ff',1.2,shadow=False)
TL=lambda:mat(tex=tx('tiles'),rough=.35,uvscale=(1.6,1.6),key='tilew')
def spin(b,p,t,w=12): b.at(p,(1,.15,0,t*w));return b
# ---------------------------------------------------------------- the shots
def s_look(d):
    R=arena('N');m=star()
    def fr(t):
        bounce(R,t,.06);m.at(0,30,6).pose('idle',t,look=(mix(-34,-18,ease(t/.9)),mix(12,6,ease(t/.9))));m.feel('smug' if t<1.0 else 'grin');wear(m);q=ease(t/d);cam(mix((.28,28.55,1.86),(-.05,28.2,1.72),q),mix((0,30,1.66),(0,30,1.55),q),36,shake=.008,t=t,f=3.2)
    return fr
def s_hurt(d):
    R=arena('N');m=star(moon=False);s=strap(m)
    def fr(t):
        bounce(R,t,.03);m.at(0,30,-10).pose('idle',t,lean=mix(18,44,ease(t/.6)),look=(-14,mix(-10,-34,ease(t/.6))));p=onleg(s,m);m.reach('L',p+Vector((.05,-.11,.12)),(1,.3,.2));m.reach('R',p+Vector((-.17,-.10,.10)),(-1,.2,.1));m.feel('worry' if t<.5 else 'sad');q=ease(t/d);cam(mix((.75,26.7,.85),(.35,27.2,.95),q),mix((0,30,.95),(0,30,1.08),q),29,shake=.012,t=t,f=5)
    return fr
def s_semi(d):
    R=arena('N');m=star(moon=False);s=strap(m);A=title3d('WORLD CUP',.62,(0,31.6,3.05),'#ffffff','#0b2f4a',.12);B=title3d('SEMI-FINAL',.62,(0,31.6,2.38),'#ffe14a','#5b4300',.12)
    def fr(t):
        bounce(R,t,.08);y=30.6-.42*t;m.at(0,y,0).pose('slump_walk',t*.8,inplace=True);onleg(s,m);m.feel('worry');pop(A,t,.22);pop(B,t,.80);q=ease(t/d);cam(mix((.4,25.0,1.05),(-.2,24.6,1.1),q),(0,31,1.72),29,shake=.012,t=t,f=9)
    return fr
PRESS=((-.98,-.30,-64),(.98,-.34,64),(-.62,.72,-150),(.66,.70,150));MC=('#e23b3b','#2f7de0','#2fae5a','#f08a24')
def press(d,up,close):
    """reporters round him. up(t)=0 the microphones point at his leg, 1 at his hair"""
    R=arena('N');m=star(moon=up(9)>0);s=strap(m);P=[reporter(i) for i in range(3)];K=[mic(MC[i]) for i in range(3)];Q=((-.74,-.36,62),(.76,-.34,-64),(-.62,.50,128))
    def fr(t):
        bounce(R,t,.04);u=up(t);m.at(0,30,0).pose('idle',t,look=(-18,mix(6,2,u)));leg=onleg(s,m);wear(m);h=m.near('Head',(0,-.17,.22));m.feel(('sad' if u<.1 else 'oh' if u<.8 else 'grin') if up(9)>0 else 'worry')
        for i,(r,k) in enumerate(zip(P,K)):
            x,y,f=Q[i];r.at(x*(1+.20*u),30+y,f).pose('idle_relaxed',t+i,lean=mix(34,3,u),look=(0,mix(4,2,u)));a='L' if i==0 else 'R' if i==1 else 'R'
            lo=leg+Vector(((-.40,-.20,.10),(.40,-.20,.10),(-.40,.12,.16))[i]);hi=h+Vector(((-.38,-.14,-.10),(.38,-.14,-.08),(-.30,.22,.20))[i]);p=lo.lerp(hi,u)+Vector((0,-.10*math.sin(3.1416*u),.012*math.sin(t*5+i*2)));r.reach(a,p,(0,-.2,-1));aim(k,r.joint('LeftHand' if a=='L' else 'RightHand'),leg.lerp(h,u),.10);r.feel(('talk' if math.sin(t*11+i*2)>0 else 'talk2') if i!=1 or u<.5 else 'shock')
        close(t,u,m)
    return fr
def s_mics(d): return press(d,lambda t:0.,lambda t,u,m:cam(mix((.35,25.4,1.25),(-.15,26.0,1.05),ease(t/d)),mix((0,30,1.12),(0,30,.98),ease(t/d)),27,shake=.012,t=t,f=6,focus=(0,29.6,1.)))
def s_shave(d):
    bathroom();w=mat('#d9eef0',.6,key='bw');fm=mat('#b9854e',.6,key='frm');T_=TL();X,Z0,Z1=.62,.92,2.12
    for sx in(-1,1): plane(3.4,3.2,T_,(sx*(X+1.7),0,1.6),(90,0,0));box((.06,.07,Z1-Z0+.12),fm,(sx*(X+.03),-.02,(Z0+Z1)/2),bev=.012)
    plane(2*X,Z0,T_,(0,0,Z0/2),(90,0,0));plane(2*X,1.1,T_,(0,0,Z1+.55),(90,0,0));[box((2*X,.07,.06),fm,(0,-.02,z),bev=.012) for z in(Z0-.03,Z1+.03)]
    plane(7,4,mat('#bfe3e6',.8,key='far'),(0,2.6,1.6),(90,0,0));kt=dict(shirt='#f4f4f2',trim='#c9ced6',shorts='#1f4fb5',socks='#ffffff',boots='#17181b',chest=None);a=star(kt,moon=True);r0=star(kt,moon=False);r1=star(kt,moon=True);ca,cb=clippers(),clippers();a0=star(kt,moon=False);g=random.Random(4);H=[(box((.012,.004,.02),mat(HR,.9,key='cut'),(0,0,-9)),g.uniform(.0,1.5),g.uniform(-.10,.10),g.uniform(-.06,.06)) for _ in range(26)];light('AREA',(0,1.0,2.7),(0,1.0,1.5),22,'#ffffff',.8,shadow=False)
    def fr(t):
        sw=.95;th=t*2.6;off=(-.20+.0*th,-.02+.05*math.sin(th),.17+.04*math.sin(t*22)*.2)
        for i,(m,y,f,on) in enumerate(((a0,-.95,180,t<sw),(a,-.95,180,t>=sw),(r0,.95,0,t<sw),(r1,.95,0,t>=sw))):
            m.at(0,y,f).pose('idle',t,look=((14,4) if i>1 else (-14,4)),mirror=i>1);m.see(on);[show(o,on) for o in getattr(m,'hairs',[])];wear(m)
            if on: sd='R' if i<2 else 'L';q=-1 if i<2 else 1;p=m.near('Head',(q*(.27),-.03+.06*math.sin(th),.13));m.reach(sd,p,(q*(1 if i>1 else -1),0,-.6));m.grip((.35,.85) if sd=='R' else (.85,.35));aim(ca if i<2 else cb,m.joint('RightHand' if sd=='R' else 'LeftHand'),m.near('Head',(0,-.02,.22)),.08);m.feel('think' if t<sw else 'grin')
        J=(r0 if t<sw else r1).near('Head',(.12,-.05,.2))
        for o,t0,x,y in H: u=t-t0;o.location=(J.x+x*u*2,J.y-.1+y,J.z-1.9*u*u) if 0<u<.8 else (0,0,-9);o.rotation_euler=(u*9,u*7,0)
        q=ease(t/d);cam(mix((-.70,-2.95,1.72),(-.62,-2.6,1.70),q),mix((.10,.9,1.46),(.10,.9,1.52),q),34,shake=.008,t=t,f=7,focus=(0,.9,1.5))
    return fr
def s_front(d):
    bathroom();plane(7,4,TL(),(0,1.5,1.6),(90,0,0));kt=dict(shirt='#f4f4f2',trim='#c9ced6',shorts='#1f4fb5',socks='#ffffff',boots='#17181b',chest=None);m=star(kt);c=clippers();ar=arrow(.20,.05,.10,mat('#ffe14a',.5,glow=.5,key='arY'),.03)
    def fr(t):
        m.at(0,0,0).pose('idle',t,look=(mix(6,-20,ease(rng(t,0,.7))),mix(10,16,ease(rng(t,.3,.9)))));wear(m);m.reach('R',m.near('Spine01',(-.40,-.30,.10)),(-1,.2,-.8));aim(c,m.joint('RightHand'),m.near('Head',(-.35,-.3,.5)),.09);m.feel('smug' if t<.95 else 'grin');h=m.near('Head',(0,-.14,.24));q=ease(t/d)
        k=out(rng(t,.52,.74));ar.location=h+Vector((-.205+.015*math.sin(t*9),-.05,.12));ar.rotation_euler=(math.radians(90),math.radians(28),0);ar.scale=(max(.01,k),)*3;show(ar,t>.52);cam(mix((.32,-1.75,1.86),(0,-1.45,1.84),q),mix((-.02,0,1.58),(-.05,0,1.62),q),34,shake=.006,t=t,f=4,focus=h)
    return fr
def s_turn(d): return press(d,lambda t:ease(rng(t,.55,1.45)),lambda t,u,m:cam(mix((-.35,25.2,1.1),(.12,26.2,1.6),u),mix((0,30,1.02),(0,30,1.42),u),28,shake=.012,t=t,f=6,focus=(0,29.7,1.3)))
def s_hair(d): return press(d,lambda t:1.,lambda t,u,m:cam(mix((.38,26.6,1.86),(-.12,26.9,1.80),ease(t/d)),mix((0,30,1.55),(0,30,1.60),ease(t/d)),45,shake=.008,t=t,f=5,focus=(0,29.8,1.6)))
def s_won(d):
    R=arena('N');m=star();A=[Man('toon-p1',skin='#8f5a3a',hair='#17110f',**YEL,number=11),Man('toon-p6',skin='#d9a079',hair='#2a1a12',**YEL,number=6)]
    def fr(t):
        bounce(R,t,.2,2.4);m.at(0,44-2.6*t,0).pose('run',t);[m.reach(s,m.near('Spine01',(g*.62,-.10,.20+.05*math.sin(t*6))),(0,.4,-1)) for s,g in(('L',1),('R',-1))];m.feel('grin');wear(m)
        for i,a in enumerate(A): a.at((-.86,.88)[i],45.2-2.5*t-i*.4,0).pose('run',t+.2+i*.3);a.feel(('shout','grin')[i])
        y=44-2.6*t;cam((mix(.5,-.2,t/d),y-4.0,1.35),(0,y,1.25),28,shake=.02,t=t,f=5)
    return fr
def strike(d,c,h,x,side,front):
    """he hits it at c seconds; it goes in at h. front: seen from behind the net"""
    R=arena('S' if front else 'N');goal(52.5,1,back=False);n=SoftNet();m=star();k=Man('toon-p6',skin='#e6b48e',hair='#d9b36a',**KG);b=Ball('ball_classic');h=Vector(h);X=Vector((x,46.6,.11));hit=c+.24
    def fr(t):
        bounce(R,t,.06 if t<hit else .2,1.6 if t<hit else 2.4);m.at(x-.02,46.6-2.25,180).pose('mocap_kick_l',1.40+(t-c),loop=False);m.feel('shout' if t<hit else 'grin');wear(m);w=t-hit
        p=X if t<c else X.lerp(h,rng(t,c,hit)) if w<0 else Vector((h.x,h.y,max(.11,h.z-1.8*max(0,w-.12)**2)));kk=0 if w<0 else .6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);n.at(h.x,p.z if w>0 else 1.,kk);spin(b,(p.x,p.y+max(0,kk*.9-.05),p.z),min(t,hit),16);k.at(side*.55,51.3,0).pose('dive_left' if side<0 else 'dive_right',.25+max(0,t-c+.1)*.95,loop=False,inplace=True);k.feel('shock')
        q=ease(t/d)
        if front: cam(mix((.75,56.5,1.35),(.55,56.3,1.4),q),mix((x+.05,48,1.0),(x+.05,49,1.05),q),24,shake=.012+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=7,focus=(x,48,1.2))
        else: cam(mix((x+1.05,40.6,1.75),(x+.75,41.2,1.8),q),mix((x+.05,47,1.1),(h.x*.5,50,1.2),q),28,shake=.015+(.03*math.exp(-w*4) if w>0 else 0),t=t*1.5,f=7,focus=(x,45,1.1))
    return fr
def s_one(d): return strike(d,.22,(.80,54.3,.85),.35,-1,True)
def s_two(d): return strike(d,.26,(-1.9,54.3,.6),-.2,1,False)
def s_cup(d):
    R=arena('N');m=star();c=cup(.95);g=random.Random(2);CF=[(box((.07,.010,.05),flat(g.choice(['#ffd21c','#ffffff','#2fae5a','#5aa0ff']),1.),(0,0,0)),g.uniform(-2,2),g.uniform(28.6,33),g.uniform(0,4),g.uniform(.6,1.2)) for _ in range(60)]
    def fr(t):
        bounce(R,t,.16,2.4);j=ease(rng(t,.42,.8));m.at(0,30,0).pose('idle',t,look=(mix(-20,-38,j),mix(4,2,j)));p=m.near('Spine01',(0,-.34,mix(.0,-.10,j)));[m.reach(s,p+Vector((q*.13,.02,.03)),(q,.2,-.8)) for s,q in(('L',1),('R',-1))];c.location=p+Vector((0,-.05,-.08));wear(m);m.feel('grin' if j<.4 else 'oh' if j<.95 else 'worry')
        for o,x,y,z,v in CF: o.location=(x+.2*math.sin(t*2+z),y,(z-t*v)%4);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam(mix((-.35,27.0,1.5),(-.05,27.5,1.5),q),(0,30,1.36),30,shake=.008,t=t,f=5)
    return fr
def street():
    kib.FOG[0]=None;sky('#d8f3ff','#4fb0ee',.95);light('SUN',(-6,-9,10),(0,0,0),3.,'#fff3d6',angle=.05);light('SUN',(8,-4,6),(0,0,0),.9,'#cfe6ff',shadow=False);plane(40,30,mat('#b9b4a8',.95,key='pave'),(0,0,0));box((30,.4,7),mat('#f0a97a',.9,key='hwall'),(0,3.2,3.5));box((30,.44,.5),mat('#fff3e2',.9,key='hskirt'),(0,3.18,.25));box((1.9,1.9,.34),mat('#d8d2c4',.9,key='step'),(0,2.1,.17),bev=.02);box((1.3,.1,2.3),mat('#2f7d8c',.6,key='hdoor'),(0,2.98,1.45),bev=.02);box((1.5,.08,2.5),mat('#fff3e2',.9,key='hskirt'),(0,3.0,1.5))
    for x in(-1.9,1.9): box((1.2,.1,1.3),mat('#fff3e2',.9,key='hskirt'),(x,3.0,1.7));box((1.04,.1,1.14),mat('#8fd0ea',.2,key='hwin'),(x,2.96,1.7))
def horror(w,t): [w.reach(s,w.near('Head',(g*.185,-.055,-.12+.006*math.sin(t*9))),(g*.7,-.5,-1)) for s,g in(('L',1),('R',-1))]
def s_kids(d):
    street();K=[kid(i) for i in range(4)];w=mum()
    def fr(t):
        for i,k in enumerate(K): k.at((-.81,-.30,.30,.81)[i],(.0,.12,.05,.0)[i],(8,3,-3,-8)[i],.05*abs(math.sin(t*7+i*1.1))).pose('idle',t+i*.6,look=(-18,4));k.feel(('grin','smug','laugh','grin')[i]);wear(k)
        w.at(.0,1.5,0,.34).pose('idle_relaxed',t,look=(0,mix(4,12,ease(rng(t,.2,.6)))));horror(w,t);w.feel('shock');wear(w);q=ease(t/d);cam(mix((-.4,-4.6,1.72),(.12,-4.3,1.72),q),mix((0,.3,1.10),(0,.4,1.16),q),27,shake=.008,t=t,f=8,focus=(0,.3,1.1))
    return fr
def s_end(d):
    street();k=kid(0);w=mum();m=star()
    def fr(t):
        k.at(.06,-.55,0,.03*abs(math.sin(t*6))).pose('idle',t,look=(-18,4));k.feel('grin' if t<.8 else 'laugh');wear(k);w.at(.50,.35,-8).pose('idle_relaxed',t,look=(4,8));horror(w,t);w.feel('shock' if t<.7 else 'worry');wear(w)
        m.at(-.46,.30,12).pose('idle',t,look=(-22,2));p=m.near('Spine01',(0,-.30,.10));[m.reach(s,p+Vector((g*.035,0,.02*math.sin(t*8))),(g,.1,-.7)) for s,g in(('L',1),('R',-1))];m.grip(0.);m.feel('worry');wear(m);q=ease(t/d);cam(mix((.2,-3.75,1.42),(0,-3.45,1.36),q),mix((.02,.2,1.10),(.02,.2,1.04),q),29,shake=.008,t=t,f=7,focus=(0,0,1.3))
    return fr
def cover():
    kib.FOG[0]=None;sky('#8fe0a6','#1f9a4d',.85);cyc('#17a04a');light('AREA',(-2.2,-2.8,3.4),(0,0,1.4),190,'#fff4e2',1.8);light('AREA',(2.6,1.2,2.6),(0,0,1.4),170,'#e2ffe9',1.4,shadow=False);m=star();m.at(0,0,8).pose('idle',.3,look=(-24,9));c=clippers();m.reach('R',m.near('Head',(-.33,-.10,.02)),(-1,-.2,-.8));aim(c,m.joint('RightHand'),m.near('Head',(-.12,-.12,.24)),.085);m.grip((.35,.9));m.feel('smug');wear(m);cam((.05,-2.35,1.68),(0,0,1.66),36,f=5,focus=(0,-.15,1.6))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('look',s_look,0),('hurt',s_hurt,s('l2')-.08),('semi',s_semi,w('l2','and')-.05),('mics',s_mics,s('l3')-.08),('shave',s_shave,s('l4')-.08),('front',s_front,w('l4','except')-.06),('turn',s_turn,s('l5')-.08),('hair',s_hair,s('l6')-.08),('won',s_won,s('l7')-.08),('one',s_one,w('l7','Then')-.06),('two',s_two,w('l7','goals')-.02),('cup',s_cup,s('l8')-.08),('kids',s_kids,w('l8','to')-.06),('end',s_end,w('l8','copied')+.30)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
