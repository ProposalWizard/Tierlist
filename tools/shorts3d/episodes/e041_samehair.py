# 041 · Eleven players, one haircut (World Cup, June 1998). Names are never on screen.
from sets import *
YL=dict(shirt='#ffd51f',trim='#1f4fb5',shorts='#1f4fb5',socks='#d0202c',boots='#17181b',ink='#1f3f94')
BL='#f4d35e'
P_=[('toon-p2','#f0c3a0','#2b1a12'),('toon-p6','#eab893','#1d1410'),('toon-p1','#e2ab84','#17110f'),('toon-p5','#f3c8a8','#3a2418'),('toon-d2','#e8b592','#1d1410'),('toon-p6','#f0c3a0','#4a2f1e'),('toon-p2','#e9b48f','#17110f'),('toon-p1','#f0c3a0','#3a2418'),('toon-d1','#e2ab84','#2b1a12'),('toon-p5','#e9b48f','#1d1410'),('toon-p6','#e2ab84','#2b1a12')]
def man(i,blond=True,**k): b,s,h=P_[i%11];return Man(b,skin=s,hair=BL if blond else h,**{**YL,**k})
def boss(): return Man('toon-p3',skin='#ecbb97',hair='#1d1410',bald='clean',shirt='#22315c',trim='#22315c',shorts='#22315c',socks='#22315c',legs='#22315c',boots='#f4f4f2',long=True,chest='COACH',chest_ink='#ffffff',ink='#ffffff')
class Mop:
    """the thick dark hair the manager has before he loses the bet"""
    def __init__(s,c='#1d1410'):
        r=D.objects.new('mop',None);kib.S.collection.objects.link(r);s.r=r;m=mat(c,.55,spec=.4,key='mop');g=random.Random(4);sph(1.,m,(0,.052,.105),(.142,.140,.115),seg=20,parent=r)
        for i in range(110):
            a=g.uniform(0,6.283);e=g.uniform(-.55,1.45);x,y,z=math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)
            if y<-.18 and z<.5: continue
            sph(1.,m,(x*.128,.050+y*.128,.110+z*.100),[g.uniform(.022,.036)]*3,seg=10,parent=r)
        for i in range(6): sph(1.,m,(-.085+.034*i,-.090+.006*abs(i-2.5),.190),(.028,.036,.026),seg=10,parent=r)
    def at(s,m,on=True): [show(o,on) for o in s.r.children];m.on(s.r,'Head',(0,0,0));return s
def gaze(m,clip,t,tgt,dn=0,**k):
    """pose him with his face turned to a spot, whatever the clip does with his head"""
    m.pose(clip,t,**k);a=m.near('Head',(0,0,0));f=m.near('Head',(0,-1,0))-a;w=Vector(tgt)-a;y=math.degrees(math.atan2(w.y,w.x)-math.atan2(f.y,f.x));y=(y+180)%360-180;e=math.degrees(math.asin(max(-1,min(1,f.normalized().z)))-math.asin(max(-1,min(1,w.normalized().z))));return m.pose(clip,t,look=(max(-60,min(60,y)),max(-25,min(25,e))+dn),**k)
def day(st='N'):
    sky('#d8f0ff','#3f9fe8',.95);light('SUN',(-6,-14,12),(0,0,0),3.1,'#fff3d6',angle=.05);light('SUN',(9,6,9),(0,0,0),.8,'#bfe0ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=14,crowd=('crowd_yellow_0','crowd_mixed_0','crowd_yellow_1','crowd_blue_0'),board='#1f4fb5')
    return R
def room():
    """the dressing room: a bench, pegs, yellow shirts hanging up"""
    kib.FOG[0]=None;sky('#e6edf7','#b9c9de',.8);light('AREA',(-2.4,-3.8,3.6),(0,0,1.3),165,'#fff2dc',2.2);light('AREA',(2.8,-1.2,2.8),(0,0,1.3),75,'#d5e6ff',1.6,shadow=False);plane(20,20,mat('#6f7c8f',.9,key='rfl'));box((12,.2,6),mat('#cfdbe9',.9,key='rwl'),(0,1.7,3));box((12,.03,.5),mat('#1f4fb5',.7,key='rst'),(0,1.58,2.75));box((9,.45,.09),mat('#b98a52',.7,key='rbn'),(0,1.35,.48),bev=.02);y=mat('#ffd51f',.85,key='rsh');b=mat('#1f4fb5',.8,key='rsb')
    for i in range(7): x=-2.4+i*.8;box((.42,.07,.58),y,(x,1.5,1.72),bev=.02);[box((.20,.07,.18),y,(x+q*.27,1.5,1.90),(0,q*28,0),bev=.02) for q in(-1,1)];box((.16,.075,.03),b,(x,1.49,2.0));words3d(str(i+4),.26,mat('#1f3f94',.8,key='rnm'),(x,1.46,1.70),depth=0)
def clippers():
    k=mat('#17181d',.35,key='clk');s=mat('#cfd6e0',.25,1,key='cls');return under([box((.05,.045,.17),k,(0,0,0),bev=.012),box((.056,.03,.035),s,(0,0,.10))]+[box((.004,.03,.02),s,(-.024+.008*i,0,.125)) for i in range(7)]+[sph(.009,flat('#ff4b3a',1.4),(0,-.024,.03),seg=8)])
def bottle(x,y,z=0,s=1.):
    w=mat('#f7f9fc',.35,key='btw');b=mat('#1f8fe0',.4,key='btb');return under([cyl(.055*s,.20*s,w,(0,0,.10*s)),cyl(.055*s,.05*s,w,(0,0,.225*s),r2=.02*s),cyl(.024*s,.05*s,b,(0,0,.27*s)),cyl(.0562*s,.10*s,b,(0,0,.10*s)),words3d('BLEACH',.036*s,flat('#ffffff',1.),(0,-.058*s,.10*s),depth=0)],0,(x,y,z))
def s_row(d):
    R=day();A=[man(i) for i in range(11)];k_=[0]
    def fr(t):
        bounce(R,t,.06)
        if not k_[0]:
            k_[0]=1
            for i,m in enumerate(A): gaze(m.at(-2.75+i*.56,46+.02*(i%3),0),'idle',i*.7,(-2.75+i*.56-.7,42,1.6));m.feel(('happy',None,'grin','flat')[i%4])
        q=ease(t/d);cam(mix((-3.3,43.6,1.72),(1.1,42.9,1.72),q),mix((-1.6,46,1.42),(1.5,46,1.42),q),25,shake=.01,t=t,f=7,focus=mix((-2.4,46,1.5),(1.5,46,1.5),q))
    return fr
def s_same(d):
    R=day();A=[man(i) for i in(0,1,3,2)]
    def fr(t):
        bounce(R,t,.06)
        for i,m in enumerate(A):
            u=t-.45-.14*i;gaze(m.at((-.60,-.02,.56,.98)[i],(46,45.9,46,47)[i],(8,0,-8,-10)[i]),'idle',t+i,mix((-2.2,44,1.6),(.05,43,1.6),ease(rng(u,0,.25))));m.feel('flat' if u<.1 else 'grin' if i!=1 else 'smug')
        q=ease(t/d);cam(mix((.3,42.2,1.62),(0,42.9,1.62),q),(.04,46,1.42),29,shake=.01,t=t,f=5)
    return fr
def s_bet(d):
    room();a=man(0,False);b=boss();M=Mop();c=man(1,False)
    def fr(t):
        gaze(a.at(-.42,0,52),'idle',t,(.45,-.05,1.62));gaze(b.at(.42,0,-52),'idle',t+1.2,(-.45,-.05,1.62));p=Vector((0,-.30,1.08+.05*math.sin(t*11)*(1 if t>.35 else 0)));k=ease(rng(t,.0,.32));a.reach('R',a.joint('RightHand').lerp(p+Vector((-.065,.0,0)),k),(-.5,-.2,-1));b.reach('R',b.joint('RightHand').lerp(p+Vector((.065,.0,0)),k),(.5,-.2,-1));a.feel('grin');b.feel('laugh' if t>.9 else 'smug');M.at(b);gaze(c.at(-.02,.75,0),'idle',t+2,(.45,-.1,1.6));c.feel('happy');q=ease(t/d);cam(mix((-.3,-3.9,1.55),(.1,-3.3,1.6),q),(0,0,1.36),29,shake=.01,t=t,f=5)
    return fr
def s_deal(d):
    room();a=man(0,False);b=boss();M=Mop()
    def fr(t):
        gaze(a.at(-.46,0,40),'idle',t,(.5,-.1,1.65));k=ease(rng(t,.08,.36));a.reach('R',a.joint('RightHand').lerp(Vector((.12,-.36,1.50+.02*math.sin(t*13))),k),(-.6,-.3,-1));a.grip((.35,.8));a.feel(('talk','talk2','grin')[int(t*8)%3]);gaze(b.at(.52,.05,-34),'idle',t+1,(-.3,-.6,1.6));b.feel('think' if t<.7 else 'smug');M.at(b);q=ease(t/d);cam(mix((.25,-3.6,1.6),(.05,-3.2,1.6),q),(.02,0,1.42),29,shake=.01,t=t,f=5)
    return fr
def s_hair(d):
    room();b=boss();M=Mop();c=clippers()
    def fr(t):
        gaze(b.at(0,0,0),'idle',t,mix((0,-3,1.5),(-1.1,-1.6,1.75),ease(rng(t,.25,.5))));k=ease(rng(t,.35,.65));[b.reach(sd,b.joint(n).lerp(b.near('Head',(g*.205,-.03,.19)),k),(g,-.1,-.4)) for sd,n,g in(('L','LeftHand',1),('R','RightHand',-1))];b.feel('happy' if t<.3 else 'shock');M.at(b);p=ease(rng(t,.1,.45));h=b.joint('Head');c.location=h+Vector((mix(-.95,-.43,p)+.006*math.sin(t*90),-.32,.22+.02*math.sin(t*7)));c.rotation_euler=(0,math.radians(62),0);c.scale=(1.35,)*3;q=ease(t/d);cam(mix((.1,-2.9,1.62),(-.03,-2.6,1.64),q),(-.04,0,1.62),31,shake=.012,t=t,f=4)
    return fr
def s_through(d):
    R=day();A=[man(i,False) for i in(0,1,3,2)];g=random.Random(2);CF=[(box((.09,.012,.06),flat(g.choice(['#ffd21c','#d0202c','#1f4fb5']),1.),(0,0,0)),g.uniform(-2,2),g.uniform(44,47.5),g.uniform(0,5),g.uniform(.6,1.2)) for _ in range(55)]
    def fr(t):
        bounce(R,t,.2,2.4)
        for i,m in enumerate(A): m.at((-.85,-.25,.40,.98)[i],(46,45.6,45.8,46.5)[i],(14,4,-6,-16)[i],.12*abs(math.sin(t*6+i))).pose(('celebrate_jump','celebrate_roar','celebrate_fist','celebrate_pump')[i],(t*.9+i*.2)%1.6,loop=False,inplace=True);m.feel(('grin','laugh','shout','grin')[i])
        for o,x,y,z,v in CF: o.location=(x+.2*math.sin(t*2+z),y,(z-t*v)%5);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam(mix((.5,41.3,1.2),(.05,41.9,1.45),q),(.05,46,1.32),27,shake=.015,t=t,f=6)
    return fr
def s_bald(d):
    room();b=boss();A=[man(1,False),man(3,False)];c=clippers();T=[(sph(.013,mat('#1d1410',.6,key='mop'),(0,0,-3),seg=8),i) for i in range(26)];sh=star(.16)
    def fr(t):
        gaze(b.at(0,0,0),'idle',t,(0,-3,1.55));b.reach('R',b.near('Head',(-.20,-.02,.18+.015*math.sin(t*20))),(-1,-.2,-.4));b.hold(c,'R',(0,.02,0));b.feel('flat' if t<.45 else 'blink' if t<.55 else 'grin')
        for i,m in enumerate(A): gaze(m.at((-.72,.72)[i],.75,(-1,1)[i]*-14),'idle',t+i,(0,0,1.75));m.feel('laugh')
        for o,i in T: u=(t*1.3+i*.17)%1;a=i*2.4;o.location=(math.cos(a)*(.17+.2*u),.05+abs(math.sin(a))*.1,1.76-1.5*u*u)
        sh.location=b.near('Head',(.055,-.135,.205));s=max(0,math.sin(3.1416*rng(t,.35,.8)));sh.scale=(max(.01,s),)*3;q=ease(t/d);cam(mix((.15,-2.9,1.62),(0,-2.45,1.64),q),(0,0,1.56),29,shake=.012,t=t,f=4.5)
    return fr
def star(size=.5):
    m=flat('#ffffff',2.);v=[];n=8
    for i in range(n): a=i/n*6.2832;r=size*(1. if i%2==0 else .16);v.append((math.cos(a)*r,0,math.sin(a)*r))
    return under([obj(mesh(v+[(0,0,0)],[(i,(i+1)%n,n) for i in range(n)]),m)])
def s_turn(d):
    room();b=boss();box((2.6,.7,.07),mat('#b98a52',.7,key='rbn'),(0,-.85,.86),bev=.01);box((2.4,.06,.8),mat('#8f6a3e',.8,key='rb2'),(0,-.6,.44));B=[bottle(x,y,.895,1.25) for x,y in((-.62,-.85),(-.36,-1.0),(.38,-1.0),(.64,-.85),(-.86,-.98),(.88,-1.0),(-.16,-.80),(.17,-.82))];h=bottle(0,0,0,1.25)
    def fr(t):
        gaze(b.at(0,0,0),'idle',t,(0,-3,1.5));k=ease(rng(t,.15,.5));p=Vector((-.34,-.38,1.42+.02*math.sin(t*10)));b.reach('R',b.joint('RightHand').lerp(p,k),(-1,-.1,-1));show_=k>.02;w=b.joint('RightHand');h.location=w+Vector((.03,-.085,-.02));h.rotation_euler=(0,math.radians(8*math.sin(t*10)),0);b.reach('L',Vector((.36,-.62,.98)),(1,.2,-.3));b.feel('smug' if t<.5 else 'grin');q=ease(t/d);cam(mix((.3,-3.8,1.75),(0,-3.2,1.65),q),(0,-.2,1.32),29,shake=.01,t=t,f=6)
    return fr
def s_blond(d):
    room();A=[man(i,False) for i in(0,1,3,2)];N=[D.images.load(dress_out(P_[i][0],dict(skin=P_[i][1],hair=BL,**YL,face='grin')),check_existing=True) for i in(0,1,3,2)];TT=(.30,.72,1.05,1.32);g=random.Random(3);F=[[(sph(1.,mat('#ffffff',.6,glow=.2,key='foam'),(0,0,-3),seg=10),g.uniform(-1,1),g.uniform(-1,1),g.uniform(.0,1),g.uniform(.03,.06)) for _ in range(12)] for _ in A]
    def fr(t):
        for i,m in enumerate(A):
            on=t>TT[i];x=(-.66,-.22,.24,.68)[i];gaze(m.at(x,(0,-.12,-.12,0)[i],(8,3,-3,-8)[i],.05*math.sin(3.1416*rng(t,TT[i],TT[i]+.25))),'idle',t+i*.8,(x*.3,-3.4,1.6));m.feel('worry' if t<TT[i]-.12 else 'blink')
            if on: m.mat.node_tree.nodes['TEX'].image=N[i]
            h=m.near('Head',(0,0,.14));u=t-TT[i]
            for o,a,b,c,r in F[i]: k=0 if u<-.16 else out(rng(u,-.16,0)) if u<0 else 1-rng(u,.0,.4);v=max(0,u);o.location=h+Vector((a*(.13+.6*v),b*.11-.03,c*.12+.7*v*c-1.5*v*v));o.scale=(max(.0001,r*1.35*k),)*3
        q=ease(t/d);cam(mix((-.3,-4.1,1.65),(.05,-3.6,1.62),q),(0,0,1.42),30,shake=.01,t=t,f=6)
    return fr
def s_pass(d):
    R=day();A=[man(i) for i in(0,1,3)];b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.06);gaze(A[0].at(0,44.6,170),'idle',t,((-1.3,1.3)[int(t*3.2)%2]*1.,47.5,1.5));gaze(A[1].at(-.85,47.6,10),'wave',t+.4,(0,44.6,1.5));gaze(A[2].at(.85,47.6,-10),'wave',t+.8,(0,44.6,1.5));[m.feel('shout') for m in A[1:]];b.at((.22,45.0,.11));q=ease(t/d);cam(mix((.5,41.6,1.95),(.2,42.0,1.95),q),(0,46.4,1.30),28,shake=.012,t=t,f=6,focus=(0,46.6,1.4))
    return fr
def s_ref(d):
    R=day();r=Man('toon-d1',skin='#6b4029',hair='#15100e',shirt='#1b1d24',trim='#1b1d24',shorts='#1b1d24',socks='#1b1d24',boots='#17181b',chest=None);A=[man(i) for i in(0,1,3)];c=box((.085,.008,.12),flat('#ffe11f',1.1),(0,0,0),bev=.004)
    def fr(t):
        bounce(R,t,.06);u=(-1.3,1.3,-1.3,0)[min(3,int(t/.42))];gaze(r.at(0,45.2,0),'idle',t,(u,44.0,1.6));p=Vector((-.36,44.95,1.98));r.reach('R',p,(-1,-.2,-.3));c.location=r.joint('RightHand')+Vector((.02,-.05,.15));c.rotation_euler=(0,math.radians(-6),0);r.feel('think' if t<1.2 else 'worry')
        for i,m in enumerate(A): gaze(m.at((-.68,.68,.02)[i],(46.1,46.1,46.9)[i],(12,-12,0)[i]),'idle',t+i*.6,((-.3,.3,0)[i],43,1.6));m.feel(('smug','grin','look_l')[i])
        q=ease(t/d);cam(mix((-.25,41.6,1.6),(.05,42.1,1.6),q),(0,45.6,1.48),28,shake=.012,t=t,f=6)
    return fr
def s_sad(d):
    R=day();A=[man(i) for i in(0,1,3,2)];b=boss()
    def fr(t):
        bounce(R,t,.02)
        for i,m in enumerate(A): x=(-.98,-.50,.50,.98)[i];gaze(m.at(x,(46.4,46.0,46.0,46.4)[i],(8,4,-4,-8)[i]),'idle',t*.6+i*.8,(x*.6,43.4,1.15+.1*math.sin(t+i)));m.feel(('sad','worry','sad','worry')[i])
        gaze(b.at(0,45.75,0),'idle',t*.6,(0,43.0,1.6) if t<1.5 or t>2.4 else ((-.6,45.0,1.6) if t<1.95 else (.6,45.0,1.6)));b.feel('flat' if t<2.4 else 'worry');k=ease(rng(t,2.3,2.7));b.reach('R',b.joint('RightHand').lerp(b.near('Head',(-.06,-.15,.20)),k),(-1,-.3,-.6));q=ease(t/d);cam(mix((.3,41.9,1.55),(0,42.6,1.5),q),mix((0,46,1.35),(0,46,1.24),q),28,shake=.01,t=t,f=6)
    return fr
def cover():
    kib.FOG[0]=None;sky('#7fb4ff','#1f4fb5',.85);cyc('#2a62d6');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,-1.2,2.6),(0,0,1.3),110,'#fff4e2',1.4,shadow=False);A=[man(0),man(1),man(3)]
    for m,x,y,f,l in zip(A,(0,-.60,.60),(-.15,.5,.5),(0,14,-14),('shock','worry','oh')): gaze(m.at(x,y,f),'idle',.3+x,(0,-3.1,1.5));m.feel(l)
    A[0].reach('L',A[0].near('Head',(.165,-.06,-.05)),(1,-.3,-.8));cam((0,-3.1,1.42),(0,0,1.62),35,f=6,focus=(0,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word
    C=[('row',s_row,0),('same',s_same,w('l1','And')-.06),('bet',s_bet,s('l2')-.1),('deal',s_deal,s('l3')-.1),('hair',s_hair,w('l3','you')-.06),('through',s_through,s('l4')-.1),('bald',s_bald,w('l4','So')-.06),('turn',s_turn,s('l5')-.06),('blond',s_blond,s('l6')-.1),('pass',s_pass,s('l7')-.1),('ref',s_ref,w('l7','nobody')-.06),('sad',s_sad,s('l8')-.1)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
