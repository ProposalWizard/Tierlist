# t01 · moving test for the cartoon show: the boss who is "not nice". Big heads, mouths driven by the voice (mouth.json), one pub. Not an episode.
from sets import *
from t00_cast import pub,glass,big,SU
MO=json.load(open(kib.W+'/T01/mouth.json'))
def mouth(T0,t,rest,open_=('talk','talk2','shout')):
    """the face for this moment: his mood when he is quiet, a mouth shape when he is loud"""
    k=int((T0+t)*24);v=MO[k] if k<len(MO) else 0
    return rest if v<.16 else open_[0] if v<.5 else open_[1] if v<.95 else open_[2 if len(open_)>2 else 1]
def boss(): return Man('toon-mgr',skin='#dfa983',hair='#2a1a12',**SU)
def apron():
    ap=mat('#f2efe6',.9,key='apr');r=mat('#c8142b',.8,key='apt');return under([box((.36,.02,.50),ap,(0,0,0),bev=.02)]+[words3d(w,.105,r,(0,-.016,z),depth=.004) for w,z in(('I AM',.14),('NOT',.03),('NICE',-.08))])
def behind():
    pub();box((1.6,.7,.42),mat('#33241a',.8,key='stp'),(0,1.45,.21));m=boss();A=apron()
    for i in range(3): glass(1).location=(-1.3+i*.17,.62,1.215)
    def put(t,look=(2,-7),clip='idle_relaxed',**k): m.at(-.02,1.30,0,.42).pose(clip,t*.7,look=look,**k);A.location=m.near('Spine01',(0,-.165,-.06));A.rotation_euler=(math.radians(-4),0,0);return m
    return m,put
T0={}
def s_people(d):
    m,put=behind();g=glass();k=box((.17,.10,.13),mat('#c8142b',.9,key='clo'),(0,0,0),bev=.04)
    def fr(t):
        put(t,look=(6*math.sin(t*1.3),-6));c=m.near('Spine01',(-.30,-.34,.20));g.location=c;g.rotation_euler=(.25,.1,0);k.location=c+Vector((-.05+.025*math.sin(t*11),-.02,.05+.015*math.cos(t*11)));m.reach('L',c+Vector((.10,.05,-.04)),(1,.3,-1));m.reach('R',c+Vector((-.13+.02*math.sin(t*11),.03,.03)),(-1,.3,-1));m.feel(mouth(0,t,'happy' if t<2.2 else 'flat'));big(m,2.25);q=ease(t/d);cam(mix((.35,-3.0,1.80),(.10,-2.6,1.88),q),(0,1.2,1.86),29,shake=.01,t=t,f=7)
    return fr
def s_not(d):
    m,put=behind();b=T0['not']
    def fr(t):
        put(t,look=(16*math.sin(t*13)*max(0,1-t/.7),-4),lean=7*ease(rng(t,.9,1.3)));[m.reach(s,Vector((q*.42,.62,1.20)),(q,.3,.2)) for s,q in(('L',1),('R',-1))];m.feel(mouth(b,t,'stare','angry talk shout'.split()));big(m,2.25);q=ease(t/d);cam(mix((.0,-1.75,1.98),(.0,-1.15,2.02),q),mix((0,1.1,2.02),(0,1.05,2.05),q),29,shake=.008,t=t,f=5)
    return fr
def lady():
    m=Man('toon-p2',skin='#f0cdb4',hair='#d9dbe2',bald='clean',shirt='#8d6fb5',trim='#ffffff',shorts='#6a4f8f',legs='#6a4f8f',socks='#6a4f8f',boots='#3a2a3f',long=True,chest=None);h=mat('#dfe2ea',.9,key='ghr');O=[]
    # soft grey curls and a bun, small round glasses, a long skirt
    H=[sph(r,h,p,seg=10) for r,p in((.115,(0,.03,.22)),(.075,(.085,.0,.17)),(.075,(-.085,.0,.17)),(.07,(.11,.05,.10)),(.07,(-.11,.05,.10)),(.09,(0,.10,.13)),(.065,(.045,-.075,.215)),(.065,(-.045,-.075,.215)),(.07,(0,.13,.24)))];gl=mat('#c9a227',.3,metal=.6,key='gls');H+=[tube([(q*.042+math.cos(u/16*6.2832)*.032,-.132,.062+math.sin(u/16*6.2832)*.029) for u in range(16)],.004,gl,True) for q in(-1,1)]
    sk=cyl(.27,.62,mat('#6a4f8f',.9,key='skt'),(0,0,0),r2=.15,seg=20);m.H=under(H);m.sk=sk;return m
def dress(m,k):
    big(m,k);p=m.arm.pose.bones['Head'];bpy.context.view_layer.update();a=m.joint('Head')
    m.on(m.H,'Head',(0,0,0));m.H.scale=(k,k,k)
    m.sk.location=m.near('Hips',(0,0,-.24));return m
def bag(c): 
    b=mat(c,.85,key='bag'+c);return under([box((.30,.17,.34),b,(0,0,-.30),bev=.02),tube([(-.08,0,-.13),(-.06,0,-.02),(.06,0,-.02),(.08,0,-.13)],.010,mat('#5a4632',.9,key='bhd')),box((.10,.10,.20),mat('#5fa347',.8,key='leek'),(.05,0,-.08),(0,14,0),bev=.03),sph(.06,mat('#d8402c',.5,key='tomt'),(-.07,0,-.10),seg=10)])
def street():
    kib.FOG[0]=None;sky('#d3ecff','#5fb0ee',.9);light('SUN',(-6,-11,13),(0,0,0),3.0,'#fff1d6',angle=.05);light('SUN',(8,-6,8),(0,0,0),.6,'#cfe2ff',shadow=False);plane(60,60,mat('#9aa3ad',.95,key='pav'));box((40,3.4,.02),mat('#5a616b',.95,key='rd'),(0,-3.0,.0));plane(16,5,mat(tex=tx('bricks'),uvscale=(4,1.3),rough=.9,key='brk'),(0,2.45,2.5),(90,0,0))
    for x in(-6,-3,0,3,6): box((1.24,.10,1.44),mat('#f4f6f8',.6,key='wfr'),(x+1.5,2.42,2.7),bev=.02);box((1.04,.06,1.24),mat('#5c86a8',.12,spec=.9,key='win'),(x+1.5,2.36,2.7));box((.05,.05,1.24),mat('#f4f6f8',.6,key='wfr'),(x+1.5,2.33,2.7));box((1.04,.05,.05),mat('#f4f6f8',.6,key='wfr'),(x+1.5,2.33,2.7));box((.95,.08,2.05),mat(('#2f6f4f','#c2453c','#2b5fae')[int(x+6)%3],.6,key='dr%d'%(int(x+6)%3)),(x,2.42,1.02),bev=.02)
def s_lady(d):
    street();m=boss();o=lady();B=[bag('#e9dcc3'),bag('#cfe0ea')];b=T0['lady']
    def fr(t):
        m.at(-.62,.9,-14).pose('idle_relaxed',t*.5,look=(24*ease(rng(t,.6,1.6))-6,0));m.reach('L',m.near('Spine01',(-.12,-.23,.035)),(1,-.25,-1.));m.reach('R',m.near('Spine01',(.12,-.29,.005)),(-1,-.25,-1.));m.feel(mouth(b,t,'stare','angry talk'.split()));big(m,2.25)
        o.at(mix(1.5,.62,t/d),.15,-52).pose('slump_walk',t*.75,inplace=True,look=(-10,0));o.feel('worry');dress(o,1.75)
        for q,g,s in((1,B[0],'LeftHand'),(-1,B[1],'RightHand')): g.location=o.joint(s)+Vector((0,0,-.02));g.rotation_euler=(0,.12*math.sin(t*5+q),math.radians(-52))
        q=ease(t/d);cam(mix((.1,-4.5,1.55),(.02,-4.0,1.5),q),(.05,.6,1.28),29,shake=.012,t=t,f=6)
    return fr
def s_carry(d):
    street();m=boss();o=lady();C=['#e9dcc3','#cfe0ea','#f1c9a0','#c9e2c0','#ead7f0','#f2e2a8'];B=[bag(c) for c in C];b=T0['carry']
    def fr(t):
        y=.4-t*.55;m.at(-.42,y,4).pose('walk',t*.9,look=(4,2),inplace=True);[m.reach(s,m.near('Spine01',(q*.36,-.30,.02+.02*math.sin(t*8))),(q,.4,-.6)) for s,q in(('L',1),('R',-1))];m.feel(mouth(b,t,'stare','angry talk'.split()));big(m,2.25)
        for i,g in enumerate(B): s=('LeftHand','RightHand')[i%2];p=m.joint(s)+Vector(((1 if i%2==0 else -1)*(.0+.13*(i//2)),-.02+.10*(i//2),.02-.02*(i//2)));g.location=p;g.rotation_euler=(.10*math.sin(t*7+i),.10*math.cos(t*6+i),i*.5)
        o.at(.72,y-.35,8).pose('walk',t*.9+.4,inplace=True,look=(-14,0));o.feel('laugh' if t>.9 else 'happy');dress(o,1.75);cam((.15,y-4.6,1.5),(.08,y,1.25),29,shake=.016,t=t,f=6)
    return fr
def s_smile(d):
    m,put=behind();b=T0['smile']
    def fr(t):
        tw=max(0,math.sin((t-.95)*9)) if .95<t<1.5 else 0;put(t,look=(3*math.sin(t*2),-5));m.feel(mouth(b,t,'smug' if tw>.4 else 'flat' if t<1.6 else 'stare'));big(m,2.25);q=ease(t/d);cam(mix((.25,-.62,2.00),(.02,-.40,2.02),q),(0,1.1,2.02),29,shake=.006,t=t,f=4)
    return fr
def s_biscuit(d):
    m,put=behind();b=T0['bis'];pl=mat('#f4f6fa',.25,key='plt');bc=mat('#d9a45a',.8,key='bct');ch=mat('#6b3d1e',.6,key='bch');O=[cyl(.19,.02,pl,(0,0,0),seg=28)]
    for i in range(7): a=i*.9;x,y=math.cos(a)*.10*(i>0),math.sin(a)*.10*(i>0);O+=[cyl(.058,.022,bc,(x,y,.022+.012*(i%2)),seg=18)]+[sph(.009,ch,(x+.02*math.cos(j*2.1),y+.02*math.sin(j*2.1),.036+.012*(i%2)),seg=6) for j in range(3)]
    P=under(O)
    def fr(t):
        j=out(rng(t,.0,.35));put(t,look=(0,-6),lean=5*j);p=Vector((.02,mix(.80,.36,j),mix(1.35,1.50,j)));P.location=p;P.rotation_euler=(math.radians(20),0,.2*math.sin(t*2));[m.reach(s,p+Vector((q*.17,.06,-.02)),(q,.3,-1)) for s,q in(('L',1),('R',-1))];m.feel(mouth(b,t,'grin','happy laugh'.split()));big(m,2.25);q=ease(t/d);cam(mix((.0,-2.2,1.96),(.0,-2.0,1.96),q),(0,1.1,1.90),29,shake=.008,t=t,f=7)
    return fr
def cover(): behind()[1](0);cam((0,-2.6,1.88),(0,1.2,1.86),29)
def shots(T,word):
    for k,dt in(('not',-.12),('lady',-.12),('carry',-.10),('smile',-.12),('bis',-.55)): T0[k]=T[k]['s']+dt
    C=[('people',s_people,0),('not',s_not,T0['not']),('lady',s_lady,T0['lady']),('carry',s_carry,T0['carry']),('smile',s_smile,T0['smile']),('biscuit',s_biscuit,T0['bis'])];end=T['bis']['e']+1.0
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
