# 037 · The save of the season (block world). A keeper's clearance hits a striker, loops back over him, and a dog clears it off the line.
from blocks import *
BLUE='#2f6fd0';RED='#d8232f';YEL='#ffc81f'
def pup(s=.95,collar=RED):
    g=Dog(scale=s,collar=collar);g.ears=[]
    for o in g.body.children:
        if abs(o.location.y-.22)<.001 and o.type=='MESH': o.location.z=.099
    g.ears=[o for o in g.neck.children if abs(abs(o.location.x)-.15)<.001 and abs(o.location.z-.30)<.001];return g
def ears(g,a): [setattr(o,'rotation_euler',(math.radians(-a),0,0)) for o in g.ears]
def rail(y,x0=-22,x1=22):
    [box((x1-x0,.09,.10),P_('#f4f4f4'),(0,y,z)) for z in(.55,1.02)];[box((.10,.10,1.05),P_('#f4f4f4'),(x,y,.52)) for x in range(x0,x1+1,2)]
def ground(far=False):
    """a small village ground. far=True: dress the other end too, for cameras that look back up the pitch"""
    day();pitch('pitch',False);plane(260,260,P_('#5fa84e'),(0,0,-.05));goal(52.5,1);C=['#f3c97a','#8fc9e8','#f2a48c','#f6e3b0','#d9b8e8']
    if not far: rail(57.4);[tree(x,60.5+(i%2)*1.6,1.35+.2*(i%3)) for i,x in enumerate((-16,-11.5,-6.8,-2.4,2.2,6.5,11,15.5))];[house(-18+i*9,71,7,5.4,4.8,C[i],('#c2453c','#3d5a9e')[i%2]) for i in range(5)];[cloud(*q) for q in((-12,95,25,2.2),(11,100,31,2.6))]
    else: rail(14);[tree(x,10.5-(i%2)*1.6,1.5+.2*(i%3)) for i,x in enumerate((-13,-8.8,-4.6,-.6,3.6,7.6,12))];[house(-14+i*9,0,7,5.4,4.8,C[i],('#c2453c','#3d5a9e')[i%2],face=180) for i in range(4)];[cloud(*q) for q in((-10,-26,24,2.2),(12,-30,29,2.6))]
def keeper(face='flat'): return Blok(skin=SKN[0],shirt=YEL,pants='#22242c',num=1,front='1',ink='#22242c',hair='short',hairc='#7a2f1a',glove='#ffffff',face=face)
def striker(face='flat'): return Blok(skin=SKN[2],shirt=RED,pants='#ffffff',num=9,front='9',hair='curly',hairc='#1d1512',face=face)
def back(i,face='flat'): return Blok(skin=SKN[(1,3,4)[i]],shirt=BLUE,pants='#ffffff',num=(4,5,3)[i],front=str((4,5,3)[i]),hair=('spiky','short','long')[i],hairc=HRC[(0,1,3)[i]],face=face)
def ball(): return Ball('ball_classic',r=.19)
def hop(a,b,h,x): p=Vector(a).lerp(Vector(b),x);p.z+=4*h*x*(1-x);return p
# ---- shots
def s_save(d):
    ground();g=pup(1.15);b=ball();H=.93
    def fr(t):
        k=rng(t,0,H);z=.75*math.sin(3.14*rng(t,.62,1.35));x=mix(-2.95,-1.9,k) if t<H else mix(-1.9,-1.2,out(rng(t,H,d)));g.at(x,51.9,82 if t<H else 74,max(0,z)).pose('run',t);ears(g,55);g.neck.rotation_euler.x=math.radians(-22 if abs(t-H)<.16 else 0)
        b.at(hop((-.2,46.8,.6),(-1.05,51.8,1.30),.5,k) if t<H else hop((-1.05,51.8,1.30),(1.5,46.4,1.6),.9,rng(t,H,H+.75)),(1,.4,0,t*14));cam(mix((-2.9,44.4,1.0),(-2.3,45.2,1.0),ease(t/d)),(-1.75,52.2,1.30),28,f=6,shake=.02 if t<H else .035,t=t*1.5,focus=(-1.8,51.9,.9))
    return fr
def s_kick(d):
    ground();k_=keeper('shout');s=striker();b=ball();H=.62
    def fr(t):
        if t<.32: k_.at(-.55,mix(46.4,45.2,t/.32),0).pose('run',t)
        else: k_.at(-.55,45.1,0).pose('kick',(t-.32)*1.25)
        s.at(.52,39.6,180).pose('idle',t);b.at((-.35,44.4,.19) if t<H else hop((-.35,44.4,.19),(.6,39.9,1.5),.25,rng(t,H,H+.55)),(1,0,0,t*(3 if t<H else 16)));cam(mix((-.75,33.6,1.75),(-.5,34.2,1.75),ease(t/d)),(0,44.5,1.42),29,f=6,shake=.012,t=t,focus=(-.4,44,1.2))
    return fr
def s_hit(d):
    ground(True);s=striker('shock');b=ball();H=.42
    def fr(t):
        k=rng(t,H,H+.25);s.at(0,38,180).set((40+60*k,30+30*k),(40+60*k,30+30*k),20*k,-10*k,lean=-16*out(k),hd=(0,-10*k));s.feel('shock' if t<H+.5 else 'smug');b.at(hop((.35,43.2,.7),(0,38.35,1.62),.2,rng(t,0,H)) if t<H else hop((0,38.35,1.62),(-.5,43.2,4.3),.7,rng(t,H,H+.8)),(1,0,0,-t*13));cam(mix((-.5,43.4,1.55),(-.35,42.9,1.6),ease(t/d)),(0,38,1.62),29,f=5,shake=.012 if t<H else .03,t=t*1.5,focus=(0,38,1.5))
    return fr
def s_loop(d):
    ground();k_=keeper('shock');b=ball()
    def fr(t):
        x=t/d;a=ease(rng(t,d*.70,d*.98));k_.at(0,45,150*a).set((60+80*math.sin(3.14*x),26),(60+80*math.sin(3.14*x),26),hd=(0,-26*(1-a)),bz=.16*abs(math.sin(3.14*rng(t,.35,.95))));b.at(hop((.9,40.2,1.9),(.0,49.6,.9),2.6,x*.98+.02),(1,0,0,t*4));cam(mix((-.7,38.6,.75),(-.4,38.9,.75),x),(.05,45,2.35),27,f=6,shake=.012,t=t,focus=(0,45,1.6))
    return fr
def s_empty(d):
    ground();b=ball()
    def fr(t):
        x=t/d;y=mix(47.0,50.4,x);b.at((mix(-.9,-.1,x),y,.19+.16*abs(math.sin(t*7))*(1-x)),(1,0,0,t*9));cam(mix((-1.6,43.3,.75),(-.6,44.9,.8),ease(x)),mix((-.5,52,1.25),(0,52.5,1.2),x),24,f=9,shake=.015,t=t,focus=(0,y,.3))
    return fr
def s_nobody(d):
    ground();k_=keeper('shock');B=[back(i,'shout') for i in range(3)];b=ball();S_=[(-2.7,41.6),(2.6,40.8),(0,43.6),(1.2,38.6)];A=[]
    for i,(x,y) in enumerate(S_[:3]):
        L=math.hypot(-.0-x,50.2-y)-2.6;a=arrow(L,.34,.8,flat('#ffd21c',1.05),.05);A.append((a,x,y))
    def fr(t):
        by=mix(50.0,50.9,t/d);b.at((0,by,.19),(1,0,0,t*8))
        for i,p in enumerate(B+[k_]):
            n=(0,1,3,2)[i];x,y=S_[n];an=math.degrees(math.atan2(-x,50.2-y));p.at(x+(-x*.04*t),y+t*.9,180-an).pose('run',t,i*.3)
        for i,(a,x,y) in enumerate(A): k=out(rng(t,.05+i*.1,.45+i*.1));an=math.atan2(50.2-y,-x);a.location=(x+.75*math.cos(an),y+.75*math.sin(an)+t*.5,.05);a.rotation_euler=(0,0,an);a.scale=(max(.01,k),1,1)
        cam(mix((0,34.0,16.5),(0,35.2,15.6),ease(t/d)),(0,46.6,0),29,f=12,shake=.01,t=t)
    return fr
def s_him(d):
    ground();g=pup(1.15)
    def fr(t):
        k=rng(t,d-.38,d);g.at(mix(-6.3,-4.9,k*k),53.3,mix(18,80,ease(k*1.6))).pose('stand' if k<=0 else 'run',t);ears(g,0 if k<=0 else 50)
        if k<=0: g.neck.rotation_euler=(math.radians(-6),0,math.radians(26*ease(rng(t,.25,.6))-8))
        cam(mix((-5.9,49.0,.95),(-5.95,50.4,.92),ease(t/d)),mix((-6.15,53.2,.95),(-6.0,53.2,.92),t/d),31,f=4,shake=.01,t=t,focus=(-6.2,52.9,.9))
    return fr
def s_run(d):
    ground();g=pup(1.1);b=ball();g.at(0,0)
    def fr(t):
        x=mix(-5.4,1.2,t/d);g.at(x,52.1,90).pose('run',t);ears(g,58);g.neck.rotation_euler=(math.radians(-8),0,0);b.at((2.6,mix(50.2,51.7,t/d),.19),(1,0,0,t*7));cam((x+mix(.9,.3,ease(t/d)),47.2,.62),(x+mix(.35,.75,ease(t/d)),52.1,.82),29,f=5,shake=.03,t=t*2,focus=(x,52.1,.6))
    return fr
def s_knock(d):
    ground();g=pup(1.15);b=ball();H=.42
    def fr(t):
        k=rng(t,0,H);x=mix(.6,2.0,k) if t<H else mix(2.0,2.7,out(rng(t,H,d)));g.at(x,52.0,86 if t<H else 78,.42*max(0,math.sin(3.14*rng(t,.12,.95)))).pose('run',t*.8);ears(g,55);g.neck.rotation_euler=(math.radians(20-48*ease(rng(t,H-.12,H+.06))),0,0)
        b.at(hop((2.75,51.2,.5),(2.85,51.9,.80),.05,k) if t<H else hop((2.85,51.9,.80),(4.6,45.4,2.7),.8,rng(t,H,H+.9)),(1,.5,0,t*12));cam(mix((3.3,45.6,.95),(2.9,46.3,1.0),ease(t/d)),(2.35,52.1,1.18),28,f=6,shake=.02 if t<H else .035,t=t*1.5,focus=(2.2,52,.8))
    return fr
def s_heads(d):
    ground(True);P=[striker('shock'),back(0,'shock'),keeper('shock')]
    def fr(t):
        for i,p in enumerate(P): w=math.sin(t*7+i);p.at((.05,1.05,-1.05)[i],(39.2,38.0,38.1)[i],(180,172,188)[i]).set((158,-20+3*w),(158,-20-3*w),hd=(16*math.sin(t*2.4+i*2),-4),bz=.01*w)
        P[0].feel('shock' if t<d*.6 else 'cry');cam(mix((-.4,45.9,1.5),(-.15,45.0,1.55),ease(t/d)),(0,38.4,1.55),29,f=6,shake=.012,t=t,focus=(0,38.8,1.6))
    return fr
SH_=(RED,BLUE,YEL,'#2ea36b')
def shirt(g,c,ink='#ffffff'):
    a=box((.45,.60,.46),P_(c),(0,-.15,.10),bev=.07,parent=g.body);w=words3d('?',.30,flat(ink,1.),(0,-.462,.08),depth=0,parent=g.body);return [a,w]
def s_team(d):
    ground();g=pup(1.5);K=[shirt(g,c,'#22242c' if c==YEL else '#ffffff') for c in SH_];P=[striker('shout'),back(0,'shout'),keeper('grin')];q=words3d('?',1.15,flat('#ffd21c',1.1),(0,0,0),depth=.06)
    def fr(t):
        i=int(t/.42)%4 if t<1.9 else 2;[show(k,j==i) for j,k in enumerate(K)];g.at(0,46.0,5*math.sin(t*2),.04*abs(math.sin(t*7))).pose('sit',t);P[0].at(-1.12,47.2,14).set((3,3),(84,-26+8*math.sin(t*9)),hd=(24,8));P[1].at(1.12,47.2,-14).set((84,-26+8*math.sin(t*9+1)),(3,3),hd=(-24,8));P[2].at(0,48.6,0).set((150,30),(150,30),hd=(0,2),bz=.04*abs(math.sin(t*8)))
        for p in P[:2]: p.feel('shout' if int(t*4)%3 else 'flat')
        pop(q,t,.55,s=1.);q.location=(0,47.6,2.62+.04*math.sin(t*4));q.rotation_euler=(math.radians(90),0,math.radians(16*math.sin(t*2.2)));cam(mix((.4,39.6,1.35),(.1,40.4,1.35),ease(t/d)),(0,46.5,1.35),29,f=6,shake=.01,t=t,focus=(0,46,1.3))
    return fr
def cover():
    kib.FOG[0]=None;sky('#46b86a','#1f8a48',.9);cyc('#27a055');light('AREA',(-3,-3.4,4),(0,0,1.2),420,'#fff0dc',2.);light('AREA',(3,-1,3),(0,0,1.2),160,'#d8ffe0',1.6,shadow=False);g=pup(1.52);g.at(-.1,.0,8).pose('sit',.0);g.neck.rotation_euler.z=0;shirt(g,YEL,'#22242c');b=Ball('ball_classic',r=.30);b.at((.82,-.4,.30),(1,.3,0,.6));m=mat('#f4f4f2',.45);[cyl(.07,2.02,m,(x,.9,1.01)) for x in(-1.35,1.35)];cyl(.07,2.84,m,(0,.9,2.02),(0,90,0));cam((.05,-6.3,1.7),(.0,0,1.5),33,f=8,focus=(0,-.4,1.1))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word
    C=[('save',s_save,0),('kick',s_kick,s('l2')-.08),('hit',s_hit,w('l2','straight')-.04),('loop',s_loop,s('l3')-.06),('empty',s_empty,w('l3','And')-.08),('nobody',s_nobody,s('l4')-.06),('him',s_him,s('l5')-.1),('run',s_run,s('l6')-.1),('knock',s_knock,w('l6','knocked')-.32),('heads',s_heads,s('l7')-.12),('team',s_team,s('l8')-.1)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
