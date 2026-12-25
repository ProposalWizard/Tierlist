# 030 · The robot camera that followed a bald linesman's head instead of the ball.
from sets import *
BLU=dict(shirt='#2456c8',trim='#ffffff',shorts='#ffffff',socks='#2456c8',boots='#17181b',ink='#ffffff')
WHT=dict(shirt='#f1f2f4',trim='#17181b',shorts='#17181b',socks='#f1f2f4',boots='#d8232f',ink='#17181b')
G_='#35ff6e'
P_=[('toon-p1','#8f5a3a','#17110f'),('toon-p2','#e2ab84','#6b4423'),('toon-p5','#c18a5e','#1b1310'),('toon-d1','#6b4029','#120e0c')]
def glow(c,g=1.15,a=None): m=flat(c,g,a);m.shadow_method='NONE';return m
def man(i,kit,n): b,s,h=P_[i%4];return Man(b,skin=s,hair=h,**{**kit,'number':n})
class Lino:
    """the bald linesman, with a shine on his head and his flag"""
    def __init__(s,flag=True,**k):
        s.m=Man('toon-p7',skin='#eab592',hair='#8a6242',bald='clean',shirt='#ffd92e',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#17181b',chest=None,**k);s.g=sph(1,glow('#ffffff',1.1,.8),seg=10);s.f=None
        if flag: s.f=under([cyl(.011,.62,mat('#f4f4f2',.5,key='stk'),(0,0,.24)),box((.30,.012,.24),mat('#ff6a1f',.7,key='flg'),(.16,0,.42))])
    def end(s):
        k=s.m.scale;s.m.on(s.g,'Head',(.05,-.075,.158));s.g.scale=(.030*k,.020*k,.012*k)
        if s.f: s.m.hold(s.f,'R',rot=(0,90,0))
def ground(st,front=None):
    sky('#d8f0ff','#2f8fe0',.95);light('SUN',(-14,-7,16) if st in 'E' else (14,-7,16) if st=='W' else (-9,-12,16),(0,0,0),3.3,'#fff3d6',angle=.05);light('SUN',(6,10,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');mat('#5f92cc',1,glow=.28,spec=0,key='bkw');return stand(st,rows=10,crowd=('crowd_mixed_0','crowd_blue_0','crowd_mixed_1','crowd_yellow_0'),roof=False,board='#123a7a')
def aim(m,clip,t,P,dn=0,w=1.,**k):
    """pose him, then turn his head so the face points at P"""
    m.pose(clip,t,**k);h=m.joint('Head');v=m.near('Head',(0,-1,0))-h;g=Vector(P)-h;dg=math.degrees;y=dg(math.atan2(g.y,g.x)-math.atan2(v.y,v.x));y=(y+180)%360-180;e=dg(math.atan2(v.z,math.hypot(v.x,v.y))-math.atan2(g.z,math.hypot(g.x,g.y)));return m.pose(clip,t,look=(max(-65,min(65,y))*w,max(-30,min(30,e))*w+dn),**k)
def target(word_='BALL'):
    """the green box the computer draws, always square to the camera. at(point, half size, shown 0..1)"""
    r=D.objects.new('tg',None);kib.S.collection.objects.link(r);m=glow(G_,1.15)
    for sx in(-1,1):
        for sy in(-1,1): box((.52,.075,.01),m,(sx*.74,sy*.96,0),parent=r);box((.075,.52,.01),m,(sx*.96,sy*.74,0),parent=r)
    if word_: words3d(word_,.62,m,(0,1.36,0),(0,0,0),depth=0,parent=r)
    def at(p,h,t=0.,u=1.):
        c=kib.S.camera;q=c.rotation_quaternion;p=Vector(p);d=(c.location-p).normalized();r.rotation_mode='QUATERNION';r.rotation_quaternion=q;r.location=p+d*.34;r.scale=(h*(1+.035*math.sin(t*9))*(1+1.2*(1-out(u))),)*3;[show(o,u>.02) for o in r.children]
    return at
def robot(loc,s=1.,pole=3.):
    """a camera on a pole with a glowing lens; call it with the point it looks at"""
    w=mat('#f2f4f7',.35,key='rbw');k=mat('#1b1f28',.3,key='rbk');h=under([box((.62,.72,.50),w,(0,.10,0),bev=.09),box((.50,.05,.38),k,(0,-.27,0),bev=.02),cyl(.185,.26,k,(0,-.38,0),(90,0,0)),cyl(.150,.012,flat(G_,1.2),(0,-.515,0),(90,0,0)),cyl(.118,.014,mat('#0a1020',.08,spec=1.,key='rbl'),(0,-.522,0),(90,0,0)),cyl(.045,.012,flat(G_,1.4),(0,-.532,0),(90,0,0)),sph(.022,flat('#ffffff',1.2),(-.05,-.53,.05),seg=8),sph(.032,flat('#ff3b30',1.4),(.2,-.30,.13),seg=8),box((.70,.42,.05),w,(0,-.14,.29),bev=.015)])
    h.location=loc;h.scale=(s,)*3;cyl(.055*s,pole,mat('#5d6675',.5,key='rbp'),(loc[0],loc[1]+.1*s,loc[2]-.26*s-pole/2));sph(.10*s,k,(loc[0],loc[1]+.1*s,loc[2]-.27*s))
    def look(p):
        d=Vector(p)-h.location;h.rotation_euler=(math.atan2(d.z,math.hypot(d.x,d.y)),0,math.atan2(d.x,-d.y))
        if d.z: h.rotation_euler.x=-math.atan2(d.z,math.hypot(d.x,d.y))
    look.h=h;return look
def top(m): return m.near('Head',(0,-.03,.02))
def s_lock(d):
    R=ground('E');L=Lino();A=target()
    def fr(t):
        bounce(R,t,.06);y=1.0-t*.55;aim(L.m.at(35.0,y,-78),'jog',t,(31,y-1.6,1.2));L.m.feel('think' if t<1.3 else 'look_l');L.end();q=ease(t/d);h=top(L.m);cam(mix((32.3,y-.35,2.05),(32.7,y-.25,2.0),q),(35,y,1.66),34,shake=.008,t=t,f=5,focus=h);A(h,.27,t,rng(t,.10,.30))
    return fr
def s_follow(d):
    R=ground('E');L=Lino();A=target();r=robot((30.9,.70,1.98),.55,3.);b=Ball('ball_classic',r=.13)
    def fr(t):
        bounce(R,t,.06);y=.0-t*.55;L.m.at(34.8,y,0).pose('walk',t*1.1);L.m.feel('happy');L.end();h=top(L.m);r(h);spin=(0,1,0,t*9);b.at((33.0,-.35+t*.35,.13),(1,0,0,t*6));q=ease(t/d);cam(mix((28.9,.62,2.12),(29.15,.52,2.10),q),(34.8,-.22,1.46),27,shake=.01,t=t,f=7,focus=(33,0,1.6));A(h,.30,t)
    return fr
def s_gone(d):
    R=ground('N');r=robot((.52,46.0,2.02),.95,2.6);m=Man('toon-p2',skin='#e2ab84',hair='#6b4423',shirt='#4b5563',trim='#2b3442',legs='#2b3442',boots='#17181b',chest=None);c=under([box((.34,.24,.26),mat('#1b1f28',.4,key='oc'),(0,0,0),bev=.02),cyl(.08,.2,mat('#1b1f28',.4,key='oc'),(0,-.2,0),(90,0,0))])
    def fr(t):
        bounce(R,t,.05);m.at(-.62-.10*t,46.6+t*.75,180-14).pose('slump_walk',t);m.feel('sad');m.hold(c,'L',(.1,0,0));r(mix((-1.2,43,1.2),(.2,41.5,1.7),ease(rng(t,.9,1.6))));q=ease(t/d);cam(mix((.15,41.7,1.55),(.05,42.2,1.6),q),(-.02,46.2,1.42),28,shake=.01,t=t,f=6)
    return fr
def s_robot(d):
    R=ground('N');r=robot((0,46,2.0),1.1,2.6)
    def fr(t): bounce(R,t,.05);r((mix(-2.2,.10,ease(rng(t,.1,.6))),43,mix(1.5,2.0,ease(rng(t,.1,.6)))));q=ease(t/d);cam(mix((.5,43.1,1.75),(.15,43.7,1.92),q),(0,46,1.90),31,shake=.01,t=t,f=5,focus=(0,45.5,2))
    return fr
def s_round(d):
    lab();L=Lino(False);b=Ball('ball_classic',r=.25);A=target(None);B=target(None);v=tick(.34);w=tick(.34)
    def fr(t):
        aim(L.m.at(.40,0,-4),'idle',t,(.0,-3,1.6));L.m.feel('look_r' if t<1.3 else 'think' if t<2.3 else 'worry');L.end();b.at((-.42,0,1.56),(.1,.2,1,t*1.5));q=ease(t/d);cam(mix((-.18,-3.65,1.62),(.10,-3.35,1.66),q),(0,0,1.50),27,f=9,focus=(0,0,1.6));A((-.42,0,1.56),.33,t,rng(t,.45,.7));B(top(L.m),.30,t,rng(t,.9,1.15))
        for o,x,t0 in((v,-.42,1.22),(w,.40,2.2)): o.location=(x,-.3,2.10);pop(o,t,t0)
    return fr
def s_bald(d):
    R=ground('E');L=Lino();st=under([box((.30,.008,.026),glow('#ffffff',1.4),(0,0,0),(0,a,0)) for a in(0,90)]+[box((.15,.008,.02),glow('#ffffff',1.4),(0,0,0),(0,a,0)) for a in(45,135)],-90)
    def fr(t):
        bounce(R,t,.05);aim(L.m.at(35,0,-90),'idle',t,(32,.1,1.6),mix(14,4,ease(rng(t,.7,1.0))));L.m.feel('flat' if t<.95 else 'smug');L.end();p=L.m.near('Head',(.06,-.13,.165));st.location=p;k=out(rng(t,.88,1.08))*(1-.55*rng(t,1.2,1.7));st.scale=(max(.01,k),)*3;show(st,t>.88);st.rotation_euler=(0,t*1.2,math.radians(-90));q=ease(t/d);cam(mix((32.6,.3,1.95),(33.05,.1,1.88),q),(35,0,1.60),34,shake=.008,t=t,f=5,focus=(35,0,1.6))
    return fr
def play(d,sg,close=False):
    """behind him the match goes one way; the box stays on his head. sg=-1: to the left of the picture"""
    R=ground('W');L=Lino();A=target();P=[man(0,BLU,9),man(1,WHT,4),man(2,BLU,7)];b=Ball('ball_classic',r=.17)
    def fr(t):
        bounce(R,t,.08);L.m.at(34.8,.0,90-sg*35 if False else 90);aim(L.m,'idle',t,(38,.25*sg,1.6),2);L.m.feel('look_l' if sg>0 else 'look_r');L.end();y0=-sg*1.6+sg*t*3.6;f=180 if sg>0 else 0
        for i,m in enumerate(P): m.at((28.4,27.6,29.3)[i],y0-sg*(0,1.5,2.9)[i],f).pose(('dribble_run','sprint','run')[i],t+i*.3);m.feel(('shout','angry','happy')[i])
        b.at((28.7,y0+sg*(.75+.12*math.sin(t*9)),.17),(sg*-1.,0,0,t*13));q=ease(t/d);cam(mix((38.7,-.15*sg,1.95),(38.4,.0,1.9),q),(34.8,0,1.42),27,shake=.01,t=t,f=10,focus=(34.8,0,1.6));A(top(L.m),.27,t)
    return fr
def s_left(d): return play(d,-1)
def s_right(d): return play(d,1)
def s_stay(d):
    R=ground('E');L=Lino();A=target();r=robot((33.55,.62,1.93),.55,2.)
    def fr(t):
        bounce(R,t,.05);aim(L.m.at(35.2,-.30,-90),'idle',t,mix((33,-1.6,1.5),(33.4,.6,1.9),ease(rng(t,.35,.6))));L.m.feel('think' if t<.5 else 'worry');L.end();h=top(L.m);r(h);q=ease(t/d);cam(mix((31.9,-.45,1.72),(32.2,-.30,1.74),q),(35,-.05,1.56),31,shake=.008,t=t,f=6,focus=(35,0,1.6));A(h,.27,t)
    return fr
def s_still(d):
    R=ground('E');L=Lino(False);A=target()
    def fr(t): bounce(R,t,.05);aim(L.m.at(35,0,-90),'idle',t+1,(33,.05,1.7),3);L.m.feel('flat' if t<.36 else 'look_l');L.end();q=ease(t/d);h=top(L.m);cam(mix((33.35,.10,1.86),(33.6,.05,1.84),q),(35,0,1.66),33,shake=.006,t=t,f=5,focus=h);A(h,.235,t)
    return fr
def s_goal(d):
    R=ground('N');goal(52.5,1,back=False);n=SoftNet();a=man(0,BLU,9);k=Man('toon-p6',skin='#d9a27c',hair='#2a1c12',shirt='#ff7d1f',trim='#17181b',shorts='#17181b',socks='#ff7d1f',long=True,number=1,gloves='#f4f4f4',boots='#17181b');b=Ball('ball_classic',r=.14);h=Vector((.95,54.3,1.35))
    def fr(t):
        hit=.26;w=t-hit;bounce(R,t,.06 if w<0 else .2,2.2);kk=0 if w<0 else .6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);p=Vector((.1,47.4,.3)).lerp(h,rng(t,-.05,hit)) if w<0 else Vector((h.x,h.y,max(.14,h.z-1.7*max(0,w-.12)**2)));n.at(h.x,p.z if w>0 else 1.3,kk);p.y+=max(0,kk*.9-.05);b.at(p,(-1,0,0,min(t,hit)*18));k.at(-.55,51.7,0).pose('mocap_dive_right',.35+t*.9,loop=False,inplace=True);k.feel('oh')
        a.at(-.38,47.5,180-20*rng(t,.2,.5)).pose('celebrate_jump',t*1.1,loop=False,inplace=True)
        for sd,g in(('R',-1),('L',1)): a.reach(sd,a.near('Head',(g*.5,-.02,.40+.05*math.sin(t*10))),(g*1.,.1,-.4))
        cam(mix((.9,42.7,1.5),(.5,43.3,1.55),ease(t/d)),(.12,50,1.30),27,shake=.014+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=8,focus=(.3,50,1.2))
    return fr
def room(): 
    kib.FOG[0]=None;sky('#ffe9c9','#e8b98a',.75);wl=mat('#3f8f8a',.9,key='wll');plane(9,7,mat('#a8713f',.7,key='flr'),(0,0,0));light('AREA',(-2.2,-1.6,3.2),(0,.4,1),170,'#fff0d8',2.);light('AREA',(2.4,-2.2,2.6),(0,0,1),70,'#d5ecff',1.6,shadow=False);return wl
def telly(L,A,t,at_=(0,1.6,1.42)): pass
def s_tv(d):
    wl=room();x0,z0,W2,H2=0,1.52,.92,.80;y=2.0;k=mat('#15181f',.35,key='tvk')
    for a in((-3,z0,6-2*W2-.0,8),(3,z0,6-2*W2,8)): box((a[2],.06,a[3]),wl,(a[0],y,a[1]))
    box((2*W2+.4,.06,4),wl,(0,y,z0+H2+2));box((2*W2+.4,.06,2),wl,(0,y,z0-H2-1))
    for a in((-W2-.04,z0,.10,2*H2+.18),(W2+.04,z0,.10,2*H2+.18)): box((a[2],.16,a[3]),k,(a[0],y-.05,a[1]),bev=.02)
    for s in(-1,1): box((2*W2+.18,.16,.10),k,(0,y-.05,z0+s*(H2+.04)),bev=.02)
    plane(6,3.4,mat('#39b34c',1,glow=.5,key='tvg'),(0,4.6,.2),(90,0,0));plane(8,1.0,mat(tex=tx('crowd_mixed_0'),glow=.35,alpha='tex',clip=True,key='tvc'),(0,4.5,2.35),(90,0,0));plane(9,5,flat('#69b4f2',.9),(0,4.8,3),(90,0,0));L=Lino(False,scale=2.1);A=target();light('AREA',(-.6,2.3,1.7),(0,3.4,1.7),45,'#ffffff',1.,shadow=False);m=Man('toon-p2',skin='#e2ab84',hair='#6b4423',shirt='#d0202c',trim='#ffffff',legs='#2b3442',boots='#f4f4f2',chest=None);so=mat('#c9572f',.85,key='sof');box((2.4,.35,.95),so,(0,-1.05,.48),bev=.09)
    def fr(t):
        L.m.at(0,3.35,0,-2.05);aim(L.m,'idle',t+1,(0,-1,1.6));L.m.feel('look_l' if t<.55 else 'look_r');L.end();m.at(-.40,-.55,180).pose('seated_idle',t,look=(0,0));q=ease(t/d);cam(mix((.35,-3.1,1.75),(.15,-2.6,1.70),q),(0,2,1.42),29,shake=.008,t=t,f=9,focus=(0,2,1.5));A(top(L.m),.44,t)
    return fr
def s_sofa(d):
    wl=room();box((9,.1,5),wl,(0,1.25,2.5));so=mat('#c9572f',.85,key='sof');box((2.5,.35,.80),so,(0,.55,.70),bev=.10);box((2.5,.85,.42),so,(0,.05,.21),bev=.08);[box((.32,.95,.66),so,(s*1.25,.05,.33),bev=.08) for s in(-1,1)];m=Man('toon-p2',skin='#e2ab84',hair='#6b4423',shirt='#d0202c',trim='#ffffff',legs='#2b3442',boots='#f4f4f2',chest=None);light('AREA',(0,-2.4,1.1),(0,0,1.1),38,'#8effb0',.9,shadow=False);bw=under([cyl(.07,.11,mat('#f4f4f2',.5,key='bwl'),(0,0,0),r2=.15,seg=20)]+[sph(.035,mat('#ffdf7a',.9,key='pop'),(.075*math.cos(i*2.4)*(i%3)/2,.075*math.sin(i*2.4)*(i%3)/2,.06+.012*(i%2)),seg=7) for i in range(14)])
    def fr(t):
        aim(m.at(0,.05,0),'seated_idle',t,(.05,-2.6,1.2));c=m.near('Spine01',(0,-.34,.04));bw.location=c;m.reach('R',c+Vector((-.17,.03,-.02)),(-1,.2,-.6));m.reach('L',c+Vector((.17,.03,-.02)),(1,.2,-.6));m.feel('think' if t<.45 else 'blink' if t<.55 else 'flat' if t<1.25 else 'blink' if t<1.36 else 'look_l');q=ease(t/d);cam(mix((.35,-2.3,1.48),(.08,-1.95,1.46),q),(0,.05,1.10),31,shake=.008,t=t,f=5,focus=(0,0,1.2))
    return fr
def cover():
    kib.FOG[0]=None;sky('#7fd0ff','#1668d8',.85);cyc('#7a3ff2');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#e6d8ff',1.4,shadow=False);L=Lino(False);aim(L.m.at(-.02,0,0),'idle',.3,(.0,-3,1.55));L.m.feel('look_l');L.end();cam((.0,-2.25,1.58),(0,0,1.76),36,f=6,focus=(0,-.1,1.6));target(None)(top(L.m),.215)
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('l7')+1.35;w=word
    C=[('lock',s_lock,0),('follow',s_follow,w('l1','So')-.06),('gone',s_gone,s('l2')-.1),('robot',s_robot,w('l2','A',2)-.06 if False else 6.70),('round',s_round,s('l3')-.1),('bald',s_bald,s('l4')-.1),('left',s_left,s('l5')-.1),('stay',s_stay,w('l5','And')-.05),('right',s_right,s('l6')-.05),('still',s_still,w('l6','Still')-.05),('goal',s_goal,s('l7')-.05),('tv',s_tv,w('l7','And')-.06),('sofa',s_sofa,w('l7','saw')-.05)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
