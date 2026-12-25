# t00 · the cartoon show's cast tests: big heads on small bodies, one joke each. Not an episode.
from sets import *
def big(m,k=1.5):
    """bobble head: the head bone is scaled, so everything he does still works"""
    m.arm.pose.bones['Head'].scale=(k,k,k);return m
SU=dict(suit='#15171d',shirt='#0c0d11',trim='#0c0d11',shorts='#15171d',socks='#15171d',boots='#0c0d11',chest=None)
def room(c='#2b7fd0'):
    kib.FOG[0]=None;sky('#bfe2ff','#2a6cb8',.8);cyc(c);light('AREA',(-3.2,-4,4.4),(0,0,1.2),420,'#fff2de',2.4);light('AREA',(3.6,-1.2,3.2),(0,0,1.2),220,'#cfe4ff',1.8,shadow=False)
C_=[('toon-p2','#dfa983','#2a1a12',{}),('toon-p5','#dfa983','#2a1a12',{}),('toon-p6','#dfa983','#2a1a12',{}),('toon-mgr2','#dfa983','#2a1a12',{}),('toon-mgr3','#dfa983','#2a1a12',{}),('toon-mgr','#dfa983','#3a2418',{})]
def s_boss(d):
    room();M=[Man(b,skin=s,hair=h,**{**SU,**k}) for b,s,h,k in C_]
    def fr(t):
        for i,m in enumerate(M): m.at(-3.1+i*1.24,0,0).pose('idle',t+i);m.feel(('smug','angry','flat','think','stare','happy')[i]);big(m,1.55)
        cam((0,-7.6,1.55),(0,0,1.25),33,t=t,f=8)
    return fr
def s_size(d):
    room('#3a8a4a');M=[Man('toon-mgr',skin='#dfa983',hair='#2a1a12',**SU),Man('toon-mgr2',skin='#dfa983',hair='#2a1a12',**SU),Man('toon-mgr3',skin='#dfa983',hair='#2a1a12',**SU)]
    def fr(t):
        for i,m in enumerate(M): m.at(-1.55+i*1.55,0,(8,0,-8)[i]).pose('idle',t+i);m.feel(('smug','angry','talk')[i]);big(m,(1.7,2.0,2.3)[i])
        cam((0,-5.2,1.6),(0,0,1.32),36,t=t,f=8)
    return fr
def pub(sign=True):
    """The Gaffers' Arms: the one set every episode comes back to"""
    import random;rd=random.Random(4);kib.FOG[0]=None;sky('#4a3526',strength=.45);wd=mat(tex=tx('wood'),uvscale=(3,1),rough=.55,key='pw');dk=mat('#4a2a18',.5,key='pdk');gr=mat('#1f4d3a',.85,key='pgr');br=mat('#d9a441',.25,metal=.7,key='pbr')
    plane(12,12,mat(tex=tx('wood'),uvscale=(5,5),rough=.6,key='pf'),(0,0,0));box((9,.2,1.5),wd,(0,2.6,.75));box((9,.12,.10),dk,(0,2.5,1.52));box((9,.2,4),gr,(0,2.7,3.4))
    for z in(1.95,2.55): box((4.6,.34,.05),dk,(0,2.42,z))
    CB=['#2c7a3f','#7a3b16','#c9a227','#8c1f2f','#e8e2cf','#1f5fa8']
    for z in(1.98,2.58):
        x=-2.1
        while x<2.1:
            h=rd.uniform(.26,.40);r=rd.uniform(.045,.062);c=mat(rd.choice(CB),.15,spec=.8,key='pb%d'%rd.randrange(6));cyl(r,h,c,(x,2.42,z+h/2));cyl(r*.42,.13,c,(x,2.42,z+h+.06));x+=rd.uniform(.15,.24)
    box((4.4,.62,1.06),wd,(0,.72,.53),bev=.02);box((4.7,.80,.08),dk,(0,.70,1.10),bev=.02);tube([(-2.2,.36,.30),(2.2,.36,.30)],.03,br)
    for i,c in enumerate(('#c8142b','#6cabdd','#ffffff')):
        x=.95+i*.24;cyl(.035,.30,br,(x,.62,1.28));cyl(.028,.16,br,(x,.54,1.40),(90,0,0));cyl(.032,.24,mat(c,.35,key='ptap%d'%i),(x,.62,1.55),r2=.045);sph(.045,br,(x,.62,1.69),seg=10)
    if sign:
        box((2.5,.08,.56),mat('#12281f',.6,key='psg'),(0,2.36,3.42),bev=.03);box((2.62,.05,.68),br,(0,2.40,3.42),bev=.03);words3d("THE GAFFERS' ARMS",.30,flat('#ffd884',1.),(0,2.30,3.42),depth=0)
    for x in(-1.25,1.25): cyl(.24,.20,mat('#a8322a',.4,key='pshd'),(x,1.2,2.95),r2=.07);sph(.085,flat('#fff0c8',2.4),(x,1.2,2.84));cyl(.008,1.2,mat('#222222',.6,key='pwr'),(x,1.2,3.6))
    light('AREA',(-1.4,-2.6,2.9),(0,1.2,1.7),250,'#ffe3bd',2.2);light('AREA',(2.2,-3.0,1.9),(0,1.2,1.8),150,'#ffeedd',2.4,shadow=False);light('AREA',(0,.6,3.7),(0,1.6,1.2),90,'#ffcf96',1.6,shadow=False);light('AREA',(2.6,1.6,3.0),(0,1.2,1.4),120,'#ffb870',1.0,shadow=False)
def glass(full=.0):
    g=[cyl(.040,.15,mat('#dff2ff',.05,spec=1.,alpha=.35,key='pgl'),(0,0,0),r2=.052)]
    if full: g+=[cyl(.037,.11,mat('#d98a1c',.2,key='pal'),(0,0,-.012),r2=.047),cyl(.049,.025,mat('#fff6e0',.7,key='pfm'),(0,0,.055))]
    return under(g)
AP=mat
def s_bar(d):
    pub();box((1.6,.7,.42),mat('#33241a',.8,key='stp'),(0,1.45,.21));m=Man('toon-mgr',skin='#dfa983',hair='#2a1a12',**SU);g=glass();ap=mat('#f2efe6',.9,key='apr');cl=mat('#c8142b',.9,key='clo');A=under([box((.36,.02,.50),ap,(0,0,0),bev=.02),words3d('I AM',.105,mat('#c8142b',.8,key='apt'),(0,-.016,.14),depth=.004),words3d('NOT',.105,mat('#c8142b',.8,key='apt'),(0,-.016,.03),depth=.004),words3d('NICE',.105,mat('#c8142b',.8,key='apt'),(0,-.016,-.08),depth=.004)]);k=box((.17,.10,.13),cl,(0,0,0),bev=.04);G=[glass(1) for _ in range(3)]
    def fr(t):
        m.at(-.02,1.30,0,.42).pose('idle_relaxed',t*.6,look=(2,-7));m.feel('stare' if t<1 else 'smug');A.location=m.near('Spine01',(0,-.165,-.06));A.rotation_euler=(math.radians(-4),0,0)
        c=m.near('Spine01',(-.30,-.34,.20));g.location=c;g.rotation_euler=(.25,.1,0);k.location=c+Vector((-.05+.02*math.sin(t*9),-.02,.05));m.reach('L',c+Vector((.10,.05,-.04)),(1,.3,-1));m.reach('R',c+Vector((-.13,.03,.03)),(-1,.3,-1));big(m,2.25)
        for i,o in enumerate(G): o.location=(-1.3+i*.17,.62,1.215)
        cam((.12,-2.75,1.86),(0,1.2,1.90),29,shake=.01,t=t,f=7)
    return fr
def cover(): room();cam((0,-5,1.5),(0,0,1.3),35)
def shots(T,word): return [('boss',s_boss,0,2),('size',s_size,2,4),('bar',s_bar,4,6)]
