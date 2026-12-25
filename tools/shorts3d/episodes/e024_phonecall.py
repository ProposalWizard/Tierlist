# 024 · The fake phone call. Script and sounds in e024_phonecall.json.
from sets import *
import kib
SAI=dict(shirt='#d8202c',trim='#17181b',shorts='#17181b',socks='#ffffff',boots='#17181b',pattern='stripes:.075',second='#ffffff',ink='#17181b',chest=None,front=False)
YEL=dict(shirt='#ffd21c',trim='#1d49b0',shorts='#ffd21c',socks='#ffd21c',boots='#17181b',ink='#1d49b0')
P_=[('toon-p6','#efc19a','#5b3a1f'),('toon-p2','#f0c8a2','#c9a05a'),('toon-d3','#e6b48c','#2a1c14'),('toon-p6','#eab58c','#8a5a30')]
def man(i,kit,n): b,s,h=P_[i];return Man(b,skin=s,hair=h,number=n,**kit)
def cuz(kit=True): return Man('toon-p1',skin='#6b4029',hair='#15100e',**(dict(SAI,number=33) if kit else dict(shirt='#7a5cc4',trim='#7a5cc4',shorts='#2b3140',socks='#2b3140',legs='#2b3140',boots='#f4f4f2',long=True,chest=None)))
def star(): return Man('toon-p5',skin='#f0c8a2',hair='#3a2618',number=7,**SAI)
def caller(): return Man('toon-p3',skin='#8f5a3a',hair='#17110f',shirt='#e8a21c',trim='#e8a21c',shorts='#2f4a78',socks='#2f4a78',legs='#2f4a78',boots='#5a3a22',long=True,chest=None)
def boss(): return Man('toon-mgr',skin='#efc19a',hair='#a9a9ad',suit='#26324d')
def grp(): r=D.objects.new('g',None);kib.S.collection.objects.link(r);return r
def handset(c='#17181b'):
    r=grp();m=mat(c,.3,spec=.6,key='hs'+c);P=[(0,.045*math.sin(i/12*3.1416),-.105+.21*i/12) for i in range(13)];o=tube(P,.017,m);o.parent=r
    for z in(-.105,.105): cyl(.034,.045,m,(0,-.012,z),(90,0,0),parent=r)
    return r
def ear(m,h,cover=False,hold=True):
    """the handset at his right ear, his right hand round it; cover = the left hand over the mouthpiece"""
    m.on(h,'Head',(-.215,-.055,-.045),(16,0,0))
    if hold: m.reach('R',m.near('Head',(-.27,-.06,-.07)),(-1,.2,-.8))
    if cover: m.reach('L',m.near('Head',(-.04,-.27,-.16)),(1,-.1,-.8))
def base(loc,parent=None):
    """an old desk phone"""
    r=grp();r.location=loc;m=mat('#17181b',.3,spec=.6,key='hs#17181b');box((.24,.22,.07),m,(0,0,.035),bev=.02,parent=r);box((.15,.12,.07),m,(0,.03,.10),bev=.02,parent=r);cyl(.07,.02,mat('#f4f1e6',.4,key='dial'),(0,-.05,.078),(18,0,0),parent=r)
    for k in range(9): a=k/12*6.28;cyl(.0095,.024,m,(math.cos(a)*.049,-.05+math.sin(a)*.047,.082+math.sin(a)*.015),(18,0,0),parent=r,seg=10)
    return r
def kiosk():
    """a red phone box, open at the front"""
    rd=mat('#d3202b',.4,spec=.5,key='kio');gl=mat('#cfeaf5',.1,alpha=.18,key='kgl');W_=.56
    for x in(-1,1):
        for y in(-1,1): box((.10,.10,2.35),rd,(x*W_,y*W_,1.175))
    box((1.3,1.3,.34),rd,(0,0,2.42),bev=.03);box((1.12,1.12,.12),rd,(0,0,2.64),bev=.05);box((1.24,1.24,.08),rd,(0,0,.04))
    box((.98,.02,.20),flat('#fff8e2',1.05),(0,-.66,2.42));words3d('TELEPHONE',.15,flat('#17181b',1.),(0,-.675,2.42),depth=0)
    for x in(-1,1):
        box((.02,1.02,2.),gl,(x*W_,0,1.2))
        for z in(.45,.85,1.25,1.65,2.05): box((.04,1.05,.03),rd,(x*W_,0,z))
    for z in(.45,.85,1.25,1.65,2.05): box((1.05,.04,.03),rd,(0,W_,z))
    for x in(-.18,.18): box((.03,.04,2.),rd,(x,W_,1.2))
    box((.30,.16,.42),mat('#2b2f38',.4,key='kpb'),(.33,W_-.12,1.42),bev=.02)
def street():
    sky('#dff2ff','#58aef0',.9);kib.FOG[0]=None;light('SUN',(-6,-9,8),(0,0,0),3.0,'#fff3d6',angle=.06);light('AREA',(-1.2,-2.8,2.2),(0,0,1.5),45,'#fff4e2',1.6,shadow=False);plane(40,8,mat('#b3b9be',.9,key='pav'),(0,-1,0));plane(40,20,mat('#5d6670',.95,key='road'),(0,-13,-.01));br=mat(tex=tx('bricks'),rough=.9,uvscale=(5,2),key='brk');plane(24,7,br,(0,2.6,3.5),(90,0,0))
    for x,c in((-2.9,'#2f7f86'),(2.6,'#e4b03a')): box((1.1,.10,2.2),mat('#ffffff',.6,key='wht'),(x,2.56,1.1));box((.92,.12,2.05),mat(c,.5,key='dr'+c),(x,2.55,1.02))
    for x in(-4.8,-.9,.9,4.6): box((1.2,.08,1.3),mat('#ffffff',.6,key='wht'),(x,2.57,3.7));box((1.04,.10,1.12),mat('#9fd0ea',.15,spec=.8,key='win'),(x,2.56,3.7))
def cup(loc,s=1.,c='#f2b92c'):
    r=grp();r.location=loc;r.scale=(s,)*3;m=mat(c,.25,.7,glow=.15,key='cup'+c);cyl(.07,.05,mat('#3a2a1c',.6,key='cb'),(0,0,.025),parent=r);cyl(.02,.10,m,(0,0,.09),parent=r);cyl(.035,.17,m,(0,0,.22),r2=.085,parent=r)
    for q in(-1,1): o=tube([(q*(.07+.05*math.sin(i/8*3.14)),0,.17+.11*i/8) for i in range(9)],.009,m);o.parent=r
    return r
def office(desk=True):
    sky('#efe6d8',strength=.62);kib.FOG[0]=None;plane(9,9,mat('#8a5a3a',.6,key='ofl'),(0,-1,0));box((9,.1,5),mat('#2f6f62',.9,key='ofw'),(0,1.8,2.5));wd=mat('#a86c36',.55,key='dsk');box((3.4,.3,.05),wd,(0,1.6,1.95));box((3.4,.3,.05),wd,(0,1.6,2.55))
    for i,(x,z,s) in enumerate(((-1.2,1.98,1.),(-.75,1.98,1.3),(-.2,1.98,.95),(.35,1.98,1.35),(.85,1.98,1.),(1.3,1.98,1.2),(-1.,2.58,1.2),(-.4,2.58,1.),(.25,2.58,1.2),(.9,2.58,1.05))): cup((x,1.58,z),s,('#f2b92c','#d5d9df')[i%3==1])
    box((1.0,.05,.7),mat('#ffffff',.6,key='wht'),(-1.9,1.73,2.2)) if False else None
    if desk: box((2.1,.8,.06),wd,(0,-.35,.80),bev=.015);box((2.0,.05,.76),mat('#8d5628',.6,key='dsk2'),(0,-.68,.40));[box((.05,.7,.78),wd,(q*1.,-.35,.39)) for q in(-1,1)]
    light('AREA',(-1.7,-2.8,2.9),(0,0,1.2),110,'#fff2dc',1.8);light('AREA',(2.4,-1.2,2.4),(0,.4,1.2),35,'#dcecff',1.6,shadow=False)
def ground(st='N',rows=7):
    sky('#d8f0ff','#3f9fe6',.95);light('SUN',(-9,-12,16),(0,0,0),3.2,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=rows,crowd=('crowd_red_0','crowd_mixed_0','crowd_red_1','crowd_mixed_1'),board='#a3141f',roof=False)
    return R
def board(off,on):
    """the board the fourth official holds up: red number off, green number on"""
    r=grp();box((1.02,.07,.56),mat('#15171c',.5,key='nb'),(0,0,0),bev=.03,parent=r);box((.94,.02,.48),mat('#050608',.6,key='nb2'),(0,-.035,0),parent=r)
    if on: words3d(on,.42,flat('#38ff6a',1.2),(.24,-.05,0),depth=0,parent=r);words3d(off,.42,flat('#ff3a2e',1.2),(-.24,-.05,0),depth=0,parent=r)
    else: words3d(off,.46,flat('#ff3a2e',1.2),(0,-.05,0),depth=0,parent=r)
    return r
def hold_board(o,b,x,y,t,up):
    o.at(x,y,0).pose('idle_relaxed',t);z=mix(1.3,2.08,up);b.location=(x,y-.20,z)
    for s,g in(('L',1),('R',-1)): o.reach(s,Vector((x+g*.44,y-.17,z-.30)),(g*1.,.3,-.4))
def fourth(): return Man('toon-mgr3',skin='#e6b48c',hair='#3a2618',suit='#17181b')
def yaw(dx,dy): return math.degrees(math.atan2(dx,-dy))
# ------------------------------------------------------------------ shots
def s_call(d):
    street();kiosk();m=caller();h=handset()
    def fr(t):
        m.at(0,.08,4).pose('idle_relaxed',t,look=(6*math.sin(t*3),2));ear(m,h,cover=True);m.feel('look_l' if t<.35 else 'look_r' if t<.7 else 'grin');q=ease(t/d);cam(mix((.45,-3.0,1.62),(.15,-2.15,1.62),q),mix((0,0,1.60),(0,0,1.60),q),31,shake=.012,t=t,f=4,focus=(0,-.1,1.6))
    return fr
def s_boss1(d):
    office();m=boss();h=handset();base((.55,-.38,.83))
    def fr(t):
        m.at(-.05,.32,0,-.18).pose('idle_relaxed',t,look=(-4,0));ear(m,h);m.reach('L',Vector((.34,-.26,.90)),(1,.2,-.4));m.feel('happy' if t<.5 else 'grin');q=ease(t/d);cam(mix((.55,-3.3,1.65),(.2,-2.8,1.6),q),(0,.2,1.48),30,shake=.012,t=t,f=5,focus=(0,.2,1.5))
    return fr
def s_fake(d):
    street();kiosk();m=caller();h=handset();T=title3d('FAKE!',.98,(0,-1.0,3.02),'#ff3a2e','#5c0d16',.12);T.rotation_euler=(0,math.radians(-6),0)
    def fr(t):
        m.at(0,.05,0,.02*abs(math.sin(t*14))).pose('idle_relaxed',t,look=(0,-8*abs(math.sin(t*7))));ear(m,h);m.reach('L',m.near('Spine01',(.02,-.24,-.05)),(1,.2,-.6));m.feel('laugh');pop(T,t,.80);q=ease(t/d);cam(mix((-.7,-4.6,1.7),(-.25,-5.3,1.8),q),mix((0,0,1.6),(0,0,1.95),q),28,shake=.012,t=t,f=6)
    return fr
def s_listen(d):
    office();m=boss();h=handset();base((.55,-.38,.83))
    def fr(t):
        m.at(-.05,.32,8,-.18).pose('idle_relaxed',t,look=(-8,0));ear(m,h);m.reach('L',Vector((.30,-.26,.90)),(1,.2,-.4));m.feel('think' if t<.75 else 'oh');q=ease(t/d);cam(mix((-.7,-2.3,1.55),(-.4,-1.9,1.55),q),(-.04,.2,1.50),32,shake=.01,t=t,f=4,focus=(0,.2,1.5))
    return fr
def s_best(d):
    lab();m=cuz();g=mat('#f2b92c',.25,.6,glow=.2,key='pod');cyl(.75,.5,g,(0,0,.25),seg=40);cyl(1.05,.22,g,(0,0,.11),seg=40);c=cup((0,0,0),2.0);r=grp()
    for k in range(9): a=k/9*6.28;o=cyl(.034,.15,g,(math.cos(a)*.135,math.sin(a)*.145,.10),r2=.002,seg=8,parent=r)
    o=tube([(math.cos(a/30*6.28)*.135,math.sin(a/30*6.28)*.145,.02) for a in range(30)],.02,g,True);o.parent=r;S_=[title3d('*',.9,(0,.5,0),'#ffe14a','#b07800',.05) for _ in range(6)]
    def fr(t):
        m.at(0,0,20*math.sin(t*2),.5).pose('idle_relaxed',t);m.feel('grin');c.location=(-.52,-.22,1.72+.05*math.sin(t*6));m.reach('R',Vector((-.50,-.20,1.80)),(-1,.2,-.6));m.reach('L',m.near('Spine01',(.24,-.02,-.22)),(1,.4,0));m.on(r,'Head',(0,.0,.175));r.scale=(1.1,)*3
        for i,s in enumerate(S_): a=i/6*6.28+t*.9;s.location=(1.0*math.cos(a),.6,1.75+1.05*math.sin(a));s.scale=(.8+.25*math.sin(t*8+i),)*3
        q=ease(t/d);cam(mix((.5,-5.3,1.5),(.1,-4.6,1.7),q),(0,0,1.62),27,f=8)
    return fr
def s_cousin(d):
    street();kiosk();m=caller();h=handset();c=cuz(False);b=Ball('ball_classic',r=.13)
    def fr(t):
        m.at(-.08,.05,14).pose('idle_relaxed',t,look=(12,0));ear(m,h);k=ease(rng(t,.35,.65));m.reach('L',m.joint('LeftHand').lerp(Vector((.50,-.42,1.42)),k),(.6,.3,-1));m.feel('talk' if int(t*8)%2 else 'grin');c.at(1.12,-.35,-10).pose('idle_relaxed',t,look=(-6,0));k=ease(rng(t,.5,.8));p=c.near('Spine01',(.26,-.20,-.08));b.at(p);c.reach('L',p+Vector((.12,-.02,-.05)),(1,.3,-.6));c.reach('R',c.joint('RightHand').lerp(c.near('Head',(-.40,-.12,.10+.05*math.sin(t*12))),k),(-1,.1,-.8));c.feel('happy' if t<.7 else 'grin');q=ease(t/d);cam(mix((.4,-4.9,1.6),(.55,-4.3,1.6),q),(.52,0,1.46),27,shake=.012,t=t,f=7,focus=(.5,-.2,1.5))
    return fr
def s_club(d):
    street();c=cuz(False);b=Ball('ball_classic',r=.12)
    def fr(t):
        c.at(0,0,0).pose('idle_relaxed',t,look=(0,0))
        for s,g in(('L',1),('R',-1)): c.reach(s,c.near('Spine01',(g*.42,-.22,.02+.05*ease(rng(t,.3,.6)))),(g*1.,.2,-.9))
        z=.26*abs(math.sin(t*4));p=c.near('Spine01',(.45,-.24,.17));b.at((p.x,p.y,p.z+z),(1,.2,0,t*7));c.feel('grin' if t<.9 else 'smug');q=ease(t/d);cam(mix((-.4,-2.9,1.55),(-.1,-2.5,1.55),q),(.08,0,1.44),29,shake=.012,t=t,f=5)
    return fr
def s_sign(d):
    office();m=boss();c=cuz(False);box((.30,.42,.006),mat('#ffffff',.8,key='wht8'),(-.02,-.42,.835),(0,0,6));[box((.20,.008,.003),mat('#8a8f98',.9,key='ln'),(-.02,-.30-.035*k,.840),(0,0,6)) for k in range(5)];pen=cyl(.009,.16,mat('#1d49b0',.4,key='pen'))
    def fr(t):
        m.at(.42,.32,-6,-.10).pose('applause',t);m.feel('grin');c.at(-.42,.32,8,-.10).pose('idle_relaxed',t,look=(6,14 if t<.75 else -2));p=Vector((-.06+.05*math.sin(t*16)*(t<.7),-.42,.93));c.reach('R',p,(-1,.1,.2));c.reach('L',Vector((-.32,-.22,.90)),(.4,.3,-.3));pen.location=p+Vector((.0,-.05,-.01));pen.rotation_euler=(.5,.35,0);c.feel('happy' if t<.7 else 'grin');q=ease(t/d);cam(mix((.3,-3.6,1.95),(.05,-3.2,1.85),q),(0,0,1.36),28,shake=.012,t=t,f=6,focus=(0,.1,1.4))
    return fr
def s_check(d):
    lab();r=grp();r.location=(0,0,2.05);box((2.0,.10,2.7),mat('#a86c36',.6,key='dsk'),(0,.06,0),bev=.04,parent=r);box((1.78,.04,2.36),mat('#ffffff',.8,key='wht8'),(0,-.01,-.08),parent=r);box((.7,.14,.18),mat('#c9ccd2',.3,1,key='hub'),(0,-.02,1.28),bev=.03,parent=r);dk=mat('#26303c',.7,key='cbx');X=[]
    words3d('CHECKED?',.42,flat('#17181b',1.),(0,-.04,.80),depth=0,parent=r)
    for i in range(3):
        z=.30-i*.56;[box(sz,dk,(-.56+x,-.04,z+y),parent=r) for sz,x,y in(((.40,.03,.05),0,.18),((.40,.03,.05),0,-.18),((.05,.03,.40),.18,0),((.05,.03,.40),-.18,0))];box((.86-.14*(i%2),.03,.09),mat('#b9c0c9',.8,key='gl'),(.28-.07*(i%2),-.04,z),parent=r);x=cross(.46);x.parent=r;x.location=(-.56,-.10,z);X.append(x)
    m=boss()
    def fr(t):
        for i,x in enumerate(X): pop(x,t,.42+i*.28)
        m.at(.72,-1.05,-14,-.05).pose('idle_relaxed',t,look=(0,0))
        for s,g in(('L',1),('R',-1)): m.reach(s,m.near('Spine01',(g*.36,-.24,.02)),(g*1.,.2,-.9))
        m.feel('smug' if t<1.2 else 'look_l');q=ease(t/d);cam(mix((-.5,-7.2,2.0),(.25,-6.3,2.0),q),(.12,0,1.82),27,f=9)
    return fr
def s_hurt(d):
    R=ground('N');s=star();A=[man(1,YEL,5),man(2,SAI,4)];b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.05);w=ease(rng(t,.55,.95));y=mix(40,37.6,out(rng(t,0,.8)));s.at(0,y,0,mix(0,-.02,w)).pose('run' if t<.55 else 'idle_relaxed',t,lean=mix(0,30,w));s.feel(None if t<.5 else 'shout')
        if t>.5:
            for q,g in(('L',1),('R',-1)): s.reach(q,s.near('LeftLeg',(.0+g*.06,-.12,.14)),(g*1.,.2,.3))
        b.at((.5+t*.9,37.0-t*1.5,.11),(1,.3,0,t*10))
        for i,m in enumerate(A): m.at((-1.1,1.15)[i],(42.5,43)[i]-.9*min(t,.8),0).pose('jog' if t<.8 else 'idle',t+i);m.feel('worry' if t>.8 else None)
        q=ease(t/d);cam(mix((.5,33.2,1.35),(.15,34.0,1.4),q),(0,38,1.10),27,shake=.015,t=t,f=6,focus=(0,38,1.2))
    return fr
def s_limp(d):
    R=ground('N');s=star();m=boss()
    def fr(t):
        bounce(R,t,.04);s.at(-.42,mix(40.,38.6,t/d),14,.03*math.sin(t*7)).pose('slump_walk',t,inplace=True,lean=4);s.reach('L',s.near('LeftUpLeg',(.10,-.08,-.10)),(1,.3,0));s.feel('sad');m.at(.62,38.9,-32).pose('idle_relaxed',t,look=(-12,0));k=ease(rng(t,.15,.4))
        for q,g in(('L',1),('R',-1)): m.reach(q,m.joint(('Left' if q=='L' else 'Right')+'Hand').lerp(m.near('Head',(g*.20,-.03,.10)),k),(g*1.,-.1,-.2))
        m.feel('shock');q=ease(t/d);cam(mix((.3,34.4,1.5),(.05,35.0,1.5),q),(.08,39,1.38),28,shake=.012,t=t,f=6,focus=(0,38.8,1.4))
    return fr
def s_on(d):
    R=ground('N');o=fourth();b=board('7','33');c=cuz()
    def fr(t):
        bounce(R,t,.06);hold_board(o,b,.46,40,t,ease(rng(t,0,.25)));o.feel(None);c.at(-.52,39.7,6,.16*abs(math.sin(t*7))).pose('idle_relaxed',t)
        for q,g in(('L',1),('R',-1)): c.reach(q,c.near('Spine01',(g*.30,-.20,.16+.1*math.sin(t*14))),(g*1.,.1,-.6))
        c.feel('grin');q=ease(t/d);cam(mix((-.2,35.0,1.5),(.12,35.5,1.6),q),(.12,40,1.66),28,shake=.012,t=t,f=6)
    return fr
def s_ran(d):
    ground('',0);c=cuz();A=[man(i,k,n) for i,k,n in((0,SAI,8),(1,YEL,5),(2,SAI,4),(3,YEL,9))];w=lambda u:(2.5*math.sin(u*6.6)+.5*math.sin(u*11),1.9*math.sin(u*9.7+1.)-.3);P=[(*w(i/90*1.25),.05) for i in range(91)];T=Trail(P,.07);b=Ball('ball_classic',r=.2);b.at((1.0,4.2,.2))
    def fr(t):
        u=t/d;x,y=w(u*1.25);x2,y2=w(u*1.25+.01);c.at(x,y,yaw(x2-x,y2-y)).pose('sprint',t*1.25);c.feel('shout');T.at(min(1,u))
        for i,m in enumerate(A): X,Y=((-1.6,4.6),(2.6,4.4),(-2.4,-2.5),(2.5,-2.3))[i];m.at(X,Y,yaw(x-X,y-Y)).pose('idle',t+i);m.feel('shock')
        cam(mix((0,-6.6,12.2),(0,-5.8,11.6),ease(u)),(0,.5,.2),25,f=16)
    return fr
def s_away(d):
    R=ground('N');c=cuz();A=[man(0,SAI,8),man(1,YEL,5)];b=Ball('ball_classic');blades(.45,33.8,2.0,9000)
    def fr(t):
        bounce(R,t,.05);b.at((.48,33.8,.11),(1,0,0,1.));u=rng(t,0,.75);x=mix(-.15,-.65,u);y=mix(35.2,38.2,ease(u));fall=t>.75;c.at(x,y,165 if not fall else 150).pose('sprint' if not fall else 'mocap_sliding_tackle',t*1.2 if not fall else .55+(t-.75)*.9,loop=None if not fall else False,inplace=True);c.feel('shout')
        for i,m in enumerate(A): m.at((.85,1.75)[i],(37.6,38.6)[i],(-28,-34)[i]).pose('idle_relaxed',t+i,look=(-8,0));m.feel(('shock','stare')[i])
        q=ease(t/d);cam(mix((.35,31.4,.62),(.25,31.7,.95),q),(.2,36.2,.98),26,shake=.015,t=t,f=6,focus=(.3,36.5,1.))
    return fr
def s_off(d):
    R=ground('N');o=fourth();b=board('33',None);c=cuz();m=boss()
    def fr(t):
        bounce(R,t,.05);hold_board(o,b,.44,40.2,t,ease(rng(t,0,.22)));o.feel('flat');c.at(-.50,mix(40.4,39.3,t/d),6).pose('slump_walk',t,inplace=True,look=(-14*math.sin(t*4),-6))
        for q,g in(('L',1),('R',-1)): c.reach(q,c.near('Spine01',(g*.40,-.20,.04)),(g*1.,.2,-.9))
        c.feel('oh' if t<.7 else 'worry');m.at(1.7,42.5,0).pose('idle',t);m.feel('angry');q=ease(t/d);cam(mix((.35,35.0,1.55),(.12,35.5,1.55),q),(.11,40,1.62),28,shake=.012,t=t,f=6)
    return fr
def s_stare(d):
    office();m=boss();h=handset();base((-.62,-.38,.83))
    def fr(t):
        k=ease(rng(t,.1,.4));m.at(0,.28,0,-.14).pose('idle_relaxed',t,look=(-10,mix(0,10,k)));p=m.near('Head',(-.24,-.06,-.07)).lerp(m.near('Spine01',(-.18,-.42,.17)),k);m.reach('R',p,(-1,.2,-.6));q_=m.joint('RightHand');h.location=q_+Vector((.02,-.06,.06));h.rotation_mode='XYZ';h.rotation_euler=(.1,.5*k,.6);m.reach('L',Vector((.36,-.24,.90)),(1,.2,-.4));m.feel('worry' if t<.55 else 'shock' if t<1.05 else 'angry');q=ease(t/d);cam(mix((.3,-3.0,1.6),(.1,-2.2,1.56),q),(-.03,.1,1.45),31,shake=.01,t=t,f=5,focus=(0,.1,1.5))
    return fr
def s_last(d):
    street();kiosk();m=caller();c=cuz(False);h=handset()
    def fr(t):
        m.at(-.10,.0,10,.03*abs(math.sin(t*13))).pose('idle_relaxed',t,look=(6,-8*abs(math.sin(t*6))));ear(m,h,cover=True);m.feel('laugh');c.at(.98,-.42,-12,.03*abs(math.sin(t*12))).pose('idle_relaxed',t,look=(-10,0));c.reach('R',c.near('Spine01',(-.34,-.22,.16)),(-1,.1,-.8));c.reach('L',c.near('Spine01',(.40,-.20,.08)),(1,.1,-.9));c.feel('grin');q=ease(t/d);cam(mix((.35,-4.9,1.5),(.52,-4.4,1.45),q),mix((.52,0,1.34),(.52,0,1.28),q),28,shake=.012,t=t,f=7,focus=(.4,-.2,1.5))
    return fr
def cover():
    kib.FOG[0]=None;sky('#fff6ea',strength=.6);cyc('#8a4fe0');light('AREA',(-2.6,-3.2,3.4),(0,0,1.3),190,'#fff4e2',2.);light('AREA',(2.8,1.,2.6),(0,0,1.3),160,'#d8ecff',1.4,shadow=False);m=caller();h=handset('#d3202b');c=cuz();m.at(-.13,-.15,6).pose('idle_relaxed',.3,look=(8,0));ear(m,h,cover=True);m.feel('grin');c.at(.40,.55,-14).pose('idle_relaxed',.5,look=(-4,0));c.reach('L',c.near('Spine01',(.36,-.22,.10)),(1,.1,-.9));c.feel('grin');cam((.04,-2.95,1.46),(.04,0,1.62),35,f=6,focus=(-.2,-.2,1.5))
def shots(T,word):
    w=word;s=lambda i:T[i]['s'];end=T['l8']['e']+1.35
    C=[('call',s_call,0),('boss1',s_boss1,w('l1','into')-.06),('fake',s_fake,w('l1','And')-.08),('listen',s_listen,s('l2')-.1),('best',s_best,w('l2','the',1)-.06),('cousin',s_cousin,s('l3')-.12),('club',s_club,w('l3','looking')-.06),('sign',s_sign,s('l4')-.12),('check',s_check,w('l4','And')-.06),('hurt',s_hurt,s('l5')-.12),('limp',s_limp,w('l5','got')-.06),('on',s_on,w('l5','And')-.1),('ran',s_ran,s('l6')-.04),('away',s_away,w('l6','Except')-.08),('off',s_off,s('l7')-.1),('stare',s_stare,s('l8')-.12),('last',s_last,T['l8']['e']-.02)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
