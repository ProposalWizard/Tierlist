# 050 · What if the ball got five centimetres bigger every minute? .22 m + .05 m a minute: 10' .72, 20' 1.22, 30' 1.72, 45' 2.47 (the goal is 2.44 high).
from sets import *
BLU=dict(shirt='#2f7de0',trim='#ffffff',shorts='#ffffff',socks='#2f7de0',boots='#17181b',ink='#ffffff')
YEL=dict(shirt='#ffc928',trim='#17181b',shorts='#17181b',socks='#ffc928',boots='#f4f4f2',ink='#17181b')
KEP=dict(shirt='#ff6a2b',trim='#17181b',shorts='#17181b',socks='#ff6a2b',boots='#f4f4f2',long=True,number=1,gloves='#f4f4f2')
P_=[('toon-p2','#f0c6a0','#5b3a1f'),('toon-p1','#8f5a3a','#17110f'),('toon-p6','#e0a67c','#2a1a10'),('toon-d1','#5c3521','#120e0c'),('toon-p5','#f4d3b4','#c79a55')]
def man(i,kit,n): b,s,h=P_[i%5];return Man(b,skin=s,hair=h,number=n,**kit)
def hero(): return man(0,BLU,9)
def keeper(): return Man('toon-p3',skin='#e8b48c',hair='#2a1c14',**KEP)
def ground(st='N'):
    sky('#dff0ff','#4f9fe6',.95);R=[]
    for s in st: R+=stand(s,crowd=('crowd_blue_0','crowd_yellow_0','crowd_blue_1','crowd_mixed_1'),board='#12407f')
    light('SUN',(-9,-14,16),(0,0,0),3.2,'#fff3dc',angle=.05);light('SUN',(10,12,9),(0,0,0),1.,'#c6deff',shadow=False);pitch('pitch');return R
def rad(m): return (.22+.05*m)/2
def big(b,x,y,r,turn=0.,z=None,ax=(1,.15,0)): b.o.scale=(r,)*3;b.at((x,y,r if z is None else z),(*ax,turn));return b
def spot(d,m0,m1,face0,face1,t0=.12):
    """the same man, the same ball, the centre spot: the ball swells from minute m0 to m1"""
    R=ground('N');a=hero();b=Ball('ball_classic');r0,r1=rad(m0),rad(m1);W_=2*r1+1.35;D_=W_/.50;cx=(2*r1-.15-1.2)/2;T=title3d(f"{m1}'",.25*W_,(cx,.6,max(2.0,2*r1)+.17*W_),'#ffe14a','#0b2f4a',.1)
    def fr(t):
        bounce(R,t,.05);u=rng(t,t0,t0+.4);k=1-(1-u)**3+.10*math.sin(3.1416*u);r=max(.11,r0+(r1-r0)*(k if m1>m0 else 1));big(b,r-.15,0,r,.5);a.at(-.72,.05,8).pose('idle',t,look=(mix(-10,16,rng(t,t0,t0+.3)),mix(-14,-26 if r1<.7 else 14 if r1>.95 else 0,rng(t,t0,t0+.3))));a.feel(face0 if t<t0+.2 else face1);pop(T,t,.02)
        e=ease(t/d);cam(mix((cx+.25,-D_*1.03,1.35),(cx-.1,-D_*.96,1.3),e),(cx,0,.2*1.78*W_),26,shake=.012,t=t,f=7,focus=(0,0,1))
    return fr
def s_giant(d):
    R=ground('N');b=Ball('ball_classic');A=[hero(),man(1,YEL,4),man(2,BLU,6),man(3,YEL,10)]
    def fr(t):
        bounce(R,t,.12,2.2);y=2.4-t*2.2;big(b,.05,y,1.5,-t*2.2/1.5*-1)
        for i,m in enumerate(A): m.at((-.45,.50,-1.15,1.2)[i],y-(2.6,2.9,1.9,2.0)[i],(5,-5,10,-10)[i]).pose('mocap_sprint',t+i*.23,look=(0,4));m.feel(('shout','shock','oh','shout')[i])
        e=ease(t/d);cam((mix(.5,.1,e),y-7.6,mix(.7,.9,e)),(0,y-1,1.45),27,shake=.03,t=t*1.5,f=7,focus=(0,y-2.5,1.3))
    return fr
def s_five(d):
    lab();a=hero();b=Ball('ball_classic');T=title3d('+5 CM',.62,(.0,.5,2.75),'#ffe14a','#0b2f4a',.1);M=[title3d(f"{i}'",.62,(.62,.5,2.12),'#ffffff','#0b2f4a',.1) for i in range(1,5)]
    def fr(t):
        pop(T,t,.02);x=(t-.35)/.5;i=min(3,max(0,int(x)));k=out(min(1,max(0,x-i)/.4)) if x>0 else 0;n=(i+k) if x>0 else 0;r=.11+.055*n
        for j,o in enumerate(M): show(o,x>0 and j==i)
        big(b,.42,-.35,r,.5);a.at(-.48,0,8).pose('idle',t,look=(14,-22));a.feel('think' if t<.8 else 'look_l' if t<1.4 else 'oh');e=ease(t/d);cam(mix((.4,-5.3,1.5),(-.1,-4.9,1.45),e),(0,0,1.42),28,f=8)
    return fr
def s_zero(d): return spot(d,0,0,'happy','grin')
def s_ten(d): return spot(d,0,10,'happy','oh')
def s_twenty(d): return spot(d,10,20,'oh','shock')
def s_thirty(d): return spot(d,20,30,'worry','shock')
def s_fortyfive(d): return spot(d,30,45,'worry','shock')
def s_header(d):
    R=ground('N');a=hero();o=man(1,YEL,4);b=Ball('ball_classic');r=rad(20);c=.32
    def fr(t):
        bounce(R,t,.05);w=t-c;f=ease(rng(w,0,.42));a.at(-.1,0,6).pose('mocap_header_stand' if False else 'idle',t,look=(0,16*(1-f)),arms=None);a.root.rotation_euler=(math.radians(-86*f),0,math.radians(6));a.root.location=(-.1,.25*f,.10*f);a.feel('shout' if w<0 else 'shock')
        for sd,g in(('L',1),('R',-1)): a.reach(sd,a.near('Spine01',(g*.62,-.05,mix(.05,.35,f))),(g,.1,-.5))
        z=1.80+r+(-w*3.2 if w<0 else 1.6*w-2.0*w*w);big(b,-.1+(.75*w if w>0 else 0),-.05-(.35*w if w>0 else 0),r,t*3,z=max(r,z))
        o.at(1.25,1.6,-14).pose('idle',t);o.feel('shock');e=ease(t/d);cam(mix((.5,-5.6,1.7),(.2,-4.9,2.5),e),mix((.15,0,1.45),(.15,.1,1.2),e),26,shake=.015+(.05*math.exp(-w*6) if w>0 else 0),t=t*1.5,f=7,focus=(0,0,1.2))
    return fr
def s_tall(d):
    R=ground('N');a=hero();b=Ball('ball_classic');r=.90;ln=flat('#ffe14a',1.1);L=box((2.6,.03,.035),ln,(.35,-.05,1.82))
    def fr(t):
        bounce(R,t,.05);big(b,r-.06,-.05,r,.5);a.at(-.46,-.1,4).pose('idle',t,look=(mix(-14,24,ease(rng(t,.35,.6))),4));a.feel('think' if t<.5 else 'shock' if t<1.35 else 'worry');k=ease(rng(t,.15,.4));a.reach('L',a.joint('LeftHand').lerp(a.near('Head',(.20,-.10,.24)),k),(1,-.1,-.2));s=out(rng(t,.42,.7));show(L,t>.42);L.scale=(max(.01,s),1,1);L.location.x=-.95+1.3*s
        e=ease(t/d);cam(mix((.45,-4.7,1.45),(.2,-4.3,1.5),e),(.33,0,1.22),27,shake=.012,t=t,f=6,focus=(-.2,-.2,1.5))
    return fr
def s_kick(d):
    R=ground('N');a=hero();b=Ball('ball_classic');r=rad(32);c=.42
    def fr(t):
        bounce(R,t,.05);w=t-c;q=.05*math.exp(-max(0,w)*6)*math.sin(max(0,w)*30) if w>0 else 0;big(b,.95,.9+q,r,.4)
        if t<c+.06: a.at(-.40,-1.50,180-30).pose('mocap_kick_l',1.40+(t-c),loop=False,inplace=False);a.feel('shout')
        else:
            h=abs(math.sin((t-c)*9))*.09;a.at(-.75,.0,14,h).pose('idle',t,lean=14);a.feel('shock' if w<.35 else 'worry');K=a.near('Hips',(.10,-.34,-.12));a.reach('L',K+Vector((.05,0,0)),(1,.2,-.4));a.reach('R',K-Vector((.06,0,0)),(-1,.2,-.4))
        e=ease(t/d);cam(mix((-.5,6.2,1.3),(-.2,5.9,1.35),e) if False else mix((.0,-5.4,1.35),(.1,-5.0,1.35),e),(.15,0,1.15),27,shake=.012+(.04*math.exp(-w*7) if w>0 else 0),t=t,f=6)
    return fr
def push(m,t,x,y,face,r,bx,by,i=0):
    """leans into the ball with both hands"""
    m.at(x,y,face).pose('mocap_walk',t*1.1+i*.31,lean=24,inplace=True);a=math.radians(face);f=Vector((math.sin(a),-math.cos(a),0));s=Vector((math.cos(a),math.sin(a),0));c=Vector((bx,by,r))
    for sd,g in(('L',1),('R',-1)):
        p=Vector((x,y,1.28))+s*g*.2+f*.3;v=(p-c).normalized();m.reach(sd,c+v*(r+.05),(s*g+Vector((0,0,-.6))))
def s_push(d):
    R=ground('N');b=Ball('ball_classic');r=rad(38);A=[hero(),man(2,BLU,6),man(3,BLU,10)]
    def fr(t):
        bounce(R,t,.05);bx=.75+.55*t;big(b,bx,0,r,-(.55*t)/r*-1,ax=(0,1,0))
        for i,m in enumerate(A): y=(-.55,.15,.85)[i];push(m,t,bx-math.sqrt(max(.1,(r+.42)**2-y*y))+(0,-.05,0)[i],y,(68,90,104)[i],r,bx,0,i);m.feel(('shout','angry','shout')[i])
        e=ease(t/d);cam(mix((-.1,-5.6,1.35),(.45,-5.2,1.35),e),(bx-.6,0,1.2),26,shake=.02,t=t,f=6,focus=(bx-1.2,-.4,1.2))
    return fr
def s_goal(d):
    R=ground('N');goal(52.5,1);b=Ball('ball_classic');k=keeper();r=rad(45)+.05
    def fr(t):
        bounce(R,t,.05);y=mix(47.0,49.6,ease(t/d)) if False else 50.6;x=mix(3.6,1.35,out(rng(t,0,.9)));big(b,x,y,r,(x-1.35)/r*-1,ax=(0,1,0));k.at(-.62,50.0,20).pose('idle',t,look=(mix(0,30,ease(rng(t,.1,.45))),mix(0,24,ease(rng(t,.2,.7)))),lean=-6);k.feel('oh' if t<.4 else 'shock')
        for sd,g in(('L',1),('R',-1)): h=ease(rng(t,.5,.8));k.reach(sd,k.joint(('Left' if g>0 else 'Right')+'Hand').lerp(k.near('Head',(g*.17,-.04,.10)),h),(g,-.2,-.1))
        e=ease(t/d);cam(mix((.2,42.6,1.0),(.3,43.4,.95),e),(.45,51,1.55),25,shake=.015,t=t,f=7,focus=(0,50.2,1.4))
    return fr
def s_stuck(d):
    R=ground('E');goal(52.5,1);b=Ball('ball_classic');r=rad(45)+.05;A=[hero(),man(2,BLU,6),man(3,BLU,10)]
    def fr(t):
        bounce(R,t,.05);j=.05*abs(math.sin(t*7));y=51.25+j;big(b,0,y,r,.3+j)
        for i,m in enumerate(A): x=(-.85,-.1,.65)[i];push(m,t,x,y-math.sqrt((r+.42)**2-x*x),(165,180,195)[i],r,0,y,i);m.feel(('shout','angry','shout')[i])
        e=ease(t/d);cam(mix((-6.0,45.3,2.5),(-5.6,45.8,2.6),e),(-.1,51.2,1.25),26,shake=.012+.02*abs(math.sin(t*7)),t=t,f=7)
    return fr
def s_above(d):
    ground('');goal(52.5,1);b=Ball('ball_classic');r=1.75;A=[man(i,(BLU,YEL)[i%2],i+2) for i in range(6)];k=keeper()
    def fr(t):
        big(b,0,50.1,r,.6+.05*math.sin(t*7),ax=(1,.3,.2))
        for i,m in enumerate(A): a=math.radians(200+i*28);R_=r+.75;m.at(R_*math.cos(a),50.1+R_*math.sin(a),0).pose('idle',t+i,look=(0,26));m.root.rotation_euler.z=math.atan2(math.cos(a)*-1,math.sin(a));m.feel('shock')
        k.at(-2.6,52.0,60).pose('idle',t,look=(0,20));k.feel('shock');e=ease(t/d);cam(mix((0,43.9,11.4),(0,45.0,10.6),e),mix((0,49.6,0),(0,49.9,0),e),25,f=12)
    return fr
def s_half(d):
    R=ground('N');a=hero();b=Ball('ball_classic');T=title3d("45'",.62,(-.62,1.2,2.55),'#ffe14a','#0b2f4a',.1)
    def fr(t):
        bounce(R,t,.03);r=rad(45)+.22*t/d*1.6;big(b,.55,2.0+r*.6,r,.5+t*.05);a.at(-.12,0,4).pose('idle',t,look=(mix(26,-14,ease(rng(t,.45,.75))),mix(16,0,ease(rng(t,.45,.75)))));a.feel('worry' if t<.6 else 'flat' if not 1.5<t<1.6 else 'blink');pop(T,t,.1)
        e=ease(t/d);cam(mix((.15,-4.3,1.5),(.0,-3.7,1.55),e),(.05,0,1.42),28,shake=.01,t=t,f=6,focus=(0,0,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#eafff0','#5fbf86',.85);cyc('#17a05a');light('AREA',(-2.6,-3.6,3.6),(0,0,1.3),330,'#ffffff',2.);light('AREA',(2.8,.4,2.8),(0,0,1.3),180,'#ffffff',1.4,shadow=False)
    a=hero();b=Ball('ball_classic');big(b,.55,1.0,.86,.5,z=.95);a.at(-.36,-.25,8).pose('idle',.3,look=(-22,2))
    for sd,g in(('L',1),('R',-1)): a.reach(sd,a.near('Head',(g*.225,.02,.13)),(g,-.2,-.1))
    a.feel('shock');cam((.02,-3.7,1.4),(.02,0,1.58),35,f=6,focus=(-.3,-.3,1.5))
def shots(T,word):
    w=word;end=T['l8']['e']+1.35
    C=[('giant',s_giant,0),('five',s_five,w('l1','five')-.06),('zero',s_zero,T['l2']['s']-.1),('ten',s_ten,T['l3']['s']-.05),('twenty',s_twenty,T['l4']['s']-.08),('header',s_header,w('l4','heading')-.32),('thirty',s_thirty,T['l5']['s']-.05),('tall',s_tall,w('l5','as')-.2),('kick',s_kick,T['l6']['s']-.12),('push',s_push,w('l6','You',1)-.06),('fortyfive',s_fortyfive,T['l7']['s']-.1),('goal',s_goal,w('l7','taller')-.22),('stuck',s_stuck,T['l8']['s']-.12),('above',s_above,w('l8','score')+.25),('half',s_half,w('l8','And')-.08)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
