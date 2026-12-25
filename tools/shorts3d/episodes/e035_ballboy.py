# 035 · The ball boy who won it (Liverpool 4-0 Barcelona, 7 May 2019). Script and words in e035_ballboy.json.
from sets import *
RED=dict(shirt='#d3202b',trim='#ffffff',shorts='#d3202b',socks='#d3202b',boots='#f4f4f2',ink='#ffffff')
STR=dict(shirt='#d9f23c',trim='#14203f',shorts='#d9f23c',socks='#d9f23c',boots='#17181b',ink='#14203f',chest_ink='#14203f')
GKS=dict(shirt='#3f8fe0',trim='#3f8fe0',shorts='#14203f',socks='#3f8fe0',boots='#17181b',ink='#ffffff',long=True,number=1,gloves='#f4f4f2')
KID=dict(shirt='#20283a',trim='#d3202b',shorts='#20283a',socks='#20283a',legs='#20283a',boots='#f4f4f2',chest_ink='#ffffff',long=True)
P_=[('toon-p5','#efc3a2','#2f2018'),('toon-p6','#e2ae88','#4a2f1c'),('toon-p3','#c98f68','#1d1410'),('toon-p2','#ecbd9a','#8a5a30')]
def opp(i,n): b,s,h=P_[i%4];return Man(b,skin=s,hair=h,**STR,number=n)
def boy(i=0): b,s,h=(('toon-k1','#f0c8a2','#6b4526'),('toon-k2','#8f5a3a','#17110f'),('toon-k1','#e6b592','#c08a45'))[i];return Man(b,skin=s,hair=h,**KID)
def striker(): return Man('toon-p3',skin='#5c3a26',hair='#15100e',**RED,number=27)
def taker(): return Man('toon-p1',skin='#b07a52',hair='#1d1410',**RED,number=66)
def coach(): return Man('toon-p6',skin='#e2ae88',hair='#3a2a20',shirt='#8c1420',trim='#8c1420',shorts='#1d2230',socks='#1d2230',legs='#1d2230',boots='#f4f4f2',long=True)
def lit(face=-1): light('SUN',(-8,face*13,15),(0,0,0),2.9,'#f4f8ff',angle=.05);light('SUN',(9,face*9,8),(0,0,0),1.0,'#c4d6ff',shadow=False);light('SUN',(3,-face*12,9),(0,0,0),1.3,'#e8efff',shadow=False);light('SUN',(2,face*14,3),(0,0,0),.9,'#fff6ea',shadow=False)
def night(st='N',face=-1,rows=11):
    sky('#33457e','#0a1233',.9);lit(face);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=rows,crowd=('crowd_red_0','crowd_red_1','crowd_mixed_0','crowd_red_0'),board='#a3141f')
    lamps(((-30,74),(30,74),(-30,-74),(30,-74)));return R
def flag(): cyl(.022,1.5,mat('#f4f4f2',.5,key='pole'),(-34,52.5,.75));return box((.42,.015,.3),mat('#ffd23a',.6,key='flg'),(-33.79,52.5,1.33))
def bowl(m,b,t,c,v=4.,to=(0,-1)):
    """after at(): crouches a little and rolls the ball along the grass; it leaves his hand at c"""
    M=m.root.matrix_basis if False else Matrix.Translation(m.root.location)@m.root.rotation_euler.to_matrix().to_4x4();L=lambda x,y,z:M@Vector((x,y,z));dip=ease(rng(t,c-.45,c-.1))*(1-.95*ease(rng(t,c+.08,c+.4)));m.pose('sit_down',.20*dip,lean=12*dip,look=(0,-10-26*dip),plant=True,curl=.2);u=ease(rng(t,c-.28,c));w=t-c
    h=Vector(mix((-.27,.16,.62),(-.20,-.44,.44),u));m.reach('R',L(*h),(0,1,.2));r=.11
    if w<0: p=m.joint('RightHand')+Vector((to[0]*.05,to[1]*.05,-.09));b.at(p,(1,0,0,0));s=p
    else: q=L(-.20,-.49,.36);d=v*w;b.at((q.x+to[0]*d,q.y+to[1]*d,r+max(0,(q.z-r)*(1-(w/.16)**2)) if w<.16 else r),(-to[1],to[0],0,d/r*.6))
def s_boy(d):
    R=night('N');fl=flag();k=boy();b=Ball('ball_classic');light('AREA',(-34.2,50.2,2.4),(-32.95,54.,1.1),60,'#fff2e0',1.6,shadow=False)
    def fr(t):
        bounce(R,t,.06);fl.rotation_euler=(0,0,.3*math.sin(t*6));k.at(-32.95,54.,0);bowl(k,b,t,.62,3.6,(.05,-1));k.feel('smug' if t>.25 else 'happy');q=ease(t/d);cam(mix((-33.25,50.5,.85),(-33.05,51.2,.85),q),mix((-33.0,54,.98),(-32.95,54,1.02),q),27,shake=.012,t=t,f=4)
    return fr
def s_tiny(d):
    R=night('S',1);k=boy();b=Ball('ball_classic');goal(-52.5,-1);[box((14,.13,.02),mat('#eef3ff',.6,key='x'),(0,0,-.05))]
    def fr(t):
        bounce(R,t,.10,2.);k.at(0,-20,180).pose('idle',t);p=k.near('Spine01',(.30,-.05,-.22));k.reach('L',p+Vector((-.13,0,-.05)),(-1,-.4,0));b.at(p,(1,0,0,.3));q=ease(t/d);cam(mix((.5,-17.2,1.0),(1.0,-11.6,2.9),q),mix((0,-26,1.9),(0,-32,3.6),q),23,shake=.012,t=t,f=9,focus=(0,-20,1))
    return fr
def s_board(d,st,hits):
    sky('#33457e','#0a1233',.9);lit();pitch('pitch');B=scoreboard((0,0,4.6),'#d3202b','#d9f23c',st);lamps(((-5,22),(5,22)),h=11)
    def fr(t): B(sum(t>=h for h in hits));q=ease(t/d);z=ease(rng(t,hits[0]-.25,hits[0]+.4));cam(mix(mix((-1.8,-19.5,2.4),(.6,-18.5,3.0),q),mix((-1.0,-15.6,3.0),(.3,-14.9,3.6),q),z),(0,0,4.55),28,f=9,shake=.02+.06*sum(math.exp(-abs(t-h)*10) for h in hits),t=t*2)
    return fr
def s_spot(d,on):
    lab();c=coach();box((2.5,.08,1.5),mat('#f4f4f2',.6,key='wb'),(0,.6,2.92),bev=.02);box((2.34,.04,1.34),mat('#2fae5a',.8,key='wg'),(0,.55,2.92));ln=mat('#ffffff',.7,key='wl');box((.02,.02,1.34),ln,(0,.52,2.92));tube([(.26*math.cos(a/24*6.283),.52,2.92+.26*math.sin(a/24*6.283)) for a in range(24)],.011,ln,True)
    for i,(x,z) in enumerate(((.35,3.3),(.42,2.58),(.72,3.05),(.95,2.75))): cyl(.085,.03,mat('#d9f23c',.5,key='ds'),(x,.50,z),(90,0,0))
    for x,z in ((-.4,3.3),(-.55,2.62),(-.85,2.98)): cyl(.085,.03,mat('#d3202b',.5,key='dr'),(x,.50,z),(90,0,0))
    e=title3d('!',1.1,(.92,.1,1.55),'#ffe14a','#5b4300',.12)
    def fr(t):
        k=ease(rng(t,on-.25,on+.05));c.at(0,-.2,0).pose('idle',t,look=(mix(14,0,k),mix(-20,0,k)));c.reach('R',c.joint('RightHand').lerp(c.near('Head',(-(.215+.03*abs(math.sin(t*7))),-.05,.02)),k),(-1,-.3,-.5));c.feel('think' if t<on else 'smug');pop(e,t,on);q=ease(t/d);cam(mix((-.6,-6.2,2.0),(.25,-5.5,1.95),q),(0,0,1.98),26,f=9)
    return fr
def s_out(d):
    R=night('S',1);A=[opp(0,3),opp(1,15)];b=Ball('ball_classic');blades(.2,52.6,1.7,11000)
    def fr(t):
        bounce(R,t,.05);y=49.6+t*2.6*(1-.12*t);b.at((.12+.05*t,y,.11),(-1,0,0,(y-49)/.11));k=ease(rng(t,.45,.9))
        for i,m in enumerate(A): m.at((-.75,.8)[i]*(1+.05*t),(48.6,47.9)[i]-max(0,t-.8)*.7,mix(180,360*i,k)).pose('walk' if t>.8 else 'idle',t+i*.5);m.feel(('flat','talk')[i])
        q=ease(t/d);cam(mix((.75,55.2,.34),(.5,55.5,.5),q),(.05,49.5,.92),26,shake=.012,t=t,f=6,focus=(0,50.5,.6))
    return fr
def s_sleep(d,on):
    R=night('N');A=[opp(0,3),opp(1,15),opp(2,20)];Z=[(title3d('Z',s,(0,0,0),'#ffffff','#0b2f4a',.05),i,u) for i in range(3) for s,u in((.40,0.),(.55,.5))]
    def fr(t):
        bounce(R,t,.05);k=ease(rng(t,on-.2,on+.25))
        for i,m in enumerate(A): m.at((-.72,.05,.80)[i],(20.5,20,20.6)[i],(10,0,-10)[i]).pose('idle_relaxed',t*.5+i,look=((8,-6,-9)[i]*k,7*k),lean=4*k);m.feel('flat' if t<on-.05 else 'blink')
        for o,i,u in Z: v=((t-on)*.55+u+i*.17)%1.;h=A[i].joint('Head');o.location=(h.x+.16+.22*v,h.y-.1,h.z+.30+.42*v);show(o,t>on+u*.5);o.scale=(.4+.7*v,)*3
        q=ease(t/d);cam(mix((.4,15.7,1.5),(-.1,16.3,1.55),q),(.03,20,1.52),27,shake=.01,t=t,f=6)
    return fr
def s_brief(d):
    R=night('N');c=coach();A=[boy(0),boy(1),boy(2)]
    def fr(t):
        bounce(R,t,.05);c.at(-.80,20.5,28).pose('talk',t,look=(16,8));c.feel('talk' if int(t*7)%2 else 'talk2')
        for i,m in enumerate(A): m.at((-.02,.56,1.10)[i],(19.7,20.1,20.6)[i],(-24,-30,-36)[i]).pose('nod' if t>.5+i*.12 else 'idle',t+i*.3,look=(-18,-12));m.feel(('smug','happy','grin')[i])
        q=ease(t/d);cam(mix((.5,15.2,1.35),(.2,15.7,1.35),q),(.12,20,1.22),26,shake=.012,t=t,f=6)
    return fr
def s_quick(d,on):
    R=night('N');A=[boy(1),boy(0),boy(2)];B=[Ball('ball_classic') for _ in A]
    def fr(t):
        bounce(R,t,.05)
        for i,(m,b) in enumerate(zip(A,B)): m.at((-.78,.05,.86)[i],(20.4,20,20.4)[i],0);bowl(m,b,t,on+(i-1)*.09,3.4,((-.03,.02,.05)[i],-1));m.feel(('grin','smug','laugh')[i])
        q=ease(t/d);cam(mix((.35,16.2,.75),(-.1,16.0,.62),q),(.05,20,.92),26,shake=.012,t=t,f=6)
    return fr
def s_more(d):
    R=night('N');m=striker();A=[taker(),Man('toon-p5',skin='#efc3a2',hair='#6b4526',**RED,number=14)];l=title3d('1 MORE',.62,(0,20.4,2.62),'#ffe14a','#4a0a10',.1)
    def fr(t):
        bounce(R,t,.14,2.2);pop(l,t,.12)
        for i,a in enumerate(A): a.at((-.86,.86)[i],20.9,(14,-14)[i]).pose('applause',t+i*.4);a.feel(('shout','grin')[i])
        m.at(0,20,0).pose('idle',t);k=ease(rng(t,.05,.3));m.reach('R',m.joint('RightHand').lerp(m.near('Head',(-.40,-.12,.26+.03*math.sin(t*12))),k),(-1,0,-.3));m.feel('shout' if t<1.1 else 'grin');q=ease(t/d);cam(mix((.5,15.4,1.5),(.05,16.0,1.6),q),(0,20,1.72),26,shake=.015,t=t,f=6)
    return fr
def s_corner(d):
    R=night('S',1);fl=flag();k=boy();a=opp(1,15);r=taker();b=Ball('ball_classic');b2=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.05);c=.42;p=Vector((-31.2,48.3,.11)).lerp(Vector((-30.5,56.6,.11)),out(rng(t,c,c+1.7))*.98) if t>c else Vector((-31.9+t*.9,48.3,.11));b.at(p,(-1,.1,0,(p.y-48)/.11*.8));a.at(-30.9,46.6+min(t,.5)*1.4,190).pose('football_pass' if t>c-.25 else 'jog',.35+(t-c) if t>c-.25 else t,loop=False if t>c-.25 else True,inplace=True);r.at(-32.6,45.4+min(t,1.)*1.2,180).pose('jog' if t<1. else 'idle',t);r.feel('oh')
        k.feel('look_l' if t<.9 else 'smug');k.at(-32.15,54.4,mix(170,198,ease(rng(t,.7,1.3)))).pose('idle',t,look=(0,0));h=k.near('Spine01',(0,-.33,-.12));b2.at(h,(1,0,0,.4));k.reach('L',h+Vector((-.12,.03,-.02)),(-1,0,-.6));k.reach('R',h+Vector((.12,.03,-.02)),(1,0,-.6));q=ease(t/d);cam(mix((-32.9,59.2,1.95),(-32.7,58.3,1.8),q),(-31.7,49.5,.72),25,shake=.015,t=t,f=8,focus=(-32,53,1))
    return fr
def s_rolled(d):
    R=night('N');fl=flag();k=boy();r=taker();b=Ball('ball_classic');to=Vector((-.62,-2.05));L=to.length;to.normalize()
    def fr(t):
        bounce(R,t,.05);c=.42;fl.rotation_euler=(0,0,.3*math.sin(t*6));k.at(-32.55,54.3,-10);bowl(k,b,min(t,c+.42),c,4.6,to);k.feel('smug' if t>c else 'happy');r.at(-34.1+.15*rng(t,0,.5),50.6,135).pose('jog' if t<.4 else 'idle',t,look=(20,14));r.feel('happy' if t<.8 else 'grin');q=ease(t/d);cam(mix((-33.1,45.7,1.15),(-33.25,46.3,1.2),q),(-33.3,53,1.0),25,shake=.012,t=t,f=8,focus=(-33,53,1))
    return fr
def s_backs(d):
    R=night('N');goal(52.5,1);A=[opp(0,3),opp(1,15),opp(2,20),opp(3,18)];g=Man('toon-p9',skin='#f0c8a8',hair='#c99a52',**GKS)
    def fr(t):
        bounce(R,t,.05);g.at(.2,51.3,170).pose('idle',t)
        for i,m in enumerate(A): m.at((-1.25,-.42,.45,1.3)[i],(47.4,46.6,46.9,47.6)[i],(195,172,190,165)[i]).pose(('idle','talk','idle_relaxed','idle_talk')[i],t+i,look=((10,-20,20,8)[i],0))
        q=ease(t/d);cam(mix((-.8,41.0,1.6),(.2,41.5,1.65),q),(0,47,1.3),26,shake=.012,t=t,f=7)
    return fr
def s_trick(d):
    R=night('N');fl=flag();r=taker();b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.05);c=.42;b.at((-33.5,51.9,.11),(1,0,0,.5));k=ease(rng(t,c-.05,c+.25));y=50.2-1.1*min(t,c)+(max(0,t-c-.1)*2.6);r.at(-33.15,y,180*k).pose('walk' if t<c else 'sprint',t,look=(0,0) if t<c-.15 else (40*(1-k),0));r.feel('flat' if t<.25 else 'shock');q=ease(t/d);cam(mix((-33.75,46.3,1.45),(-33.6,46.0,1.4),q),(-33.35,50.5,1.12),26,shake=.02,t=t,f=6,focus=(-33.2,49.8,1.3))
    return fr
def s_striker(d):
    R=night('N');goal(52.5,1);m=striker();A=[opp(0,3),opp(3,18)];g=Man('toon-p9',skin='#f0c8a8',hair='#c99a52',**GKS)
    def fr(t):
        bounce(R,t,.05);m.at(0,46,mix(-8,14,ease(rng(t,.2,.6)))).pose('ready_shuffle' if t>.55 else 'idle',t,look=(mix(-20,16,ease(rng(t,.1,.45))),0));m.feel('think' if t<.3 else 'shock' if t<.62 else 'grin');g.at(-.6,51.2,180).pose('idle',t)
        for i,a in enumerate(A): a.at((-1.45,1.4)[i],(48.6,48.9)[i],(170,195)[i]).pose('idle_talk',t+i*.8)
        q=ease(t/d);cam(mix((.5,41.5,1.5),(.1,42.7,1.55),q),(0,46,1.42),28,shake=.012,t=t,f=4)
    return fr
def s_goal(d):
    R=night('S',1);goal(52.5,1,back=False);n=SoftNet();m=striker();A=[opp(0,3),opp(1,15)];g=Man('toon-p9',skin='#f0c8a8',hair='#c99a52',**GKS);b=Ball('ball_classic',r=.13);h=Vector((-.6,54.0,1.75));X=Vector((.1,47.9,.4))
    def fr(t):
        hit=.24;w=t-hit;bounce(R,t,.06 if w<.1 else .22,2.4);p=X.lerp(h,rng(t,-.06,hit)) if w<0 else Vector((h.x,h.y,max(.13,h.z-2.*max(0,w-.12)**2)));kk=0 if w<0 else .62*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);n.at(h.x,p.z,kk);b.at((p.x,p.y+max(0,kk*.9-.05),p.z),(1,0,0,-min(t,hit+.1)*16))
        m.at(.25,47.2,180).pose('celebrate_roar',.25+max(0,w),loop=False,inplace=True);m.feel('shout')
        if w>.05: e=ease(rng(w,.05,.3));[m.reach(sd,m.joint(jn).lerp(m.near('Head',(q*.46,.04,.40)),e),(q,0,0)) for sd,jn,q in(('L','LeftHand',1),('R','RightHand',-1))]
        for i,a in enumerate(A): a.at((-1.5,1.75)[i],(48.7,47.9)[i],mix(20,170,ease(rng(t,.05,.4)))).pose('idle',t+i);a.feel('shock')
        g.at(1.35,51.2,mix(60,20,rng(t,0,.4))).pose('idle',t,look=(-50*rng(t,.05,.3),0));q=ease(t/d);cam(mix((-.35,58.6,1.4),(-.05,57.7,1.5),q),(.05,50,1.3),27,shake=.012+(.04*math.exp(-w*5) if w>0 else 0),t=t*1.5,f=7,focus=(0,52,1.3))
    return fr
def s_fists(d):
    R=night('N');k=boy();fl=flag();light('AREA',(-34.0,50.2,2.4),(-32.9,54.,1.1),55,'#fff2e0',1.6,shadow=False);g=random.Random(2);CF=[(box((.09,.012,.06),flat(g.choice(['#d3202b','#ffffff','#ffd23a']),1.),(0,0,0)),g.uniform(-2.4,2.4),g.uniform(-.6,3),g.uniform(0,4),g.uniform(.6,1.2)) for _ in range(60)]
    def fr(t):
        bounce(R,t,.24,2.6);k.at(-32.9,54,0,.13*abs(math.sin(t*6.5))).pose('idle',t,curl=1.)
        for sd,q in(('L',1),('R',-1)): k.reach(sd,k.near('Head',(q*.34,-.08,.20+.05*math.sin(t*13))),(q,0,-.5))
        k.grip(1.);k.feel('laugh' if t>.25 else 'shout')
        for o,x,y,z,v in CF: o.location=(-32.9+x+.2*math.sin(t*2+z),54.8+y,(z-t*v)%4);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam(mix((-33.2,50.6,1.05),(-32.95,51.4,1.1),q),mix((-32.9,54,1.02),(-32.9,54,1.0),q),27,shake=.015,t=t,f=4)
    return fr
def cover():
    kib.FOG[0]=None;sky('#ff9a9a','#a3141f',.8);cyc('#d3202b');light('AREA',(-2.6,-3.2,3.2),(0,0,1.1),230,'#fff4e2',2.);light('AREA',(2.8,1.2,2.4),(0,0,1.1),170,'#ffe0e0',1.4,shadow=False);k=boy();b=Ball('ball_classic',r=.13);k.at(0,0,4).pose('idle',.4,look=(-10,0));h=k.near('Spine01',(0,-.27,-.03));b.at(h,(.3,.2,1,.8));k.reach('L',h+Vector((.12,.05,-.03)),(1,.3,-.4));k.reach('R',h+Vector((-.12,.05,-.03)),(-1,.3,-.4));k.feel('smug');cam((.04,-2.0,1.31),(.0,0,1.36),36,f=6,focus=(0,-.15,1.2))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;last=list(T)[-1];end=T[last]['e']+1.35;b1=s('l2')-.1;sp=s('l3')-.1;sl=w('l3','the',1)-.1;qk=w('l4','be')-.15;b2=s('l5')-.1;t1=w('l2','three')-b1;t2=w('l5','three')-b2
    C=[('boy',s_boy,0),('tiny',s_tiny,w('l1','League')-.05),('board1',lambda d:s_board(d,[(0,0,'GAME 1'),(0,1,'GAME 1'),(0,2,'GAME 1'),(0,3,'GAME 1')],(t1-.05,t1+.1,t1+.26)),b1),('spot',lambda d:s_spot(d,w('l3','noticed')-sp),sp),('out',s_out,w('l3','When')-.08),('sleep',lambda d:s_sleep(d,w('l3','switches')-sl),sl),('brief',s_brief,s('l4')-.1),('quick',lambda d:s_quick(d,w('l4','quick')-qk),qk),('board2',lambda d:s_board(d,[(0,0,'GAME 2'),(1,0,'GAME 2'),(2,0,'GAME 2'),(3,0,'GAME 2')],(t2-.05,t2+.1,t2+.26)),b2),('more',s_more,w('l5','One')-.08),('corner',s_corner,s('l6')-.1),('rolled',s_rolled,w('l6','And')-.08),('backs',s_backs,s('l7')-.06),('trick',s_trick,w('l7','looking')+.42),('striker',s_striker,w('l7','Except')-.08),('goal',s_goal,s('l8')-.06),('fists',s_fists,T['l8']['e']-.06)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
