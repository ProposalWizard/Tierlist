# 017 · The goalkeeper who went up (Carlisle 2-1 Plymouth, 8 May 1999). Script and words in e017_lastminute.json.
from sets import *
BLU=dict(shirt='#1d55c4',trim='#ffffff',shorts='#ffffff',socks='#1d55c4',boots='#17181b',ink='#ffffff')
WHI=dict(shirt='#f2f4f2',trim='#137a45',shorts='#137a45',socks='#f2f4f2',boots='#17181b',ink='#137a45')
KRED=dict(shirt='#d81f2a',trim='#d81f2a',shorts='#17181b',socks='#d81f2a',boots='#17181b',ink='#ffffff',long=True,number=1,gloves='#f4f4f2')
KYEL=dict(shirt='#ffc928',trim='#ffc928',shorts='#17181b',socks='#ffc928',boots='#f4f4f2',long=True,number=1,gloves='#2a2d36')
P_=[('toon-p6','#e2ae88','#4a2f1c'),('toon-p5','#efc3a2','#a8743a'),('toon-p3','#d9a27c','#2a1c14'),('toon-p1','#e6b592','#3a2416'),('toon-p5','#e2ae88','#2f2018'),('toon-p6','#8f5a3a','#17110f')]
def hero(): return Man('toon-p2',skin='#ecbd9a',hair='#5b3c25',**KRED)
def rival(): return Man('toon-p3',skin='#e2ae88',hair='#6b4a2c',**KYEL)
def man(i,kit,n=None): b,s,h=P_[i%6];return Man(b,skin=s,hair=h,**{**kit,**({'number':n} if n else {})})
def fan(i):
    b,s,h=P_[i%6];return Man(b,skin=s,hair=h,shirt=('#1d55c4','#2b6fe0','#1746a8')[i%3],trim='#ffffff',shorts='#2b3550',socks='#2b3550',legs=('#2f3e5e','#4a4f5c','#6b5a44')[i%3],boots='#f4f4f2',long=i%2==0,**({'pattern':'stripes:.075','second':'#ffffff'} if i in(1,4) else {}))
def day(st='N',rows=9):
    sky('#dcefff','#4a9fe8',.95);light('SUN',(-9,-12,16),(0,0,0),3.1,'#fff1d6',angle=.05);light('SUN',(10,9,9),(0,0,0),1.0,'#cfe4ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=rows,crowd=('crowd_blue_0','crowd_mixed_0','crowd_blue_1','crowd_blue_0'),board='#12305f')
    return R
def front(): light('SUN',(4,14,7),(0,0,0),1.5,'#fff4e2',shadow=False)   # lifts faces that look towards +y
def steps(safe=False):
    """the foot of the table: 22, 23, 24, and a trapdoor under 24. door(k): 0 shut .. 1 open"""
    lab();O=[]
    for i,(c,h) in enumerate((('#8f9aa8',2.9),('#6f7b8b',2.4))): x=-1.32+i*1.3;box((1.26,1.2,h),mat(c,.7,key='st'+c),(x,0,h/2),bev=.03);title3d(str(22+i),.72,(x,-.62,h-.5),'#ffffff','#2b3442',.04)
    m=mat('#d8232f',.6,key='stR');x=1.28;h=1.9
    for q in(-1,1): box((.05,1.2,h),m,(x+q*.605,0,h/2));box((1.26,.05,h),m,(x,q*.575,h/2))
    title3d('24',.72,(x,-.62,h-.5),'#ffffff','#5a0b12',.04);L=[]
    for q in(-1,1): r=D.objects.new('hinge',None);kib.S.collection.objects.link(r);r.location=(x+q*.58,0,h);box((.58,1.1,.05),mat('#ffd23a',.5,key='lid'),(-q*.29,0,-.025),parent=r);L.append((r,q))
    def door(k):
        for r,q in L: r.rotation_euler=(0,-q*math.radians(88)*k,0)
    door(0);return door
def s_run(d):
    R=day('S');goal(-52.5,-1);front();k=hero();B=scoreboard((0,-57,15.5),'#1d55c4','#f2f4f2',[(1,1,'0:10'),(1,1,'0:09'),(1,1,'0:08')],size=2.2,rot=180)
    def fr(t):
        bounce(R,t,.08);y=-24+t*6.2;k.at(.1*math.sin(t*2),y,180).pose('sprint',t);k.feel('shout');B(min(2,int(t/.9)));q=ease(t/d);cam((mix(-.25,.4,q),y+mix(3.9,3.2,q),mix(.75,.95,q)),(0,y,mix(1.75,1.6,q)),23,shake=.03,t=t*1.6,f=9)
    return fr
def s_above(d):
    R=day('NS');goal(52.5,1);goal(-52.5,-1);k=hero();A=[man(0,BLU,5),man(1,BLU,8),man(3,BLU,9)];W_=[man(2,WHI,4),man(4,WHI,6)];g=rival();y0,y1=-45,33;T_=Trail([(0,y0+(y1-y0)*i/40,.25) for i in range(41)],.75,'#ffe14a',1.1)
    def fr(t):
        q=rng(t,-.15,d+.1);y=mix(y0,y1,q);k.root.scale=(5.4,)*3;k.at(0,y,180).pose('sprint',t*.85,inplace=True);T_.at(rng(y-1.5,y0,y1))
        for i,m in enumerate(A): m.root.scale=(3.4,)*3;m.at((-11,11,-6)[i],(36,41,45)[i],(180,150,200)[i]).pose('ready_shuffle',t+i)
        for i,m in enumerate(W_): m.root.scale=(3.4,)*3;m.at((7,-12)[i],(45,46)[i],0).pose('ready_shuffle',t+i*.4)
        g.root.scale=(3.4,)*3;g.at(0,50.5,0).pose('ready_shuffle',t);c=ease(t/d);cam(mix((0,-52,80),(0,-34,74),c),mix((0,-8,0),(0,3,0),c),21,f=16)
    return fr
def s_table(d,fall):
    door=steps();a=man(1,BLU,7);b=man(2,dict(shirt='#ff9d2e',trim='#17181b',shorts='#17181b',socks='#ff9d2e',boots='#17181b',ink='#17181b'),4);c=man(3,dict(shirt='#8a3bb8',trim='#ffffff',shorts='#ffffff',socks='#8a3bb8',boots='#17181b',ink='#ffffff'),8)
    def fr(t):
        w=t-fall;door(out(rng(w,0,.16)));z=1.9-(4.9*max(0,w-.04)**2 if w>0 else 0);a.at(1.28,-.05,-14,max(-.6,z)).pose('idle',t,look=(0,16 if w<-.5 else 0));a.feel('worry' if w<0 else 'shock');a.see(z>.0)
        if w>0: a.reach('L',a.near('Head',(.38,-.05,.5)),(1,0,0));a.reach('R',a.near('Head',(-.38,-.05,.5)),(-1,0,0))
        c.at(-1.32,0,12,2.9).pose('idle',t+1,look=(20,10));c.feel('smug' if w<0 else 'shock');b.at(-.02,0,14,2.4).pose('idle',t,look=(22,12));b.feel('happy' if w<0 else 'shock');q=ease(t/d);cam(mix((-.8,-9.4,3.3),(.45,-8.2,3.1),q),mix((0,0,2.75),(.1,0,2.6),q),26,f=9)
    return fr
def s_who(d):
    R=day('N');k=hero();A=[man(0,BLU,5),man(3,BLU,9)]
    def fr(t):
        bounce(R,t,.04);k.at(0,30,0).pose('idle',t,look=(mix(-18,0,ease(rng(t,.5,1.0))),0));k.feel('oh' if t<.8 else 'worry');u=ease(rng(t,.7,.95));[k.reach(sd,k.joint(jn).lerp(k.near('Spine01',(g*.47,-.22,.05)),u),(g*.4,.3,-1)) for sd,jn,g in(('L','LeftHand',1),('R','RightHand',-1))]
        for i,m in enumerate(A): m.at((-1.0,1.0)[i],31.0,(38,-38)[i]).pose('idle',t+i,look=((12,-12)[i],0));m.feel(('think','stare')[i])
        q=ease(t/d);cam(mix((.5,26.2,1.6),(.05,26.7,1.62),q),(0,30,1.38),28,shake=.012,t=t,f=5)
    return fr
def s_loan(d,three):
    lab();k=hero();g=D.objects.new('tag',None);kib.S.collection.objects.link(g);box((.50,.02,.24),mat('#ffe14a',.6,key='tagY'),(0,0,0),bev=.012,parent=g);words3d('ON LOAN',.125,flat('#17181b',1.),(0,-.013,0),depth=0,parent=g);[tube([(q*.2,0,.11),(q*.13,.05,.34)],.007,mat('#f4f4f2',.7,key='str')) for q in ()]
    S_=[cyl(.006,.30,mat('#f4f4f2',.7,key='str'),(q*.165,.05,.24),(-18,-q*16,0),parent=g) for q in(-1,1)];B=[Ball('ball_classic',r=.30) for _ in range(3)];l=title3d('3 MATCHES',.62,(0,.2,2.24),'#ffffff','#0b2f4a',.1)
    def fr(t):
        k.at(0,0,0).pose('idle',t,look=(0,mix(20,0,ease(rng(t,.5,.8)))));k.feel('look_l' if t<.35 else 'grin');k.reach('L',k.near('Spine01',(.40,-.12,-.16)),(1,.3,-.4));k.reach('R',k.near('Spine01',(-.40,-.12,-.16)),(-1,.3,-.4));k.on(g,'Spine01',(0,-.235,-.02))
        for i,b in enumerate(B): j=out(rng(t,three-.05+i*.13,three+.15+i*.13));b.at(((i-1)*.82,.2,2.88),(0,0,1,t*2+i));b.o.hide_render=j<=0;b.o.scale=(max(.001,.30*j*(1+.25*math.sin(3.14*j))),)*3
        pop(l,t,three+.35);q=ease(rng(t,three-.75,three+.15));cam(mix((-.45+t*.1,-3.5+t*.08,1.6),(-.1+t*.1,-5.2+t*.08,1.9),q),(0,0,mix(1.22,1.78,q)),25,f=9)
    return fr
def s_corner(d):
    R=day('N');goal(52.5,1);a=man(3,BLU,11);X=[(man(0,BLU,5),(-3,46.6),180),(hero(),(-1,43.6),180),(man(2,WHI,4),(-1.5,48.6),-90),(rival(),(0,51.3),-60)];b=Ball('ball_classic',r=.18);cyl(.022,1.5,mat('#f4f4f2',.5,key='pole'),(-34,52.5,.75));fl=box((.42,.015,.3),mat('#ffd23a',.6,key='flg'),(-33.79,52.5,1.33));p0=Vector((-33.2,51.7,.15));p1=Vector((-1.5,47.2,2.2));u=(p1-p0);u.z=0;u.normalize();fc=math.degrees(math.atan2(u.x,-u.y));r0=p0-u*2.25
    def fr(t):
        bounce(R,t,.05);c=.26;a.at(r0.x,r0.y,fc).pose('mocap_kick_l',1.40+(t-c),loop=False);q=rng(t,c,c+1.15);b.at(arc(p0,p1,5.2,q),(.2,1,0,t*10));fl.rotation_euler=(0,0,.25*math.sin(t*7))
        for i,(m,(x,y),f_) in enumerate(X): m.at(x,y,f_).pose('ready_shuffle',t+i*.4)
        j=ease(t/d);cam(mix((-41.4,54.5,1.5),(-40.6,54.3,1.7),j),mix((-26.5,51.5,1.9),(-26.5,51.6,2.7),j),23,shake=.015,t=t,f=9,focus=(-33,51.7,1))
    return fr
def s_save(d):
    R=day('S',7);goal(52.5,1,back=False);front();a=man(0,BLU,9);w_=man(2,WHI,4);k=hero();g=rival();b=Ball('ball_classic',r=.13);h0=Vector((-.55,48.35,1.98));sv=Vector((1.0,51.5,1.45));en=Vector((.2,46.5,1.0))
    def fr(t):
        bounce(R,t,.06);c=.34;s_=.74;a.at(-.6,47.9,180,.22*math.sin(3.1416*rng(t,.05,.75))).pose('mocap_header_stand',.62+(t-c),loop=False,inplace=True);a.feel('shout');w_.at(-1.7,48.3,150).pose('ready_shuffle',t);w_.feel('worry');k.at(.15,43.0+t*.8,180).pose('jog',t);k.feel('oh')
        q=out(rng(t,c-.05,s_));g.at(mix(-.1,.45,q),51.7,0,.25*math.sin(3.1416*rng(t,c,1.25))).pose('mocap_dive_left',mix(.2,.75,rng(t,c-.05,s_))+max(0,t-s_)*.7,loop=False,inplace=True)
        p=arc((-6,49.5,3.6),h0,.6,rng(t,-.3,c)) if t<c else h0.lerp(sv,rng(t,c,s_)) if t<s_ else arc(sv,en,.75,rng(t,s_,s_+.85))
        if c+.12<t<s_+.12: g.reach('L',sv+Vector((.10,-.02,-.08)),(0,0,-1));g.reach('R',sv+Vector((-.12,-.02,.04)),(0,0,1))
        b.at(p,(1,.2,0,t*12));q=ease(t/d);cam(mix((.9,57.4,1.5),(.5,56.5,1.55),q),mix((-.1,49,1.45),(.25,49,1.35),q),25,shake=.02,t=t,f=8,focus=(0,50,1.4))
    return fr
def s_fall(d):
    R=day('S',7);front();k=hero();W_=[man(2,WHI,4),man(1,BLU,8)];b=Ball('ball_classic');blades(.1,47.9,1.7,12000)
    def fr(t):
        bounce(R,t,.05);T0=.5;z=.11+max(0,2.3*(1-(t/T0)**2)) if t<T0 else .11+max(0,.42*4*((t-T0)/.55)*(1-(t-T0)/.55)) if t<T0+.55 else .11+max(0,.12*4*((t-T0-.55)/.3)*(1-(t-T0-.55)/.3)) if t<T0+.85 else .11
        b.at((.14,mix(47.2,47.55,rng(t,0,1)),z),(1,0,0,-t*5));k.at(0,46.5,180).pose('ready_shuffle' if t<.7 else 'idle',t*.8,look=(0,mix(-16,17,ease(rng(t,.12,.5)))),lean=8);k.feel('oh' if t<T0 else 'shock' if t<T0+.35 else 'grin')
        for i,m in enumerate(W_): m.at((-1.7,1.8)[i],(43.6,42.6)[i],180).pose('idle',t+i);m.feel('shock')
        q=ease(t/d);cam(mix((.75,49.9,.32),(.45,49.6,.45),q),(.05,46.9,1.0),24,shake=.012,t=t,f=5,focus=(.1,47,.9))
    return fr
def s_kick(d):
    R=day('S',7);front();k=hero();W_=[man(2,WHI,4),man(1,BLU,8)];b=Ball('ball_classic',r=.12);c=.44;X=Vector((.02,47.6,.12))
    def fr(t):
        bounce(R,t,.05);k.at(0,47.6-2.25,180).pose('mocap_kick_l',1.40+(t-c),loop=False,mirror=True);k.feel('angry' if t<c else 'shout');b.at(X if t<c else X+Vector((-1.5,9.5,1.6))*(t-c)*2.6,(1,0,0,-max(0,t-c)*22))
        for i,m in enumerate(W_): m.at((-1.9,1.9)[i],(43.4,42.4)[i],180).pose('idle',t+i);m.feel('shock')
        q=ease(t/d);cam(mix((1.2,51.0,.62),(.75,50.6,.7),q),(-.22,46.6,1.0),24,shake=.015+(.05*math.exp(-(t-c)*6) if t>c else 0),t=t*1.6,f=6,focus=(0,47,1))
    return fr
def s_net(d):
    R=day('S',7);goal(52.5,1,back=False);n=SoftNet();front();k=hero();g=rival();A=[man(0,BLU,9),man(1,BLU,8)];w_=man(2,WHI,4);b=Ball('ball_classic',r=.13);h=Vector((-.55,54.2,1.25));X=Vector((0,47.6,.8))
    def fr(t):
        hit=.16;w=t-hit;bounce(R,t,.05 if w<.1 else .2,2.2)
        if w<0: p=X.lerp(h,rng(t,-.1,hit))
        else: p=Vector((h.x,h.y,max(.13,h.z-1.8*max(0,w-.12)**2)))
        kk=0 if w<0 else .65*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);n.at(h.x,p.z,kk);p=Vector((p.x,p.y+max(0,kk*.9-.05),p.z));b.at(p,(1,0,0,-min(t,hit+.1)*18))
        k.at(.35,47.6,180).pose('celebrate_roar',.25+max(0,w),loop=False,inplace=True);k.feel('shout');g.at(1.5,50.9,0).pose('mocap_dive_left',.55+min(t*.7,.75),loop=False,inplace=True)
        for i,m in enumerate(A): m.at((-1.7,2.1)[i],(45.2,44.2)[i],180).pose('celebrate_jump',(t+.2*i+.1)%1.5,loop=False,inplace=True);m.feel('laugh')
        w_.at(-2.3,49.4,150).pose('dejected',t);w_.feel('shock');q=ease(t/d);cam(mix((-.5,59.0,1.35),(-.15,58.2,1.5),q),(.05,50,1.25),27,shake=.012+(.04*math.exp(-w*5) if w>0 else 0),t=t*1.5,f=7,focus=(0,52,1.2))
    return fr
def s_fans(d):
    R=day('N');A=[fan(i) for i in range(7)]
    def fr(t):
        bounce(R,t,.2,2.4)
        for i,m in enumerate(A):
            x=(-.45,.75,-1.5,1.75,.1,-1.05,1.3)[i];y=(0,.9,1.4,2.3,2.7,3.6,4.3)[i];m.at(x,50+y-t*(4.4+.25*(i%3)),(4,-5,8,-8,0,5,-4)[i]).pose('run',t*1.05+i*.23)
            for sd,q in(('L',1),('R',-1)):
                if (i+(q>0))%2 or i in(0,3): m.reach(sd,m.near('Head',(q*.34,-.06,.42+.06*math.sin(t*9+i))),(q,0,0))
            m.feel(('laugh','shout','grin','laugh','shout','grin','laugh')[i])
        y=50-t*4.4;q=ease(t/d);cam((mix(.7,-.3,q),y-mix(5.0,4.5,q),1.35),(.05,y+.6,1.35),24,shake=.035,t=t*1.6,f=7,focus=(0,y+.4,1.4))
    return fr
def s_pile(d):
    R=day('N',7);k=hero();A=[fan(i) for i in range(6)]
    def fr(t):
        bounce(R,t,.2,2.4);k.at(0,20,0,.16*abs(math.sin(t*5))).pose('idle',t);k.reach('L',k.near('Head',(.46,.06,.40)),(1,0,0));k.reach('R',k.near('Head',(-.46,.06,.40)),(-1,0,0));k.feel('laugh')
        for i,m in enumerate(A):
            an=math.radians((205,-25,155,25,115,65)[i]);r=mix(1.9,1.08,out(rng(t,-.1,.5)));x,y=r*math.cos(an),r*math.sin(an);m.at(x,20+y,math.degrees(math.atan2(-x,y))*.62,.14*abs(math.sin(t*6+i))).pose('applause' if i%2 else 'idle',t+i*.3)
            if i%2==0: s_=1 if x<0 else -1;m.reach('L' if s_>0 else 'R',m.near('Head',(s_*.34,-.05,.42)),(s_,0,0))
            m.feel(('laugh','grin','shout')[i%3])
        q=ease(t/d);cam(mix((.6,15.2,3.6),(-.2,15.9,3.2),q),(0,20,1.35),26,shake=.015,t=t,f=7)
    return fr
def s_safe(d):
    door=steps();a=man(1,BLU,7);v=tick(1.0);v.location=(1.25,-.3,4.55)
    def fr(t):
        a.at(1.28,-.05,-8,1.9).pose('celebrate_jump',t*1.0+.15,loop=False,inplace=True,plant=t<.1);a.feel('laugh');pop(v,t,.35);q=ease(t/d);cam(mix((-.2,-8.6,3.2),(.75,-7.2,3.1),q),mix((.35,0,2.75),(.9,0,2.85),q),26,f=9)
    return fr
def s_bye(d):
    R=day('N');k=hero();A=[man(0,BLU,5),man(1,BLU,8),man(3,BLU,9)];g=D.objects.new('bag',None);kib.S.collection.objects.link(g);cyl(.15,.52,mat('#22335e',.7,key='bag'),(0,0,0),(90,0,0),parent=g);[cyl(.153,.04,mat('#f4f4f2',.7,key='bagw'),(0,q*.15,0),(90,0,0),parent=g) for q in(-1,1)];tube([(0,-.15,.12),(0,-.09,.27),(0,.09,.27),(0,.15,.12)],.014,mat('#f4f4f2',.7,key='bagw')).parent=g
    def fr(t):
        bounce(R,t,.05);y=30-t*1.05;k.at(0,y,0).pose('walk',t,look=(mix(0,8,ease(rng(t,1.,1.6))),0));k.feel('happy' if t<1.6 else 'grin' if not 2.3<t<2.4 else 'blink');h=k.joint('RightHand');g.location=h+Vector((0,-.02,-.33))
        for i,m in enumerate(A): m.at((-1.25,1.2,.35)[i],(33.6,33.9,35.4)[i],0).pose('wave' if i!=1 else 'applause',t+i*.5,loop=True);m.feel(('happy','grin','happy')[i])
        q=ease(t/d);cam((mix(.55,.1,q),y-mix(4.3,3.3,q),1.5),(0,y,mix(1.22,1.22,q)),27,shake=.015,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#8ec4ff','#1f55c8',.85);cyc('#1f5fe0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d8e8ff',1.4,shadow=False);k=hero();b=Ball('ball_classic',r=.15);k.at(0,0,8).pose('sprint',.18,inplace=True);k.feel('shout');b.at((.36,-.75,1.0),(.3,.2,1,.8));cam((.05,-3.05,1.36),(.05,0,1.535),36,f=6,focus=(0,-.15,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;last=list(T)[-1];end=T[last]['e']+1.35;tb=s('l2')-.1;lo=w('l3',"They'd")-.08
    C=[('run',s_run,0),('above',s_above,w('l1','and')-.05),('table',lambda d:s_table(d,w('l2','out')-tb),tb),('who',s_who,s('l3')-.1),('loan',lambda d:s_loan(d,w('l3','three')-lo),lo),('corner',s_corner,s('l4')-.1),('save',s_save,w('l4','The',1)-.1),('fall',s_fall,s('l5')-.1),('kick',s_kick,s('l6')-.1),('net',s_net,w('l6','hard')-.03),('fans',s_fans,s('l7')-.03),('pile',s_pile,w('l7','onto')-.1),('safe',s_safe,s('l8')-.1),('bye',s_bye,w('l8','And')-.08)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
