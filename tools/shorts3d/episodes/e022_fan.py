# 022 · The fan who got put on (a pre-season friendly, 1994). Words in e022_fan.json.
from sets import *
CL,SK='#7b1d3a','#79c3ee'
KIT=dict(shirt=CL,trim=SK,sleeves=SK,shorts='#f4f4f2',socks='#f4f4f2',boots='#17181b',ink='#ffffff')
OPP=dict(shirt='#1f56c4',trim='#ffffff',shorts='#1f56c4',socks='#ffffff',boots='#17181b')
def fan(kit=False):
    b=dict(skin='#e3a583',hair='#3b271a')
    return Man('toon-p6',**b,**{**KIT,'number':12}) if kit else Man('toon-p6',**b,shirt='#ece6d6',trim='#d8d0bc',long=True,legs='#3f679e',boots='#f2f2f0',chest=None)
def boss(): return Man('toon-mgr',skin='#e6b195',hair='#8f6240',suit='#22335f')
def striker(): return Man('toon-p2',skin='#e8b797',hair='#a9834e',**{**KIT,'number':9})
def mate(i): return Man(('toon-p1','toon-p3','toon-d2')[i],skin=('#edbd9f','#d99b78','#8f5a3a')[i],hair=('#8a4f2a','#2a1d15','#17110f')[i],shirt=('#d9a441','#4f8a5b','#c9cdd4')[i],long=True,legs=('#4a4f5a','#3f679e','#2c3a55')[i],boots='#e8e8e4',chest=None)
class Scarf:
    def __init__(s,m):
        s.m=m;r=D.objects.new('scarf',None);kib.S.collection.objects.link(r);s.r=r;a,b=mat(CL,.9,key='sca'),mat(SK,.9,key='scb');n=16
        for i in range(n):
            u=i/n*6.2832;sph(.047,a if i%4<2 else b,(math.cos(u)*.118,math.sin(u)*.105-.005,-.012-.02*math.sin(-u)),seg=8,parent=r)
        for q,L in((-1,6),(1,5)):
            for k in range(L): box((.088,.03,.058),a if k%2==0 else b,(q*.062,-.142-.009*min(k,3),-.07-k*.056),(6 if k<3 else 0,0,q*-6),bev=.008,parent=r)
    def go(s): s.m.on(s.r,'neck',(0,-.012,.02))
def tree(x,y,h,i):
    cyl(.22,h*.5,mat('#6d4c33',.9,key='trk'),(x,y,h*.25),seg=8);g=random.Random(i)
    for k in range(4): sph(h*g.uniform(.2,.29),mat(('#3f8f42','#4fa34b','#357c3b')[(i+k)%3],.95,key='lf%d'%((i+k)%3)),(x+g.uniform(-.17,.17)*h,y+g.uniform(-.1,.1)*h,h*g.uniform(.5,.86)),seg=14)
def ground(look=1,rail=None):
    """a small sunny ground. look=1: the camera looks towards +y, -1 towards -y"""
    sky('#dff3ff','#4aa8ea',.95);light('SUN',(-8,-12*look,14),(0,0,0),3.3,'#fff1d2',angle=.05);light('SUN',(9,-5*look,7),(0,0,0),.9,'#cfe6ff',shadow=False);pitch('pitch')
    Y=66*look;box((90,.8,2.2),mat('#3d7f3e',.95,key='hedge'),(0,Y,1.1));[tree(-26+i*5.2+(i*37%5)*.4,Y+(3+(i*53%4))*look,5+(i*31%4)*.7,i) for i in range(11)]
    wd=mat('#b9bec6',.8,key='shd');box((11,3,3),wd,(-9,Y-2.6*look,1.5));box((11.8,4.2,.25),mat('#8c2f3f',.7,key='shr'),(-9,Y-3*look,3.2),(5*look,0,0))
    if rail is not None:
        w=mat('#f6f6f2',.5,key='rail');[cyl(.035,1.08,w,(-9+i*1.8,rail,.54),seg=10) for i in range(11)];[cyl(.035,18,w,(0,rail,z),(0,90,0),seg=10) for z in(1.08,)];box((18,.05,.84),mat('#f3c62b',.7,key='rb'),(0,rail-.02,.52));box((18,.06,.16),mat('#7b1d3a',.7,key='rb2'),(0,rail-.03,.80))
def s_shout(d):
    ground(1,55.5);f=fan();s=Scarf(f);A=[mate(0),mate(1),mate(2)]
    def fr(t):
        k=abs(math.sin(t*6.5));f.at(0,56.0,0).pose('talk',t,look=(5*math.sin(t*3),-4),lean=10+4*k,plant=True);f.feel('shout' if (t*3.2)%1<.68 else 'angry')
        f.reach('L',Vector((.42,55.5,1.12)),(1,.3,-.2));f.reach('R',Vector((-.34+.10*k,55.22,1.42+.12*k)),(-1,.2,-.7));s.go()
        for i,m in enumerate(A): m.at((-.95,.98,1.75)[i],(56.7,56.9,57.6)[i],(-22,22,14)[i]).pose('idle',t+i,look=((-22,24,14)[i],0));m.feel(('worry','oh','think')[i])
        q=ease(t/d);cam(mix((.5,52.3,1.5),(.18,53.2,1.58),q),mix((0,56,1.36),(0,56,1.46),q),30,shake=.02,t=t*1.5,f=4,focus=(0,55.8,1.6))
    return fr
def s_puton(d):
    ground(1,None);f=fan(True);s=Scarf(f);b=boss();P=[Man('toon-d1',skin='#8f5a3a',hair='#17110f',**{**KIT,'number':4}),Man('toon-p1',skin='#edbd9f',hair='#5b3a22',**{**OPP,'number':6})]
    def fr(t):
        y=54.6-t*.75;f.at(.20,y,0).pose('walk',t*.9,look=(9*math.sin(t*4),0));f.feel('shock' if t<1.15 else 'worry');s.go()
        b.at(-.42,y+.42,10).pose('walk',t*.9+.1,look=(12,0));b.reach('L',f.near('Spine01',(-.12,.19,.14)),(1,.3,-.6));b.reach('R',b.near('Spine01',(-.24,-.52,.16)),(-1,.2,-.8));b.feel('grin')
        for i,m in enumerate(P): m.at((-1.35,1.25)[i],(56.6,54.6)[i],(-22,40)[i]).pose('idle',t+i,look=((-14,14)[i],0));m.feel(('oh','shock')[i])
        q=ease(t/d);cam(mix((.75,49.6,1.35),(.45,49.3,1.5),q),(0,54-t*.6,1.28),30,shake=.012,t=t,f=5,focus=(0,y,1.5))
    return fr
def s_miss(d):
    ground(-1);goal(52.5,1);m=striker();o=Man('toon-p1',skin='#edbd9f',hair='#5b3a22',**{**OPP,'number':6});b=Ball('ball_classic')
    def fr(t):
        c=.5
        if t<1.2: m.at(3.55,44.6,180).pose('mocap_kick_l',1.40+(t-c),loop=False);m.feel('think' if t<.75 else 'oh')
        else:
            m.at(3.55,47.05,180).pose('idle',t,lean=8);k=ease(rng(t,1.2,1.42));[m.reach(sd,m.joint(h).lerp(m.near('Head',(g*.19,-.02,.07)),k),(g*1.,-.3,-.1)) for sd,h,g in(('L','LeftHand',1),('R','RightHand',-1))];m.feel('sad')
        X=Vector((3.53,46.85,.11));p=X if t<c else X+Vector((1.6,10.5,2.0))*((t-c)/.62);b.at(p,(1,.1,0,-t*14))
        o.at(2.3,44.2,180).pose('jog' if t<1 else 'idle',t);o.feel('grin' if t>.9 else 'worry')
        q=ease(t/d);z=ease(rng(t,.95,1.5));cam(mix((4.6,56.1,1.1),(4.5,55.7,1.4),q),mix((3.85,47,1.15),(3.52,47,1.38),z),mix(34,58,z),shake=.015,t=t,f=6,focus=(3.55,47,1.3))
    return fr
def s_moan(d):
    ground(1,55.5);f=fan();s=Scarf(f);m=striker();a=mate(0)
    def fr(t):
        k=abs(math.sin(t*5.5));f.at(.32,56.0,-14).pose('talk',t,lean=8,look=(-8,0),plant=True);f.reach('R',Vector((-.22,55.35,1.42+.08*k)),(-1,.2,-.7));f.reach('L',f.near('Spine01',(.55,-.28,.12+.12*k)),(1,.2,-.9));f.feel('angry' if (t*2.6)%1<.4 else 'shout');s.go()
        a.at(1.25,56.7,8).pose('idle',t,look=(-18,0));a.feel('laugh')
        m.at(-.72+.12*t,54.2,10).pose('slump_walk',t*.8,inplace=True);m.feel('sad')
        q=ease(t/d);cam(mix((-.25,50.7,1.55),(.1,51.1,1.6),q),mix((-.1,55.4,1.26),(0,55.4,1.36),q),29,shake=.015,t=t,f=6,focus=(0,55.2,1.5))
    return fr
def s_turn(d):
    ground(-1,None);b=boss();P=[Man('toon-d1',skin='#8f5a3a',hair='#17110f',**{**KIT,'number':4}),Man('toon-p1',skin='#edbd9f',hair='#5b3a22',**{**OPP,'number':6})]
    def fr(t):
        q=ease(rng(t,.45,1.5));h=ease(rng(t,.3,.9))-q;b.at(0,53,mix(0,180,q)).pose('idle',t,look=(45*h-22*q,0));b.feel('flat' if t<1.35 else 'smug')
        for i,m in enumerate(P): m.at((-1.7,1.9)[i]+(.7*t if i==0 else -.4*t),(41,39)[i],(90,-90)[i]).pose('jog',t+i)
        z=ease(t/d);cam(mix((.35,56.6,1.6),(.06,55.2,1.62),z),mix((0,53,1.38),(0,53,1.5),z),32,shake=.008,t=t,f=3.6,focus=(0,53,1.6))
    return fr
def s_me(d):
    ground(1,55.5);f=fan();s=Scarf(f);b=boss();A=[mate(0),mate(1)]
    def fr(t):
        b.at(-.16,53.9,176).pose('idle',t,look=(6,0));k=ease(rng(t,.1,.35));b.reach('R',b.joint('RightHand').lerp(Vector((.20,54.5,1.30)),k),(1,-.2,-.8))
        j=ease(rng(t,.75,1.05));f.at(.24,56.0,-6).pose('idle',t,look=(-24,0),plant=True);f.reach('R',f.joint('RightHand').lerp(f.near('Spine01',(-.04,-.225-.03*abs(math.sin(t*8)),.13)),j),(-1,-.1,-.6));f.reach('L',Vector((.62,55.5,1.12)),(1,.3,-.2));f.feel('angry' if t<.35 else 'oh' if t<.75 else 'shock');s.go()
        for i,m in enumerate(A): m.at((-.72,1.22)[i],(57.0,56.8)[i],(12,-12)[i]).pose('idle',t+i,look=((16,-20)[i],0));m.feel(('laugh','grin')[i])
        q=ease(t/d);cam(mix((.35,51.0,1.62),(.42,52.2,1.62),q),mix((-.02,56,1.34),(.18,56,1.48),q),32,shake=.01,t=t,f=5,focus=(.24,56,1.6))
    return fr
def belly(f): return sph(.2,mat(CL,.75,key='bly'),(0,0,0),sc=(.86,.72,.72),seg=24),sph(.2,mat('#e3a583',.7,key='bls'),(0,0,0),sc=(.82,.68,.62),seg=24)
def s_shirt(d):
    sky('#fff1dc',strength=.75);light('AREA',(-2.2,-3,3.2),(0,0,1.2),170,'#fff1dc',2.);light('AREA',(2.4,-1.5,2.4),(0,0,1.2),70,'#d8ecff',1.5,shadow=False);plane(8,8,mat('#8b8f96',.9,key='flr'),(0,0,0));plane(8,4,mat(tex=tx('bricks'),rough=.95,key='brk'),(0,1.4,2),(90,0,0),uv=(0,0,2,1));wd=mat('#8a5f3a',.7,key='bn');box((3.4,.4,.08),wd,(0,1.05,.48));box((3.6,.06,.12),wd,(0,1.35,1.72))
    for x,c in((-1.05,CL),(-.7,SK),(.75,CL),(1.1,'#ece6d6')): box((.26,.08,.52),mat(c,.85,key='hs'+c),(x,1.28,1.42),bev=.03)
    f=fan(True);B=belly(f);f.root.scale=(1.13,1.10,1.)
    def fr(t):
        w=math.sin(t*15);f.at(0,0,4).pose('idle',t,look=(3*w-24,14 if t<.62 else 0),plant=True);f.on(B[0],'Spine02',(0,-.085,.03));f.on(B[1],'Spine02',(0,-.085,-.045))
        for sd,g in(('L',1),('R',-1)): f.reach(sd,f.near('Hips',(g*.215,-.13,.06+.035*w*g)),(g*1.,.5,.1))
        f.feel('worry' if t<.62 else 'grin');q=ease(t/d);cam(mix((.35,-3.0,1.42),(.12,-2.6,1.4),q),(0,0,1.25),31,shake=.01,t=t,f=4)
    return fr
def s_boots(d):
    ground(1);f=fan(True);blades(0,.1,1.7,14000);b=Ball('ball_classic')
    def fr(t):
        f.at(-.05,.25,-8).pose('jog',t*1.1,inplace=True);b.at((.34,.75,.11),(1,0,0,.4));q=ease(t/d);cam(mix((.55,-1.55,.20),(.25,-1.4,.26),q),(.03,.2,.24),30,shake=.01,t=t,f=5)
    return fr
def s_board(d):
    ground(1);f=fan(True);m=striker();r=Man('toon-p3',skin='#e6b195',hair='#3a3a3e',shirt='#17181b',trim='#f4f4f2',shorts='#17181b',socks='#17181b',boots='#17181b',chest=None);g=D.objects.new('bd',None);kib.S.collection.objects.link(g);box((.98,.07,.56),mat('#14161b',.5,key='bdk'),bev=.02,parent=g);words3d('9',.44,flat('#ff4b3a',1.2),(-.25,-.045,0),depth=0,parent=g);words3d('12',.44,flat('#4dff78',1.2),(.23,-.045,0),depth=0,parent=g)
    def fr(t):
        r.at(.30,54.6,0).pose('idle',t,plant=True);r.feel('flat');z=2.12+.02*math.sin(t*5);g.location=(.30,54.38,z);[r.reach(sd,Vector((.30+q*.40,54.40,z-.27)),(q*1.,0,-.6)) for sd,q in(('L',1),('R',-1))]
        m.at(-.82,51.9+t*.55,176).pose('slump_walk',t,look=(-24,0))
        y=54.0-max(0,t-.25)*1.25;f.at(.98,y,-14).pose('run' if t>.25 else 'idle',t*.95,inplace=True);f.feel('grin')
        q=ease(t/d);cam(mix((-.15,48.1,1.55),(.12,47.5,1.5),q),mix((.12,54,1.5),(.18,54,1.42),q),29,shake=.015,t=t,f=6,focus=(.5,52.8,1.5))
    return fr
def s_lands(d):
    ground(1);f=fan(True);o=Man('toon-p1',skin='#edbd9f',hair='#5b3a22',**{**OPP,'number':6});b=Ball('ball_classic');blades(.1,-1.2,1.8,12000)
    def fr(t):
        L=.62
        if t<L: p=Vector((.16,-1.0+.5*(L-t),.11+8.5*(L-t)))
        else: w=t-L;h=.42;T=.58;n=int(w/T);x=(w-n*T)/T;p=Vector((.16-.05*w,-1.0-.08*w,.11+h*(.35**n)*4*x*(1-x)))
        b.at(p,(1,.2,0,t*7));e=(p-f.near('Head',(0,-.05,0))) if t>0 else Vector((0,-1,2));up=math.degrees(math.atan2(e.z,max(.3,abs(e.y))))
        f.at(0,.35-.35*rng(t,0,.5),0).pose('ready_shuffle' ,t*.7,look=(0,max(-38,min(30,-up))),plant=True);f.feel('oh' if t<L+.12 else 'shock' if t<1.2 else 'grin')
        o.at(-1.25,4.2,-10).pose('run',t,inplace=True);o.feel('shock')
        q=ease(t/d);cam(mix((.5,-4.1,.42),(.28,-3.6,.62),q),mix((.05,0,1.30),(.04,0,.98),ease(rng(t,.1,.9))),27,shake=.012+(.03*math.exp(-(t-L)*8) if t>L else 0),t=t,f=6,focus=(0,-.2,1.2))
    return fr
def s_goal(d):
    ground(-1);goal(52.5,1,back=False);n=SoftNet();f=fan(True);g=Man('toon-p3',skin='#e6b195',hair='#3a3a3e',shirt='#f2c21c',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#17181b',long=True,number=1,chest=None);b=Ball('ball_classic');h=Vector((.55,54.2,1.45));o=Man('toon-d2',skin='#8f5a3a',hair='#17110f',**{**OPP,'number':5})
    def fr(t):
        c=.22;hit=.5;f.at(-.35,46.0,180).pose('mocap_kick_l',1.40+(t-c),loop=False);f.feel('shout');X=Vector((-.37,48.25,.11));w=t-hit
        p=X if t<c else X.lerp(h,rng(t,c,hit)) if w<0 else Vector((h.x,h.y,max(.11,h.z-1.8*max(0,w-.12)**2)));kk=0 if w<0 else .6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.5);n.at(h.x,p.z if w>0 else 1.3,kk);p=Vector((p.x,p.y+max(0,kk*.9-.05),p.z));b.at(p,(1,.15,0,-min(t,hit)*18))
        g.at(mix(.75,1.0,rng(t,c,.9)),51.3,180-180).pose('dive_left',.3+max(0,t-c)*1.0,loop=False,inplace=True);g.feel('shock');o.at(-1.7,44.5,180).pose('idle',t);o.feel('shock')
        q=ease(t/d);cam(mix((-.5,58.5,1.5),(-.2,57.7,1.55),q),mix((.1,50,1.15),(.2,51,1.2),q),29,shake=.012+(.035*math.exp(-w*5) if w>0 else 0),t=t*1.4,f=7,focus=(.2,50,1.2))
    return fr
def s_arms(d):
    ground(1,57.5);f=fan(True);b=boss();a=mate(0);e=mate(1)
    def fr(t):
        k=out(rng(t,0,.28));y=52.6-.5*ease(rng(t,0,.4));f.at(.26,y,-6).pose('idle',t,look=(-26,-5),lean=-4,plant=True);w=.03*math.sin(t*9)
        for sd,g,h in(('L',1,'LeftHand'),('R',-1,'RightHand')): f.reach(sd,f.joint(h).lerp(f.near('Spine01',(g*.66,-.12,.24+w)),k),(g*.3,.4,-1))
        f.feel('laugh' if t>.25 else 'shout');b.at(-.60,54.1,10).pose('idle',t,look=(-14,0));b.feel('shock');[b.reach(sd,b.near('Head',(g*.19,-.02,.07)),(g*1.,-.3,-.1)) for sd,g in(('L',1),('R',-1))]
        for i,m in enumerate((a,e)): m.at((.75,1.55)[i],58,0).pose('celebrate_fist' if i else 'applause',t+i*.3);m.feel('grin')
        q=ease(t/d);cam(mix((.2,47.9,1.3),(.05,48.4,1.4),q),(-.02,53,1.12),26,shake=.014,t=t,f=6,focus=(.1,52.4,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#a8dcff','#4aa8ea',.85);cyc('#2f9be0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d8efff',1.4,shadow=False);f=fan();s=Scarf(f);b=boss()
    f.at(.24,-.2,-6).pose('idle',.4,look=(-24,0));f.reach('R',f.near('Spine01',(-.04,-.24,.13)),(-1,-.1,-.6));f.feel('shock');s.go();b.at(-.44,.45,24).pose('idle',.7,look=(-10,0));b.reach('L',Vector((-.06,-.12,1.30)),(.3,.2,-1));b.feel('smug');cam((.0,-3.15,1.46),(-.03,0,1.62),35,f=6,focus=(.1,-.1,1.5))
def shots(T,word):
    w=word;C=[('shout',s_shout,0),('puton',s_puton,w('l1','So')-.06),('miss',s_miss,w('l2','It')-.12),('moan',s_moan,w('l2','moaning')+.25),('turn',s_turn,w('l3','Then')-.1),('me',s_me,w('l3','asked')-.06),('shirt',s_shirt,w('l4','They')-.12),('boots',s_boots,w('l4','and')-.02),('board',s_board,w('l5','He')-.05),('lands',s_lands,w('l6','And')-.06),('goal',s_goal,w('l7','And')-.08),('arms',s_arms,T['l7']['e']+.05)];end=T['l7']['e']+1.35
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
