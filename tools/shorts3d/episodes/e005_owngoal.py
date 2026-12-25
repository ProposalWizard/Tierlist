# 005 · The own goal that won the match (Barbados 4-2 Grenada, January 1994). Facts in e005_owngoal.json.
from sets import *
BLU=dict(shirt='#1f4fb5',trim='#ffd21c',shorts='#ffd21c',socks='#1f4fb5',boots='#17181b',ink='#ffd21c')
RED=dict(shirt='#d0202c',trim='#1f8a3b',shorts='#1f8a3b',socks='#d0202c',boots='#17181b',ink='#ffffff')
KB=dict(shirt='#2fae5a',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#f4f4f2',long=True,number=1)
KR=dict(shirt='#f08a24',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#f4f4f2',long=True,number=1)
P_=[('toon-p3','#6b4029','#15100e'),('toon-p1','#8f5a3a','#17110f'),('toon-d1','#5c3521','#120e0c'),('toon-p6','#7d4c31','#17110f'),('toon-d3','#a9714a','#1b1310'),('toon-d2','#6b4029','#15100e')]
def man(i,kit,n=None): b,s,h=P_[i%6];return Man(b,skin=s,hair=h,**{**kit,**({'number':n} if n else {})})
def isle(st='N',palms=((-9,58,8),(8.5,59,7),(-16,60,9),(17,57,8.5),(3,63,9.5)),stands=True):
    sky('#d8f3ff','#2f9be8',.95);light('SUN',(-9,-12,16),(0,0,0),3.3,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');R=[]
    for s in st:
        if stands: R+=stand(s,rows=5,crowd=('crowd_mixed_0','crowd_yellow_0','crowd_mixed_1','crowd_green_0'),roof=False,board='#1b6e8f')
    for i,(x,y,h) in enumerate(palms): palm(x,y*(1 if 'N' in st else -1)+(8 if stands else 0)*(1 if 'N' in st else -1),h,i+3)
    return R
def spin(b,p,t,w=12): b.at(p,(1,.15,0,t*w));return b
def smart(m,t,side='R'):
    """taps the side of his head: clever"""
    g=-1 if side=='R' else 1;m.reach(side,m.near('Head',(g*(.235+.035*abs(math.sin(t*7))),-.03,-.085)),(g*.55,.25,-1.))
def s_look(d):
    R=isle('SEW',());goal(52.5,1,back=False);k=Man('toon-p6',skin='#7d4c31',hair='#17110f',**KB);a=man(0,BLU,5);b=Ball('ball_classic');W_=[man(1,RED,9),man(4,RED,7)]
    def fr(t):
        bounce(R,t,.05);y=mix(43.2,48.6,t/d);a.at(.2,y,180).pose('dribble_run',t);a.feel('happy');spin(b,(.32,y+.75+.16*math.sin(t*9),.11),t,14);k.at(mix(.55,1.35,ease(rng(t,.35,.9))),49.6,mix(0,-62,ease(rng(t,.4,1.)))).pose('idle',t);j=ease(rng(t,.6,1.1));k.reach('R',k.joint('RightHand').lerp(k.near('Spine01',(-.25,-.55,-.05)),j),(-.3,.3,-1));k.feel('happy')
        for i,m in enumerate(W_): m.at((-1.5,2.0)[i],y-3.4-i*.8,180).pose('idle' if t>.7 else 'jog',t+i);m.feel('shock' if t>.7 else None)
        cam(mix((-.75,53.9,1.15),(-.45,53.6,1.3),ease(t/d)),mix((.30,46,1.12),(.45,48.6,1.12),ease(t/d)),29,shake=.02,t=t,f=5,focus=(.2,y,1.3))
    return fr
def s_tap(d):
    R=isle('N');goal(52.5,1);a=man(0,BLU,5);b=Ball('ball_classic');blades(.2,52.3,1.6,12000)
    def fr(t):
        bounce(R,t,.04);y=51.75+t*1.35;spin(b,(.15,y,.11),t,11);a.at(-.02,50.4+t*.55,180).pose('walk',t);cam(mix((2.35,51.9,.22),(1.9,52.7,.34),t/d),(.1,52.45,.24),36,shake=.012,t=t,f=3.2,focus=(.15,y,.11))
    return fr
def s_smart(d):
    R=isle('N');goal(52.5,1);a=man(0,BLU,5);W_=[man(1,RED,9),man(4,RED,7),man(3,RED,4)]
    def fr(t):
        bounce(R,t,.05);a.at(0,45,4).pose('idle',t,look=(-6,2));smart(a,t);a.feel('smug' if not .9<t<1.0 else 'blink')
        for i,m in enumerate(W_): m.at((-1.05,1.05,-.45)[i],(47.6,47.9,50)[i],(18,-20,0)[i]).pose('idle',t+i,look=((-12,12,0)[i],0));m.feel(('shock','oh','worry')[i])
        cam(mix((.55,41.9,1.45),(.12,42.6,1.56),ease(t/d)),(.02,45,1.40),34,shake=.012,t=t,f=3.2)
    return fr
def bd(loc=(0,66,8.6),st=((2,1,'87:00'),(2,2,'87:30'),(2,2,'FULL TIME'),(3,2,'93:00'),(4,2,'93:00')),**k): return scoreboard(loc,'#1f4fb5','#d0202c',st,**k)
def s_board(d):
    sky('#d8f3ff','#2f9be8',.95);light('SUN',(-9,-12,16),(0,0,0),3.3,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');B=bd((0,0,4.6));[palm(x,y,h,i+2) for i,(x,y,h) in enumerate(((-5.4,2.5,8),(5.2,3.4,7.4),(1.4,5,9.6)))]
    def fr(t): B(0);q=ease(t/d);cam(mix((-2.6,-12.8,2.2),(1.2,-10.2,3.4),q),mix((0,0,4.2),(0,0,4.7),q),27,f=9,shake=.015,t=t)
    return fr
def s_bytwo(d):
    lab();a=title3d('+1',1.25,(-.72,0,1.75),'#ffffff','#0b2f4a',.16);b=title3d('+2',1.7,(.68,0,1.85),'#ffffff','#0b2f4a',.2);x=cross(1.15);x.location=(-.72,-.45,1.72);v=tick(1.2);v.location=(.72,-.35,3.05);m=man(3,BLU,8)
    def fr(t):
        pop(a,t,.12);pop(x,t,.62,s=1.);pop(b,t,1.05);pop(v,t,1.72);m.at(0,-.9,0,-9 if True else 0);q=ease(t/d);cam(mix((-.7,-7.1,2.2),(.6,-6.5,2.1),q),(0,0,2.0),27,f=9)
    return fr
def s_strange(d):
    R=isle('N');r=Man('toon-mgr3',skin='#8f5a3a',hair='#1b1310',suit='#2a3140');bk=D.objects.new('bk',None);kib.S.collection.objects.link(bk);cv=mat('#8c1d24',.6,key='cov');pg=mat('#fbf6e6',.8,key='pag');[box((.24,.018,.34),cv,(q*.125,.006,0),(0,0,q*-14),parent=bk) for q in(-1,1)];[box((.225,.03,.315),pg,(q*.12,-.018,0),(0,0,q*-14),parent=bk) for q in(-1,1)];[box((.15,.002,.008),mat('#5b5b66',.9,key='ln'),(q*.12,-.036-.0*k,.10-.035*k),(0,0,q*-14),parent=bk) for q in(-1,1) for k in range(6)]
    def fr(t):
        bounce(R,t,.04);r.at(0,40,4).pose('idle_relaxed',t,look=(0,mix(-20,4,ease(rng(t,1.15,1.5)))));p=r.near('Spine01',(0,-.44,-.06));r.reach('L',p+Vector((.17,.02,-.07)),(1,.2,-.8));r.reach('R',p+Vector((-.17,.02,-.07)),(-1,.2,-.8));bk.location=p+Vector((0,.0,.04));bk.rotation_euler=(math.radians(24),math.pi*0,0);r.feel('think' if t<1.25 else 'shock');q=ease(t/d);cam(mix((-.75,37.2,1.75),(-.25,37.8,1.62),q),mix((0,40,1.28),(0,40,1.42),q),34,shake=.012,t=t,f=3.4)
    return fr
def s_extra(d,two=2.95):
    lab();O=goal(1.6,1,back=False);n=SoftNet(1.6);b=Ball('ball_classic',r=.2);A=title3d('1',2.0,(0,-.6,4.05),'#ffffff','#0b2f4a',.2);B=title3d('2',2.7,(0,-.6,4.15),'#ffe14a','#5b4300',.24);b2=Ball('ball_classic',r=.2);h=Vector((.0,3.35,1.05))
    def fr(t):
        c=1.12;w=t-c
        if w<0: p=Vector((-1.6,-4.6,.2)).lerp(h,rng(t,.55,c));p.z+=.5*math.sin(3.1416*rng(t,.55,c));spin(b,p,t);n.at(0,1,0)
        else: k=.55*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);z=max(.2,h.z-1.1*max(0,w-.15)**2);spin(b,(0,h.y+k*.9-.1-.9*rng(w,.5,1.1),z),c+.2*(1-math.exp(-w*2)));n.at(0,z,k)
        show(A,c+.1<t<two);s=out(rng(t,c+.1,c+.32));A.scale=(max(.01,s),)*3;pop(B,t,two);v=rng(t,two,two+.3);b2.o.hide_render=t<two;spin(b2,(.62*out(v),2.35,.2),two);(spin(b,(-.35*out(v),2.35,.2),two) if t>=two else None);q=ease(t/d);cam(mix((-.9,-8.6,2.3),(.5,-7.7,2.5),q),(0,1.2,2.55),23,f=9)
    return fr
def s_stop(d):
    R=isle('S');A=[man(i,BLU,n) for i,n in((0,5),(1,8),(2,10),(3,9))];W_=[man(4,RED,6),man(5,RED,3)];b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.05);s_=rng(t,0,.5);q=ease(rng(t,.62,.98))
        for i,m in enumerate(A): x=(-1.25,-.35,.55,1.4)[i];y=(3.2,4.4,3.7,5.0)[i]-3.4*s_+2.2*q*max(0,t-.8);m.at(x,y,mix(0,180,q)).pose('run' if t<.45 else 'idle' if t<.85 else 'jog',t+i*.2)
        for i,m in enumerate(W_): m.at((-.9,1.0)[i],-2.6-i*.5,180).pose('idle',t+i);m.feel('worry')
        spin(b,(.75,3.0-3.4*s_,.11),min(t,.5),12);cam(mix((.5,-4.9,1.15),(.2,-4.5,1.6),ease(t/d)),(.05,1.5,1.05),25,shake=.02,t=t,f=6)
    return fr
def s_back(d):
    R=isle('N');goal(52.5,1);a=man(0,BLU,5);k=Man('toon-p6',skin='#7d4c31',hair='#17110f',**KB);b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.04);a.at(-1.35,45.6,-70).pose('pass',.55+t*1.1,loop=False);k.at(1.15,48.6,40).pose('idle',t);u=rng(t,.22,.62);p=Vector((-.95,45.7,.11)).lerp(Vector((.8,48.1,.11)),u);spin(b,p,t,16);cam(mix((.2,40.9,1.7),(.35,41.6,1.6),t/d),(0,47.4,.95),27,shake=.015,t=t,f=6)
    return fr
def s_own(d):
    R=isle('S',());goal(52.5,1,back=False);n=SoftNet();a=man(0,BLU,5);k=Man('toon-p6',skin='#7d4c31',hair='#17110f',**KB);b=Ball('ball_classic');h=Vector((.55,54.3,.95));W_=[man(1,RED,9),man(4,RED,7)]
    def fr(t):
        bounce(R,t,.05);c=.36;hit=.68;a.at(-.45,48.1-2.3+.1,180).pose('mocap_kick_l',1.40+(t-c)*1.0,loop=False);a.feel('grin');k.at(2.0,50.6,-60).pose('applause' if t>hit else 'idle',t);k.feel('grin')
        if t<c: p=Vector((-.42,48.15,.11))
        elif t<hit: p=Vector((-.42,48.15,.11)).lerp(h,rng(t,c,hit))
        else: w=t-hit;z=max(.11,h.z-1.6*max(0,w-.12)**2);p=Vector((h.x,h.y,z))
        w=t-hit;kk=0 if w<0 else .6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.6);n.at(h.x,p.z if w>0 else 1,kk);p.y+=max(0,kk*.9-.05);spin(b,p,min(t,hit)+.2*max(0,min(1,w)),15)
        for i,m in enumerate(W_): m.at((-1.7,1.3)[i],(44,43.4)[i],180).pose('idle',t+i);m.feel('shock')
        cam(mix((.9,58.6,1.35),(.45,57.9,1.5),ease(t/d)),(.1,50,1.15),27,shake=.012+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=6,focus=(.3,52,1.1))
    return fr
def s_two2(d):
    sky('#d8f3ff','#2f9be8',.95);light('SUN',(-9,-12,16),(0,0,0),3.3,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');B=bd((0,0,4.6));[palm(x,y,h,i+2) for i,(x,y,h) in enumerate(((-5.4,2.5,8),(5.2,3.4,7.4),(1.4,5,9.6)))]
    def fr(t): B(0 if t<.16 else 1);q=ease(t/d);cam(mix((1.5,-13.2,3.4),(.5,-11.6,4.1),q),(0,0,4.6),27,f=9,shake=.02+.05*math.exp(-abs(t-.16)*9),t=t*2)
    return fr
def s_hang(d):
    R=isle('N');goal(52.5,1);k=Man('toon-p6',skin='#7d4c31',hair='#17110f',**KB);A=[man(0,BLU,5),man(1,BLU,8),man(2,BLU,3)]
    def fr(t):
        bounce(R,t,.04);k.at(-3.28,52.2,28).pose('idle_relaxed',t,lean=0,look=(-10,2));k.reach('L',Vector((-3.62,52.35,1.62)),(1,.2,-.6));k.feel('smug')
        for i,m in enumerate(A): m.at((-1.7,-.6,.35)[i],(50.6,51.2,50.4)[i],(20,-6,-30)[i]).pose(('talk','applause','idle_talk')[i],t+i*.7);m.feel(('grin','happy','smug')[i])
        q=ease(t/d);cam(mix((-.4,44.7,1.6),(-1.0,45.4,1.55),q),(-1.55,51,1.12),27,shake=.012,t=t,f=6)
    return fr
def s_huddle(d):
    R=isle('S');A=[man(i,RED,n) for i,n in((1,9),(4,7),(3,4),(5,6))]
    def fr(t):
        bounce(R,t,.04)
        for i,m in enumerate(A): an=math.radians((-90,150,30,90)[i]);r=.80;x,y=r*math.cos(an),r*math.sin(an);m.at(x,y,math.degrees(math.atan2(-(-x),-(y))) if False else math.degrees(math.atan2(x,-y))+180).pose('idle',t+i,lean=16 if i else 6,look=(0,-6))
        m=A[3];on=t>.95;m.feel('think' if not on else 'oh' if t<1.25 else 'grin');k=ease(rng(t,.95,1.2));m.reach('R',m.joint('RightHand').lerp(m.near('Head',(-.30,-.12,.26)),k),(-1,.2,-.5));q=ease(t/d);cam(mix((.9,-4.4,2.6),(.35,-3.5,2.3),q),mix((0,.1,1.15),(0,.6,1.42),q),29,shake=.012,t=t,f=4,focus=(0,.8,1.5))
    return fr
def s_math(d):
    lab();sq=lambda c,x,z: under([box((.80,.06,.86),mat(c,.7,key='sq'+c),(0,0,0),bev=.02)]+[box((.38,.05,.32),mat(c,.7,key='sq'+c),(s*.49,0,.25),(0,s*24,0)) for s in(-1,1)],0,(x,0,z));A=sq('#1f4fb5',-.98,2.95);B=sq('#d0202c',.98,2.95);a=title3d('3',1.5,(-.98,0,1.55),'#ffffff','#0b2f4a',.16);b=title3d('2',1.5,(.98,0,1.55),'#ffffff','#0b2f4a',.16);l=title3d('LOSE BY ONE',.5,(0,-.2,3.95),'#ffffff','#0b2f4a',.08);T=title3d('THROUGH',.72,(.25,-.6,.42),'#38d66b','#0c3d1f',.12);v=tick(.75);v.location=(1.62,-.6,.42)
    def fr(t):
        pop(l,t,.05);pop(a,t,.42);pop(b,t,.55);show(A,True);show(B,True);pop(T,t,1.55);pop(v,t,1.85);v.location=(-1.55,-.6,.44);q=ease(t/d);cam(mix((.7,-7.6,2.35),(-.5,-7.0,2.25),q),(0,0,2.15),25,f=9)
    return fr
def s_either(d):
    R=isle('N');m=man(1,RED,9);b=Ball('ball_classic');ar=mat('#ffe14a',.5,glow=.5,key='arY');L=arrow(1.7,.34,.72,ar,.12);R2=arrow(1.7,.34,.72,ar,.12);A=[man(0,BLU,5),man(3,BLU,8)]
    def fr(t):
        bounce(R,t,.04);u=t<.9;m.at(0,10,mix(0,0,1)).pose('idle',t,look=((52 if t<.55 else -52 if t<1.1 else 0),0));k=ease(rng(t,1.15,1.4));m.reach('L',m.joint('LeftHand').lerp(m.near('Spine01',(.46,-.22,.06)),k),(1,.2,-.8));m.reach('R',m.joint('RightHand').lerp(m.near('Spine01',(-.46,-.22,.06)),k),(-1,.2,-.8));m.feel('look_l' if t<.55 else 'look_r' if t<1.1 else 'smug');spin(b,(.18,9.55,.11),0)
        for o,s_,t0 in((L,1,.05),(R2,-1,.6)): o.location=(s_*(.62+.08*math.sin(t*9)),9.6,1.55+.62);o.rotation_euler=(math.radians(90),0,0 if s_>0 else math.pi);j=out(rng(t,t0,t0+.2));o.scale=(max(.01,j),)*3
        for i,a in enumerate(A): a.at((-1.5,1.6)[i],(13.5,14.2)[i],0).pose('ready_shuffle',t+i);a.feel('worry')
        q=ease(t/d);cam(mix((.25,5.2,1.5),(.0,5.8,1.62),q),(0,10,1.42),27,shake=.012,t=t,f=4)
    return fr
def s_ends(d,cut=2.05):
    R=isle('NS',());goal(52.5,1);goal(-52.5,-1);A=[man(i,BLU,n) for i,n in((0,5),(1,8),(2,10),(3,9),(4,7),(5,3))];W_=[man(1,RED,9),man(4,RED,7)];k=Man('toon-p6',skin='#7d4c31',hair='#17110f',**KB);g=Man('toon-p3',skin='#8f5a3a',hair='#17110f',**KR);b=Ball('ball_classic',r=.5);ar=mat('#ffe14a',.5,glow=.6,key='arY');U=arrow(11,2.0,4.4,ar,.3);V=arrow(11,2.0,4.4,ar,.3)
    def fr(t):
        top=t<cut
        for i,m in enumerate(A):
            up=i<3;sc=3.2 if top else 1.;m.root.scale=(sc,)*3;x=(-7,0,7)[i%3] if top else (-1.7,0,1.7)[i%3];y=(44 if up else -44) if top else (50.9 if up else -51.4);m.at(x+(.5*math.sin(t*3+i) if top else .15*math.sin(t*4+i)),y,(0 if up else 180)).pose('ready_shuffle',t+i*.3);m.feel(None if top else 'worry')
        for i,m in enumerate(W_): m.root.scale=((3.2 if top else 1.),)*3;m.at((-4,5)[i],(2,-3)[i],(180,0)[i]).pose('jog',t+i)
        k.at(0,51.8,0).pose('ready_shuffle',t);k.root.scale=((3. if top else 1.),)*3;g.root.scale=(1.,)*3;g.at(2.75,-49.3,200).pose('idle',t,look=(20,0));g.feel('think');g.see(not top);b.o.hide_render=not top;spin(b,(0,0,.5),t,3)
        for o,s_ in((U,1),(V,-1)): o.hide_render=not top;o.location=(0,s_*(7+1.0*math.sin(t*7)),1.2);o.rotation_euler=(0,0,math.radians(90*s_));j=out(rng(t,.15,.45));o.scale=(max(.01,j),)*3
        if top: q=ease(t/cut);cam(mix((0,-34,88),(0,-22,98),q),mix((0,-3,0),(0,-1.5,0),q),21,f=16)
        else: q=ease((t-cut)/(d-cut));cam(mix((-2.4,-44.6,1.5),(-1.4,-45.2,1.6),q),mix((.4,-51.4,1.1),(.8,-51.2,1.15),q),26,shake=.012,t=t,f=6)
    return fr
def s_held(d):
    R=isle('S');a=man(3,BLU,8);r=man(1,RED,9);b=Ball('ball_classic');goal(-52.5,-1);blades(0,-47,3,9000)
    def fr(t):
        bounce(R,t,.05);r.at(.35,-44.2-t*1.7,0).pose('sprint',t);r.feel('shout');a.at(1.7-t*2.1,-47.6,-90).pose('mocap_sliding_tackle',.42+t*.75,loop=False,inplace=True);a.feel('angry');spin(b,(.3-(.9*max(0,t-.45)*2.4),-45.4-t*1.9 if t<.45 else -46.25,.11+.5*max(0,t-.45)),t,16);cam((-.9,-50.4,.62),(.35,-46,.72),28,shake=.03,t=t,f=5)
    return fr
def s_gold(d):
    R=isle('S');goal(-52.5,-1,back=False);n=SoftNet(-52.5,-1);a=man(2,BLU,10);g=Man('toon-p3',skin='#8f5a3a',hair='#17110f',**KR);b=Ball('ball_classic');h=Vector((-1.75,-54.3,1.35))
    def fr(t):
        c=.55;hit=.86;bounce(R,t,.05 if t<hit else .16,1.6 if t<hit else 2.4);a.at(.62,-41.8+.1,0).pose('mocap_kick_l',1.40+(t-c)*1.0,loop=False) if t<1.35 else a.at(.62,-44.2,0).pose('celebrate_fist',t-1.2,loop=False);a.feel('shout')
        X=Vector((.60,-44.0,.11));w=t-hit
        if t<c: p=X
        elif w<0: p=X.lerp(h,rng(t,c,hit))
        else: p=Vector((h.x,h.y,max(.11,h.z-1.8*max(0,w-.12)**2)))
        kk=0 if w<0 else .6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);n.at(h.x,p.z if w>0 else 1.3,kk);p=Vector((p.x,p.y-max(0,kk*.9-.05),p.z));spin(b,p,min(t,hit),18)
        g.at(mix(.2,1.0,rng(t,c,1.2)),-51.6,180).pose('dive_left',.25+max(0,t-c)*.9,loop=False,inplace=True);cam(mix((-1.0,-37.6,1.5),(-.6,-38.4,1.7),ease(t/d)),mix((.2,-46,1.05),(-.4,-52,1.3),ease(rng(t,c,hit+.2))),mix(27,30,ease(t/d)),shake=.015+(.03*math.exp(-w*4) if w>0 else 0),t=t*1.5,f=7,focus=(.4,-43,1.))
    return fr
def s_one(d):
    sky('#d8f3ff','#2f9be8',.95);light('SUN',(-9,-12,16),(0,0,0),3.3,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');B=bd((0,0,4.6));[palm(x,y,h,i+2) for i,(x,y,h) in enumerate(((-5.4,2.5,8),(5.2,3.4,7.4),(1.4,5,9.6)))]
    def fr(t): i=2 if t<.10 else 3 if t<.72 else 4;B(i);q=ease(t/d);cam(mix((-1.6,-13.2,3.6),(-.6,-11.5,4.2),q),(0,0,4.6),27,f=9,shake=.02+.06*(math.exp(-abs(t-.10)*9)+math.exp(-abs(t-.72)*9)),t=t*2)
    return fr
def s_win(d):
    R=isle('S');A=[man(i,BLU,n) for i,n in((0,5),(1,8),(2,10),(3,9))];k=Man('toon-p6',skin='#7d4c31',hair='#17110f',**KB);r=man(4,RED,7);g=random.Random(2);CF=[(box((.10,.012,.07),flat(g.choice(['#ffd21c','#ffffff','#1f4fb5']),1.),(0,0,0)),g.uniform(-3,3),g.uniform(-4,1.5),g.uniform(0,5),g.uniform(.6,1.2)) for _ in range(70)]
    def fr(t):
        bounce(R,t,.2,2.4)
        for i,m in enumerate(A): m.at((-1.15,-.38,.42,1.2)[i],(.4,0,.1,.5)[i],(16,4,-6,-18)[i],.10*abs(math.sin(t*6+i))).pose(('celebrate_jump','celebrate_roar','celebrate_fist','celebrate_pump')[i],(t*.9+i*.2)%1.6,loop=False,inplace=True);m.feel(('grin','laugh','shout','grin')[i])
        k.at(.05,1.6,0).pose('applause',t);k.feel('laugh');r.at(1.95,-.9,60).pose('dejected',t);r.feel('worry')
        for o,x,y,z,v in CF: o.location=(x+.2*math.sin(t*2+z),y,(z-t*v)%5);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam(mix((.7,-5.6,1.15),(.1,-4.9,1.45),q),(.05,0,1.22),24,shake=.015,t=t,f=6)
    return fr
def cover():
    kib.FOG[0]=None;sky('#8fe0a6','#1f9a4d',.85);cyc('#22a857');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d8ffe6',1.4,shadow=False);a=man(0,BLU,5);r=man(1,RED,9);b=Ball('ball_classic',r=.13);a.at(-.30,-.2,8).pose('idle',.3,look=(-4,2));smart(a,.2,'R');a.feel('smug');r.at(.46,.55,-12).pose('idle',.6,look=(-14,0));r.feel('shock');b.at((.42,-1.0,.98),(.3,.2,1,.8));cam((.05,-3.2,1.46),(.05,0,1.60),36,f=5,focus=(-.2,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('end')+1.2;w=word
    C=[('look',s_look,0),('tap',s_tap,2.05),('smart',s_smart,s_:=w('hook','And')-.06),('board',s_board,s('need')-.12),('bytwo',s_bytwo,w('need','But')-.08),('strange',s_strange,s('rule')-.1),('extra',s_extra,w('rule','In')-.08),('stop',s_stop,s('turn')-.1),('back',s_back,w('turn','passed')-.05),('own',s_own,w('turn','and')-.03),('two2',s_two2,s('even')-.10),('hang',s_hang,w('even','Now')-.06),('huddle',s_huddle,s('twist')-.1),('math',s_math,w('twist','If')-.08),('either',s_either,w('twist','So')-.08),('ends',s_ends,s('both')-.1),('held',s_held,s('end')-.12),('gold',s_gold,w('end','And')-.06),('one',s_one,w('end','One')-.14),('win',s_win,w('end','And',1)-.06)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
