# 031 · The man with the cup who missed both goals (Champions League final, 26 May 1999). Facts in e031_ribbons.json.
from sets import *
RED=dict(shirt='#d0141f',trim='#ffffff',shorts='#f4f4f2',socks='#17181b',boots='#17181b',ink='#ffffff')
GRY=dict(shirt='#a9afb8',trim='#7a1c2c',shorts='#a9afb8',socks='#a9afb8',boots='#17181b',ink='#7a1c2c')
KG=dict(shirt='#2f3540',trim='#e2b33a',shorts='#17181b',socks='#17181b',boots='#f4f4f2',long=True,number=1,ink='#e2b33a')
P_=[('toon-p2','#e8b893','#c99a4e'),('toon-p5','#e6b48e','#3a2418'),('toon-p1','#7d4c31','#17110f'),('toon-p6','#e0a97f','#6b4226'),('toon-d2','#6b4029','#15100e'),('toon-p5','#efc3a0','#d9b36a')]
def man(i,kit,n): b,s,h=P_[i%6];return Man(b,skin=s,hair=h,**kit,number=n)
def boss(): return Man('toon-mgr',skin='#ecc0a0',hair='#d6d6d8',suit='#737a85')
def lathe(P,m,par,n=32):
    v=[(math.cos(k/n*6.2832)*r,math.sin(k/n*6.2832)*r,z) for r,z in P for k in range(n)];return obj(mesh(v,[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(len(P)-1) for k in range(n)]),m,parent=par,smooth=True)
class Cup:
    """the big silver cup with ears. tie(k): 0 the grey team's ribbons, 1 the red team's, 2 none"""
    def __init__(s):
        r=D.objects.new('cup',None);kib.S.collection.objects.link(r);s.o=r;sv=mat('#dfe4ea',.2,.55,glow=.10,spec=.8,rim=.6,key='silver');lathe([(.0,0),(.115,0),(.118,.03),(.10,.05),(.055,.075),(.042,.10),(.055,.125),(.11,.17),(.155,.24),(.170,.31),(.162,.38),(.135,.44),(.118,.49),(.120,.54),(.142,.60),(.148,.61),(.132,.60),(.10,.52),(.0,.46)],sv,r)
        for g in(-1,1): h=tube([(g*x,0,z) for x,z in((.145,.25),(.20,.27),(.262,.34),(.285,.43),(.27,.51),(.215,.555),(.155,.545),(.125,.515))],.0165,sv);h.parent=r
        s.R=[s.rib('#868d98','#45101c'),s.rib('#e01824','#ffffff')];s.tie(0)
    def rib(s,a,b):
        q=D.objects.new('rib',None);kib.S.collection.objects.link(q);q.parent=s.o;A,B=mat(a,.6,rim=.2,key='rb'+a),mat(b,.6,rim=.2,key='rb'+b)
        for g in(-1,1):
            for k,(m,an) in enumerate(((A,g*-13),(B,g*9))): box((.052,.008,.25),m,(g*(.285+(.028 if k else -.028)),-.032-.006*k,.285),(4,an,0),parent=q)
            for k,m in enumerate((A,B)): sph(1,m,(g*.285+(-.045 if k else .045),-.035,.425),sc=(.050,.020,.032),seg=10,parent=q)
            sph(.021,B,(g*.285,-.048,.422),seg=8,parent=q)
        return q
    def tie(s,k): [show(q,i==k) for i,q in enumerate(s.R)]
    def by(s,m,up=0.):
        """he carries it in front of him, a hand on each ear"""
        s.o.location=m.near('Spine01',(0,-.36,-.40+up));s.o.rotation_euler=m.root.rotation_euler
        for sd,g in(('L',1),('R',-1)): m.reach(sd,m.near('Spine01',(g*.30,-.29,-.03+up)),(g*(math.cos(m.root.rotation_euler.z)),.2,-.8))
        m.grip(.7)
def night(st='N',cr=('crowd_red_0','crowd_mixed_0','crowd_red_1','crowd_mixed_1'),rows=10):
    sky('#33508f','#0a1330',.75);light('SUN',(-8,-12,13),(0,0,0),2.9,'#fff6e6',angle=.05);light('SUN',(7,-9,7),(0,0,0),1.7,'#cfdcff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=rows,crowd=cr,board='#8c1420')
    return R
def corridor(L=14,out_=True):
    kib.FOG[0]=None;sky('#8a93a5','#59627a',.55);w=mat('#c9ccd2',.9,key='cw');w2=mat('#2f5f9e',.8,key='cw2');box((3.2,L,.1),mat('#7d828c',.6,key='cf'),(0,L/2-3,-.05));box((3.2,L,.1),mat('#e4e6ea',.9,key='cc'),(0,L/2-3,2.95))
    for g in(-1,1): box((.1,L,3),w,(g*1.6,L/2-3,1.5));box((.04,L,1.0),w2,(g*1.54,L/2-3,.5))
    for i in range(int(L//3)): box((.9,.22,.05),flat('#fffbe8',1.6),(0,-1.5+3*i,2.88));light('AREA',(0,-1.5+3*i,2.75),(0,-1.5+3*i,0),38,'#fff3dc',1.,shadow=i<3)
    y=L-3
    if out_: box((3.2,.05,1.15),flat('#5fc34a',1.1),(0,y,.57));box((3.2,.05,1.9),flat('#eaf6ff',1.35),(0,y,2.05))
    else: box((3.2,.1,3),w,(0,y,1.5))
def conf(n=60,cs=('#e01824','#ffffff','#ffd84a'),y=(-1.5,3),seed=2):
    g=random.Random(seed);return [(box((.07,.010,.05),flat(g.choice(cs),1.),(0,0,0)),g.uniform(-2.4,2.4),g.uniform(*y),g.uniform(0,4.4),g.uniform(.6,1.2)) for _ in range(n)]
def fall(C,t):
    for o,x,y,z,v in C: o.location=(x+.2*math.sin(t*2+z),y,(z-t*v)%4.4);o.rotation_euler=(t*5+z,t*3+x,0)
JOY=('celebrate_jump','celebrate_roar','celebrate_fist','celebrate_pump')
def dance(m,i,x,y,f,t): m.at(x+.06*math.sin(t*7+i),y,f+12*math.sin(t*6+i*2),.13*abs(math.sin(t*6.5+i))).pose(JOY[i%4],(t*.9+i*.35)%1.6,loop=False,inplace=True);m.feel(('laugh','shout','grin','laugh')[i%4])
def cry(m,i,x,y,f,t):
    m.at(x,y,f).pose('idle_relaxed',t+i,lean=(14,11,10)[i%3],look=(0,(8,2,-8)[i%3]))
    if i%3!=1: [m.reach(s,m.near('Head',(g*.10,-.17,-.12+.008*math.sin(t*8))),(g*.4,-.5,-1)) for s,g in(('L',1),('R',-1))][:0]
    if i%3==0: [m.reach(s,m.near('Head',(g*.20,-.04,.02)),(g,-.3,-.7)) for s,g in(('L',1),('R',-1))]
    m.feel('sad')
def drops(n=6): return [(sph(.017,mat('#7fdcff',.15,glow=.35,spec=.8,key='tear'),(0,0,-9),sc=(1,1,1.5),seg=8),k/n,1 if k%2 else -1) for k in range(n)]
def weep(D_,m,t):
    for o,u0,g in D_: u=(t*1.1+u0)%1;p=m.near('Head',(g*.062,-.175,.045-.02*u));o.location=p-Vector((0,0,.32*u*u))
# ---------------------------------------------------------------- the shots
def s_stop(d):
    R=night('N');m=boss();c=Cup();A=[man(0,RED,7),man(2,RED,19)];G=[man(3,GRY,10),man(5,GRY,11)];C=conf(40,y=(31,34))
    def fr(t):
        bounce(R,t,.16,2.4);q=ease(rng(t,0,.75));m.at(0,mix(31.3,30,q),0).pose('walk_formal' if t<.62 else 'idle_relaxed',t,inplace=True,look=(0,0) if t<.8 else (mix(0,26 if t<1.6 else -26,ease(rng(t,.85,1.1)) if t<1.6 else ease(rng(t,1.6,1.9))),0));c.by(m);m.feel('happy' if t<.65 else 'shock' if t<1.7 else 'oh')
        for i,a in enumerate(A): dance(a,i,(-.92,-.62)[i],(30.7,32.2)[i],(24,10)[i],t)
        cry(G[0],0,.95,30.8,-20,t);cry(G[1],1,.72,32.3,-8,t);fall(C,t);e=ease(t/d);cam(mix((.25,25.6,1.55),(0,26.3,1.62),e),mix((0,30,1.12),(0,30,1.2),e),27,shake=.012,t=t,f=5,focus=(0,30,1.4))
    return fr
def s_face(d):
    R=night('N');m=boss();c=Cup();A=[man(0,RED,7),man(2,RED,19),man(1,RED,20)];C=conf(40,y=(30.6,33))
    def fr(t):
        bounce(R,t,.18,2.4);y=mix(-24,24,ease(rng(t,.7,1.05)));y=mix(y,0,ease(rng(t,1.75,2.0)));m.at(0,30,0).pose('idle_relaxed',t,look=(y,0));c.by(m);m.feel('oh' if t<.7 else 'worry' if t<1.8 else 'shock' if not 2.15<t<2.25 else 'blink')
        for i,a in enumerate(A): dance(a,i,(-.85,.80,-.1)[i],(31.7,31.9,33.2)[i],(16,-14,0)[i],t)
        fall(C,t);e=ease(t/d);cam(mix((-.35,27.6,1.62),(.12,27.95,1.60),e),mix((0,30,1.42),(0,30,1.47),e),32,shake=.008,t=t,f=3.6)
    return fr
def s_board(d):
    sky('#33508f','#0a1330',.8);light('SUN',(-9,-12,16),(0,0,0),3.,'#fff3d6',angle=.05);light('SUN',(10,6,9),(0,0,0),.9,'#a9c6ff',shadow=False);pitch('pitch');B=scoreboard((0,0,4.6),'#d0141f','#a9afb8',((0,1,'90:00'),(0,1,'90:01')))
    def fr(t): B(0 if t<.55 else 1);q=ease(t/d);cam(mix((-2.4,-15.2,2.8),(-.6,-14.2,3.6),q),mix((0,0,4.3),(0,0,4.6),q),27,f=9,shake=.012,t=t)
    return fr
def s_seat(d):
    kib.FOG[0]=None;sky('#33508f','#0a1330',.75);light('SUN',(-6,-10,11),(0,0,0),2.9,'#fff6e6',angle=.05);light('SUN',(8,-4,6),(0,0,0),1.,'#a9c6ff',shadow=False);R=terrace(-9,9,1.7,8,crowd=('crowd_red_0','crowd_mixed_0','crowd_red_1','crowd_mixed_1'),z0=.75,c='#5d6675',each=15.);box((20,5,.1),mat('#8c929c',.9,key='tf'),(0,-.2,-.05));bl=mat('#8c1420',.5,key='seat');m=boss();N=[Man('toon-mgr2',skin='#8f5a3a',hair='#17110f',suit='#26345a'),Man('toon-mgr3',skin='#e0a97f',hair='#3a2418',suit='#4a3a30')]
    for x in(-1.5,-.75,0,.75,1.5): box((.56,.48,.08),bl,(x,.62,.43),bev=.02);box((.56,.07,.55),bl,(x,.88,.72),bev=.02);box((.08,.3,.4),mat('#59616c',.6,key='leg'),(x,.7,.2))
    def fr(t):
        bounce(R,t,.10,2.2);k=ease(rng(t,.15,.5));up=ease(rng(t,1.15,1.5));m.at(mix(0,-.12,up),.12,mix(0,-34,up)).pose('idle_relaxed',t,look=(mix(0,14,k) if t<1.15 else mix(14,-10,up),mix(0,11,k)*(1-up)));p=m.near('Spine01',(.10,-.36,.02));(m.reach('L',m.joint('LeftHand').lerp(p,k*(1-up)),(1,.2,-.8)));m.feel('think' if t<1.15 else 'smug')
        for i,n in enumerate(N): n.at((-.75,.75)[i],.62,0).pose('seated_idle',t+i,look=((-6,8)[i],2));n.feel(('stare','worry')[i])
        e=ease(t/d);cam(mix((.45,-3.5,1.55),(.1,-3.1,1.6),e),mix((0,.2,1.12),(0,.2,1.2),e),28,shake=.012,t=t,f=5,focus=(0,.1,1.4))
    return fr
def s_down(d):
    kib.FOG[0]=None;sky('#8a93a5','#59627a',.6);w=mat('#c9ccd2',.9,key='cw');st=mat('#8b9099',.8,key='stp');ed=mat('#ffd84a',.7,key='edg');m=boss()
    for i in range(16): box((2.4,.32,.18*(i+1)),st,(0,.3*i,.09*(i+1)));box((2.4,.04,.02),ed,(0,.3*i-.15,.18*(i+1)))
    for g in(-1,1): box((.1,12,7),w,(g*1.25,1.5,3.5));o=tube([(g*1.12,-.2,1.05),(g*1.12,4.6,1.05+.6*4.8)],.028,mat('#2f5f9e',.4,key='rail'))
    box((2.6,6,.1),mat('#7d828c',.6,key='cf'),(0,-3.1,-.05));box((2.5,.05,4),flat('#a9c4e6',.9),(0,5.2,5));light('AREA',(0,4.2,5.4),(0,1,1.4),60,'#dfeeff',1.6);light('AREA',(-.8,-1.6,3.0),(0,2.4,2.4),190,'#fff3dc',1.4)
    def fr(t): y=2.9-1.15*t;z=.18*(y/.3+1)-.03;m.at(0,y,0,z+.03*abs(math.sin(t*6))).pose('walk_formal',t*1.1,inplace=True,look=(0,6));m.feel('smug');cam((mix(.35,.05,t/d),mix(-2.4,-2.6,t/d),mix(1.75,1.55,t/d)),(0,y,z+1.10),28,shake=.012,t=t,f=5)
    return fr
def s_table(d):
    corridor(9,False);c=Cup();m=boss();light('AREA',(-.9,-1.6,2.6),(.6,.9,1.5),48,'#fff3dc',1.);box((1.3,.7,.06),mat('#6b3f22',.5,key='tbl'),(0,.0,.86),bev=.01);box((1.36,.76,.03),mat('#f4f4f2',.8,key='cloth'),(0,0,.90),bev=.01);[box((.08,.6,.86),mat('#6b3f22',.5,key='tbl'),(q*.55,0,.43)) for q in(-1,1)];light('AREA',(-1.1,-1.5,2.3),(0,0,1.2),20,'#ffffff',.8)
    def fr(t):
        c.o.location=(0,0,.915);c.o.scale=(1.05,)*3;c.o.rotation_euler=(0,0,mix(-.35,.30,ease(t/d)));m.at(mix(1.0,.80,ease(t/.9)),mix(2.0,.80,ease(t/.9)),-32).pose('walk_formal' if t<.75 else 'idle_relaxed',t,inplace=True,look=(0,mix(0,20,ease(rng(t,.8,1.1)))));m.feel('happy' if t<1.2 else 'grin');e=ease(t/d);cam(mix((-.75,-2.9,1.66),(-.35,-2.5,1.64),e),mix((.20,.1,1.30),(.23,.1,1.34),e),28,shake=.008,t=t,f=6,focus=(0,0,1.25))
    return fr
def s_wrong(d):
    corridor(9,False);c=Cup();x=cross(.24);light('AREA',(-1.1,-1.5,2.3),(0,0,1.2),20,'#ffffff',.8);box((1.36,.76,.03),mat('#f4f4f2',.8,key='cloth'),(0,0,.90),bev=.01)
    def fr(t): c.o.location=(0,0,.915);c.o.rotation_euler=(0,0,.25);x.location=(.33,-.30,1.52);pop(x,t,.28);e=ease(t/d);cam(mix((.40,-1.75,1.42),(.32,-1.5,1.40),e),mix((.22,0,1.28),(.24,0,1.29),e),33,shake=.006,t=t,f=4,focus=(.28,0,1.3))
    return fr
def s_gone(d):
    corridor(14,True);light('AREA',(-.8,-.4,2.5),(0,2.8,1.4),120,'#fff3dc',1.2);m=boss();c=Cup()
    def fr(t): y=3.2-1.0*t;m.at(0,y,0).pose('walk_formal',t,inplace=True,look=(0,0));c.by(m);m.feel('smug' if t<.6 else 'happy');cam((mix(.4,.15,t/d),y-3.1,1.5),(0,y,1.22),27,shake=.012,t=t,f=4)
    return fr
def strike(d,c,h,x,side,front):
    R=night('S' if front else 'N');goal(52.5,1,back=False);n=SoftNet();m=man(1 if front else 5,RED,10 if front else 20);k=Man('toon-p6',skin='#e6b48e',hair='#e0bd72',**KG);g=man(3,GRY,4);b=Ball('ball_classic');h=Vector(h);X=Vector((x,47.6,.11));hit=c+.22
    def fr(t):
        bounce(R,t,.06 if t<hit else .2,1.6 if t<hit else 2.4);m.at(x-.02,47.6-2.25,180).pose('mocap_kick_l',1.40+(t-c),loop=False);m.feel('shout');w=t-hit;g.at(x+(-1.25 if front else 1.15),46.9,180).pose('ready_shuffle',t);g.feel('shock')
        p=X if t<c else X.lerp(h,rng(t,c,hit)) if w<0 else Vector((h.x,h.y,max(.11,h.z-1.8*max(0,w-.12)**2)));kk=0 if w<0 else .6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);n.at(h.x,p.z if w>0 else 1.,kk);b.at((p.x,p.y+max(0,kk*.9-.05),p.z),(1,.15,0,min(t,hit)*16));k.at(side*.55,51.4,0).pose('dive_left' if side<0 else 'dive_right',.25+max(0,t-c+.1)*.95,loop=False,inplace=True);k.feel('shock')
        q=ease(t/d)
        if front: cam(mix((.75,56.5,1.35),(.50,56.3,1.4),q),mix((x+.05,48,1.0),(x+.05,49,1.05),q),24,shake=.012+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=7,focus=(x,48.5,1.2))
        else: cam(mix((x-1.15,42.0,1.65),(x-.85,42.5,1.7),q),mix((x+.05,48,1.1),(h.x*.4,50.5,1.15),q),27,shake=.015+(.03*math.exp(-w*4) if w>0 else 0),t=t*1.5,f=7,focus=(x,46,1.1))
    return fr
def s_one(d): return strike(d,.12,(-1.8,54.3,.7),-.1,1,False)
def s_two(d): light('SUN',(5,10,9),(0,0,0),2.6,'#fff6e6',shadow=False);return strike(d,.24,(.80,54.3,.95),.35,-1,True)
def s_out(d):
    corridor(10,False)
    for o in list(D.objects):
        if o.type=='MESH' and abs(o.location.y-7)<.02 and o.dimensions.z>2.5: D.objects.remove(o)
    pitch('pitch').location=(0,60,-.02);R=terrace(-22,22,34,9,crowd=('crowd_red_0','crowd_mixed_0','crowd_red_1'),z0=1.1,c='#5d6675',each=15.);light('SUN',(6,30,20),(0,20,0),2.2,'#fff6e6',shadow=False);sky('#33508f','#0a1330',.9);light('SUN',(-4,-9,10),(0,0,0),2.0,'#fff6e6',shadow=False);m=boss();c=Cup()
    def fr(t): bounce(R,t,.2,2.4);y=4.2+1.15*t;m.at(0,y,180).pose('walk_formal',t,inplace=True);c.by(m);cam((mix(-.55,-.3,t/d),y-3.3,1.55),(0,y+1,1.30),27,shake=.014,t=t,f=5,focus=(0,y,1.3))
    return fr
def s_puzzle(d):
    R=night('N');m=boss();c=Cup();G=[man(3,GRY,10)];A=[man(0,RED,7)]
    def fr(t):
        bounce(R,t,.16,2.4);y=26*math.sin(min(t,1.5)*4.2)*(1 if t<1.5 else 0) if t<1.5 else 0;m.at(0,30,0).pose('idle_relaxed',t,look=(y,0),lean=2);c.by(m);m.feel('look_l' if y>12 else 'look_r' if y<-12 else 'think' if t<1.45 else 'worry');cry(G[0],0,.82,31.1,-20,t);dance(A[0],0,-.84,31.1,20,t);e=ease(t/d);cam(mix((.1,26.9,1.58),(0,27.3,1.60),e),mix((0,30,1.36),(0,30,1.42),e),30,shake=.008,t=t,f=5)
    return fr
def s_cry(d):
    R=night('N',('crowd_mixed_0','crowd_mixed_1'));G=[man(i,GRY,n) for i,n in((3,10),(5,11),(1,4))];W_=[drops() for _ in G]
    def fr(t):
        bounce(R,t,.02)
        for i,g in enumerate(G): cry(g,i,(-.62,.02,.66)[i],(30.2,29.7,30.3)[i],(12,0,-14)[i],t);weep(W_[i],g,t+i*.3)
        e=ease(t/d);cam(mix((-.35,26.0,1.35),(.1,26.4,1.40),e),mix((0,30,1.18),(0,30,1.24),e),29,shake=.008,t=t,f=6)
    return fr
def s_dance(d):
    R=night('N');A=[man(0,RED,7),man(2,RED,19),man(1,RED,20)];m=boss();C=conf(60,y=(28,33))
    def fr(t):
        bounce(R,t,.2,2.4)
        for i,a in enumerate(A): dance(a,i,(-.78,.0,.78)[i],(30.1,29.6,30.2)[i],(12,0,-12)[i],t)
        m.at(.42,31.5,0).pose('idle_relaxed',t,look=(18*math.sin(t*4),0));m.feel('worry');fall(C,t);e=ease(t/d);cam(mix((.4,25.5,1.15),(-.1,26.0,1.35),e),mix((0,30,1.18),(0,30,1.25),e),27,shake=.014,t=t,f=6)
    return fr
def s_end(d):
    R=night('N');a=man(5,RED,1);m=boss();c=Cup();b=man(2,RED,19);C=conf(60,y=(28,33))
    def fr(t):
        bounce(R,t,.2,2.4);c.tie(1);k=ease(rng(t,.0,.45));a.at(.36,30,-6,.05*abs(math.sin(t*6))).pose('idle_relaxed',t,look=(0,-4));c.by(a,mix(-.02,.10,k));a.feel('laugh' if t>.8 else 'grin');m.at(-.52,30.25,14).pose('applause',t,look=(10,0));m.feel('oh' if t<.5 else 'smug' if t<.9 else 'happy');dance(b,0,-.02,32.0,0,t);fall(C,t);e=ease(t/d);cam(mix((.2,26.0,1.45),(-.05,26.4,1.45),e),mix((0,30,1.22),(0,30,1.18),e),30,shake=.010,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#eef1f7','#c9d3e6',.6);cyc('#d11a26');light('AREA',(-2.2,-2.8,3.4),(0,0,1.4),210,'#fff4e2',1.8);light('AREA',(2.6,1.2,2.6),(0,0,1.4),170,'#ffe0e0',1.4,shadow=False);m=boss();c=Cup();m.at(0,0,0).pose('idle_relaxed',.3,look=(0,0));c.by(m);m.feel('shock');cam((.05,-2.8,1.62),(0,0,1.60),35,f=6,focus=(0,-.15,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l7']['e']+1.35
    C=[('stop',s_stop,0),('face',s_face,w('l1','And')-.06),('board',s_board,s('l2')-.08),('seat',s_seat,w('l2','and')-.05),('down',s_down,s('l3')-.08),('table',s_table,w('l3','and')-.06),('wrong',s_wrong,w('l3','In')-.08),('gone',s_gone,s('l4')-.08),('one',s_one,w('l4','they')-.06),('two',s_two,s('l5')-.08),('out',s_out,s('l6')-.08),('puzzle',s_puzzle,w('l6','and')-.05),('cry',s_cry,s('l7')-.08),('dance',s_dance,w('l7','And')-.08),('end',s_end,w('l7','dancing')+.55)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
