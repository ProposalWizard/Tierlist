# 013 · Three yellow cards for one man (World Cup, June 2006, 2-2).
from sets import *
import subprocess
RED_='#d8141f'
CHK=dict(skin='#e3ab88',hair='#2a1c15',shirt=RED_,trim='#1b3f9c',shorts='#f4f4f2',socks='#1b3f9c',boots='#17181b',ink='#12307f',pattern='stripes:.105',second='#ffffff',chest=None,number=3)
GLD=dict(shirt='#ffbe14',trim='#0e6b3b',shorts='#0e6b3b',socks='#ffbe14',boots='#17181b',ink='#0e6b3b',chest=None)
REF=dict(skin='#eab594',hair='#5d5049',shirt='#17191e',trim='#ffe01a',shorts='#17191e',socks='#17191e',boots='#17181b',pattern='yoke:.15',second='#ffe01a',sleeves='#ffe01a',chest=None)
PY='''
import sys,os,cv2,numpy as np
a,b,o=sys.argv[1:4];im=cv2.imread(a).astype(np.float32);p=np.load(b)["p"];y=p[...,1];x=p[...,0]
R,G,B=im[...,2],im[...,1],im[...,0];mx=im.max(-1)+1e-3;mn=im.min(-1);red=(G/mx<.42)&(R>=mx-1)&(R>70);wh=(mn/mx>.86)&(R>110)
row=np.floor((y-.9)/.105)%2==1;k=row&(y>.9)&(y<1.475)&(abs(x)<.62);c=np.array([31,20,216],np.float32);q=im.copy()
s=k&red;q[s]=np.clip(R[s]/216,.5,1.05)[:,None]*np.array([250,250,250]);s=k&wh;q[s]=(R[s]/255)[:,None]*c
t=o+str(os.getpid())+".png";cv2.imwrite(t,np.clip(q,0,255).astype(np.uint8),[1,1]);os.replace(t,o)
'''
def checked(p,body):
    """turn a red and white striped shirt into checks"""
    if p.endswith('tiles.png'): return p
    o=p[:-4]+'_ck3.png'
    if not os.path.exists(o):
        r=subprocess.run(['/usr/local/bin/python3' if os.path.exists('/usr/local/bin/python3') else 'python3','-c',PY,p,kib.CH+body+'.pos2048.npz',o],capture_output=True,text=True,env={**os.environ,'PYTHONPATH':'','PYTHONHOME':''})
        if r.returncode: raise RuntimeError(r.stderr[-600:])
    return o
class Chk(Man):
    def __init__(s,body='toon-p5',scale=1.05,**k): super().__init__(body,scale,**{**CHK,**k});s.done=set();s.feel(None)
    def feel(s,f):
        super().feel(f);i=s.mat.node_tree.nodes['TEX'];p=bpy.path.abspath(i.image.filepath);i.image=D.images.load(checked(p,s.body),check_existing=True) if not p.endswith('_ck3.png') else i.image;return s
G_=[('toon-p6','#d9a07c','#3a2517'),('toon-p2','#e8b592','#b98a4a'),('toon-p3','#d8a17e','#2a1c15'),('toon-p1','#c98f6a','#1f1510')]
def gold(i,n): b,s,h=G_[i];return Man(b,skin=s,hair=h,**GLD,number=n)
def ref(): return Man('toon-p2',**REF)
def ground(st='N',at=(0,40,1.4),lampy=True):
    sky('#bfe0ff','#2a62c9',.85);light('SUN',(-8,-12,14),(0,0,0),2.9,'#fff1d8',angle=.05);light('SUN',(9,8,8),(0,0,0),1.1,'#b7d2ff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=9,crowd=('crowd_red_0','crowd_yellow_0','crowd_red_1','crowd_yellow_1'),board='#b3121c',roof=True)
    return R
def yc(c='#ffe100',s=1.,g=1.25): flat(c,g).shadow_method='NONE';o=under([box((.21*s,.014,.29*s),flat(c,g),(0,0,0),bev=.004)]);o['h']=.145*s;return o
def raise_(m,c,k=1.,side='R',rz=0,out_=.30,h=.60,tilt=6):
    """his arm goes up with the card, k 0..1"""
    g=-1 if side=='R' else 1;n='RightHand' if side=='R' else 'LeftHand';up=m.near('Spine01',(g*out_,-.16,h));lo=m.near('Spine01',(g*.24,-.26,-.18));m.reach(side,lo.lerp(up,k),(g*1.,-.1,-.5));p=m.joint(n);c.location=p+Vector((0,-.05,.07+c['h']*max(.2,k)));c.rotation_euler=(0,math.radians(tilt),math.radians(rz))
def num(n,size,loc,rz=0): return title3d(n,size,loc,'#ffffff','#c0121c',.16,(90,0,rz))
def book(big=1.):
    bk=D.objects.new('bk',None);kib.S.collection.objects.link(bk);cv=mat('#1d2b57',.6,key='cov');pg=mat('#fbf6e6',.8,key='pag');[box((.13,.014,.19),cv,(q*.066,.005,0),(0,0,q*-12),parent=bk) for q in(-1,1)];[box((.12,.02,.175),pg,(q*.064,-.010,0),(0,0,q*-12),parent=bk) for q in(-1,1)];return bk
def point(m,side,T,k=1.):
    g=-1 if side=='R' else 1;n='RightHand' if side=='R' else 'LeftHand';m.reach(side,m.joint(n).lerp(Vector(T),k),(g*.6,0,-1))
# ---------------------------------------------------------------- the shots
def s_one(d):
    R=ground('N');r=ref();a=Chk();c=yc(s=1.5);N=num('1',1.05,(.52,40.9,2.62))
    def fr(t):
        bounce(R,t,.08);r.at(-.36,40,14).pose('idle',t,look=(14,4),curl=.8);raise_(r,c,ease(rng(t,-.25,.14)),out_=.34,h=.80,rz=6);r.feel('shout' if t<1.0 else 'stare');a.at(.50,40.25,-22).pose('idle',t+1,look=(-24,-10));a.feel('shock' if t<1.2 else 'oh');h=ease(rng(t,.35,.65));[a.reach(sd,a.joint(n).lerp(a.near('Spine01',(g*.40,-.30,-.02)),h),(g*1.,.2,-.8)) for sd,n,g in(('L','LeftHand',1),('R','RightHand',-1))];pop(N,t,.76);q=ease(t/d);cam(mix((.25,36.3,1.45),(.05,36.75,1.55),q),mix((0,40,1.62),(0,40,1.66),q),27,shake=.015,t=t,f=5)
    return fr
def s_two(d):
    R=ground('N');r=ref();a=Chk();c=yc(s=1.6);N=num('2',1.05,(.55,41.6,3.0))
    def fr(t):
        bounce(R,t,.08);r.at(-.22,40.6,6).pose('idle',t+.7,look=(8,6),curl=.8);raise_(r,c,ease(rng(t,.05,.30)),out_=.34,h=.80,rz=2);r.feel('angry');a.at(.62,39.15,168).pose('idle',t,look=(14,0));h=ease(rng(t,.45,.7));[a.reach(sd,a.joint(n).lerp(a.near('Spine01',(g*.42,-.26,.02)),h),(g*1.,.2,-.8)) for sd,n,g in(('L','LeftHand',1),('R','RightHand',-1))];pop(N,t,.60);q=ease(t/d);cam(mix((.55,36.0,1.2),(.25,36.2,1.35),q),mix((.10,40,1.62),(.10,40,1.66),q),27,shake=.018,t=t,f=6,focus=(-.2,40.4,1.6))
    return fr
def s_forgot(d):
    R=ground('N');a=Chk();r=ref();g=gold(0,8)
    def fr(t):
        bounce(R,t,.06);w=t/d;yaw=mix(mix(0,52,ease(rng(t,.1,.4))),-50,ease(rng(t,.75,1.05)));yaw=mix(yaw,0,ease(rng(t,1.35,1.6)));a.at(.10,40,0).pose('idle',t,look=(yaw,0));k=ease(rng(t,1.3,1.55));a.reach('R',a.joint('RightHand').lerp(a.near('Spine01',(-.05,-.24,.08)),k),(-1,-.1,-.6));a.feel('look_l' if t<.7 else 'look_r' if t<1.3 else 'oh');r.at(-.95-.2*w,42.6+t*.9,172).pose('walk',t);g.at(1.35,44,-20).pose('idle',t,look=(-20,0));g.feel('shock');q=ease(t/d);cam(mix((.35,37.3,1.55),(.12,37.75,1.62),q),mix((0,40,1.40),(.02,40,1.46),q),28,shake=.012,t=t,f=4)
    return fr
def s_world(d):
    R=ground('N');goal(52.5,1);lamps();T_=title3d('WORLD',5.2,(0,38,9.6),'#ffffff','#c0121c',.5);U=title3d('CUP',5.6,(0,37.6,4.7),'#ffe14a','#8a5a00',.6);r=ref();a=Chk();r.at(-1.1,27,0);a.at(1.1,27,0)
    def fr(t):
        bounce(R,t,.35,2.2);r.at(-2.05,24,10).pose('idle',t);a.at(-.55,24,-10).pose('idle',t+1);T_.scale=U.scale=(1,1,1);q=ease(t/d);cam(mix((-2.6,14.5,1.5),(-1.2,16.5,2.6),q),mix((0,38,5.6),(0,38,5.8),q),27,shake=.02,t=t,f=9)
    return fr
def s_shout(d):
    R=ground('N');A=[gold(0,8),gold(1,10),gold(3,5)]
    def fr(t):
        bounce(R,t,.30,2.4)
        for i,m in enumerate(A):
            m.at((-.62,.10,.72)[i],(40.1,41.3,40.2)[i],(-6,0,-4)[i],.05*abs(math.sin(t*7+i*1.3))).pose('idle',t+i,look=((-8,0,4)[i]+5*math.sin(t*9+i),-3));m.feel('shout' if math.sin(t*11+i*2)>.1 else 'shock');sd='LLR'[i]
            if i==1: g=1;m.reach('L',m.near('Spine01',(.34,-.12,.56+.05*math.sin(t*10))),(1,0,-.4));m.reach('R',m.near('Spine01',(-.34,-.12,.56+.05*math.sin(t*10+1))),(-1,0,-.4))
            else: point(m,sd,m.near('Spine01',((-.42 if sd=='R' else .42),-.10,.70+.07*math.sin(t*12+i))))
        q=ease(t/d);cam(mix((-.35,36.9,1.35),(.2,37.2,1.45),q),mix((0,40.3,1.42),(.05,40.3,1.46),q),26,shake=.03,t=t*1.4,f=5)
    return fr
def s_deaf(d):
    R=ground('N');r=ref();A=[gold(0,8),gold(3,5)]
    def fr(t):
        bounce(R,t,.30,2.4);r.at(.02,39.5,0).pose('idle_relaxed',t,look=(8*math.sin(t*2.2),-4));k=ease(rng(t,.05,.3));[r.reach(sd,r.joint(n).lerp(r.near('Spine01',(g*.42,-.22,.02)),k),(g*1.,.2,-.8)) for sd,n,g in(('L','LeftHand',1),('R','RightHand',-1))];r.feel('smug' if not .55<t<.66 else 'blink')
        for i,m in enumerate(A): m.at((-.78,.84)[i],(40.7,40.9)[i],(38,-38)[i]).pose('idle',t+i,look=((18,-18)[i],0));m.feel('shout');sd='LR'[i];point(m,sd,Vector(((-.42,.48)[i],40.1,1.55+.04*math.sin(t*12+i))))
        q=ease(t/d);cam(mix((.3,36.2,1.5),(.05,36.6,1.6),q),mix((0,40,1.42),(0,40,1.48),q),28,shake=.015,t=t,f=5)
    return fr
def s_write(d):
    R=ground('N');r=ref();bk=book();pn=under([cyl(.008,.15,mat('#d8141f',.4,key='pen'),(0,0,.075),seg=10)]);g=gold(2,3);a=Chk()
    def fr(t):
        bounce(R,t,.06);r.at(0,40,6).pose('idle_relaxed',t,look=(0,16 if t<1.45 else 4));p=r.near('Spine01',(.06,-.36,.02));r.reach('L',p+Vector((.12,.03,-.08)),(1,.2,-.8));u=Vector((.022*math.sin(t*17),0,.02*math.sin(t*23)-.012*t));tip=p+Vector((-.07,-.035,.03))+u;r.reach('R',tip+Vector((-.12,.02,-.02)),(-1,.2,-.7));bk.location=p;bk.rotation_euler=(math.radians(-24),0,math.radians(6));pn.location=tip;pn.rotation_euler=(math.radians(28),math.radians(-38),0);r.feel('think' if t<1.45 else 'smug')
        a.at(-.98,42.2,14).pose('idle',t);a.feel('worry');g.at(1.02,42.2,-14).pose('idle',t+1);g.feel('happy');q=ease(t/d);cam(mix((-.45,36.9,1.72),(.05,37.3,1.7),q),mix((0,40,1.38),(0,40,1.42),q),29,shake=.012,t=t,f=5)
    return fr
def tee(c,x,z,s=1.,chk=False):
    m=mat(c,.7,key='tee'+c);w=mat('#ffffff',.7,key='teew');o=[box((.80*s,.08*s,.92*s),m,(0,0,0),bev=.02)]+[box((.40*s,.07*s,.34*s),m,(q*.50*s,0,.27*s),(0,q*26,0)) for q in(-1,1)]
    if chk: o+=[box((.16*s,.02,.184*s),w,((i-2)*.16*s,-.045*s,(j-2)*.184*s)) for i in range(5) for j in range(5) if (i+j)%2]
    return under(o,0,(x,-.12,z))
def s_note(d):
    kib.FOG[0]=None;sky('#ffe9b0','#e3a21a',.9);cyc('#f0a91c');light('AREA',(-3.5,-4,5),(0,0,1.8),430,'#ffffff',2.4);light('AREA',(4,-2,2.5),(0,0,1.8),120,'#fff0d0',2.,shadow=False);pg=mat('#fbf6e6',.85,key='pag');ln=mat('#a9bfe0',.9,key='lin');box((3.05,.12,4.5),mat('#1d2b57',.6,key='cov'),(0,.12,2.55),bev=.06);box((2.85,.1,4.3),pg,(0,.03,2.55),bev=.03);[box((2.7,.01,.02),ln,(0,-.026,.75+i*.45)) for i in range(9)];[tube([(-1.15+i*.38,-.05+.13*math.cos(k/8*6.28),4.72+.13*math.sin(k/8*6.28)) for k in range(9)],.022,mat('#8d949e',.3,1,key='ring')) for i in range(7)]
    A=tee(RED_,-.66,3.75,.86,True);B=tee('#ffbe14',-.66,2.25,.86);n1=title3d('3',.62,(-.66,-.22,3.72),'#12307f','#ffffff',.02);n2=title3d('3',.62,(-.66,-.20,2.22),'#0e6b3b','#ffbe14',.02);c1=yc(s=2.4,g=1.1);c1.location=(.62,-.25,2.28);c1.rotation_euler=(0,math.radians(8),0);x=cross(.95);x.location=(.62,-.42,2.28)
    q0=[box((.05,.02,.74),mat('#c9c2ad',.9,key='dash'),(.62+s*.27,-.04,3.75)) for s in(-1,1)]+[box((.59,.02,.05),mat('#c9c2ad',.9,key='dash'),(.62,-.04,3.75+s*.37)) for s in(-1,1)]
    def fr(t):
        pop(c1,t,.10);pop(x,t,.72);q=ease(t/d);cam(mix((.8,-7.7,3.3),(-.2,-6.9,2.9),q),mix((0,0,2.75),(0,0,2.65),q),27,f=9,shake=.012+.05*math.exp(-abs(t-.75)*10),t=t)
    return fr
def s_stay(d):
    R=ground('N');a=Chk();g=gold(0,8);r=ref()
    def fr(t):
        bounce(R,t,.06);y=42.3-t*1.9;a.at(.05,y,0).pose('jog',t,look=(0,-4));a.feel('grin' if t>.35 else 'happy');g.at(-1.05,45.2,20).pose('idle',t);g.feel('shock');g.reach('L',g.near('Head',(.17,-.03,.10)),(1,0,.1));g.reach('R',g.near('Head',(-.17,-.03,.10)),(-1,0,.1));r.at(1.25,46,160).pose('walk',t);cam((.45,y-3.5,1.45),(.03,y,1.38),28,shake=.02,t=t,f=5)
    return fr
def s_play(d):
    R=ground('N');a=Chk();b=Ball('ball_classic');g=gold(1,10);h=gold(3,5)
    def fr(t):
        bounce(R,t,.10);y=42.4-t*3.1;x=.25-.25*ease(rng(t,.2,.9));a.at(x,y,0).pose('dribble_run',t);a.feel('grin');b.at((x+.14,y-.75-.16*math.sin(t*9),.11),(1,.1,0,t*14));g.at(-1.15,40.4-t*.7,-60).pose('mocap_poke_tackle',min(.9,t*.8),loop=False,inplace=True);g.feel('angry');h.at(1.25,44-t*2.4,-6).pose('run',t);h.feel('worry');cam((.75,y-4.1,.55),(.0,y,1.02),27,shake=.02,t=t,f=6)
    return fr
def s_clock(d):
    sky('#bfe0ff','#2a62c9',.85);light('SUN',(-8,-12,14),(0,0,0),2.9,'#fff1d8',angle=.05);light('SUN',(9,8,8),(0,0,0),1.1,'#b7d2ff',shadow=False);pitch('pitch');B=scoreboard((0,0,4.6),RED_,'#ffbe14',((2,2,'89:59'),(2,2,'93:00'),(2,2,'FULL TIME')))
    def fr(t): B(0 if t<.42 else 1 if t<.92 else 2);q=ease(t/d);cam(mix((-2.0,-14.6,2.4),(.5,-13.4,3.4),q),mix((0,0,4.3),(0,0,4.6),q),27,f=9,shake=.015+.05*math.exp(-abs(t-.92)*9),t=t*2)
    return fr
def s_yell(d):
    R=ground('N');a=Chk();r=ref();g=gold(0,8)
    def fr(t):
        bounce(R,t,.10);j=.05*abs(math.sin(t*8));a.at(.44,40,-46,j).pose('idle',t,lean=10,look=(-6+4*math.sin(t*10),-4));a.feel('shout' if math.sin(t*13)>.1 else 'shock');a.reach('R',a.near('Spine01',(-.28,-.42,.30+.07*math.sin(t*11))),(-1,0,-.6));a.reach('L',a.near('Spine01',(.42,-.25,.10+.08*math.sin(t*11+1))),(1,0,-.6));r.at(-.46,40.05,30).pose('idle',t+.6,lean=-7,look=(10,-3));r.feel('shock' if t<.9 else 'angry');g.at(.05,42.6,0).pose('idle',t);g.feel('oh');q=ease(t/d);cam(mix((-.2,36.9,1.5),(.05,37.3,1.58),q),mix((0,40,1.42),(0,40,1.47),q),28,shake=.02+.01*math.sin(t*9)**2,t=t*1.3,f=5)
    return fr
def s_three(d):
    R=ground('N');r=ref();a=Chk();C=[yc(s=2.0) for _ in range(3)];N=[title3d(n,.40,(0,0,0),'#17181b','#ffe100',.01) for n in '123'];c=yc(s=1.4);X=(-.62,0,.62)
    def fr(t):
        bounce(R,t,.15);r.at(-.34,40,10).pose('idle',t,look=(6,2),curl=.8);raise_(r,c,ease(rng(t,.0,.22)),out_=.40,h=.52);r.feel('shout');a.at(.48,40.35,-14).pose('idle',t+1,look=(-8,-14));a.feel('shock' if t>.3 else 'angry')
        for i,o in enumerate(C): t0=(-.3,-.3,.42)[i];s=1.25 if i==2 and t<.8 else 1.;pop(o,t,t0);o.location=(X[i],39.6,2.62);o.rotation_euler=(0,math.radians((-7,0,7)[i]+(4*math.sin(t*20)*math.exp(-max(0,t-.45)*5) if i==2 else 0)),0);N[i].location=(X[i],39.55,2.62);N[i].rotation_euler=o.rotation_euler;pop(N[i],t,t0)
        q=ease(t/d);cam(mix((.25,35.6,1.5),(0,36.0,1.6),q),mix((0,40,1.80),(0,40,1.84),q),27,shake=.015+.04*math.exp(-abs(t-.45)*8),t=t,f=6)
    return fr
def s_red(d):
    R=ground('N');r=ref();a=Chk();c=yc('#ff1420',2.0,1.15);u=.84
    def fr(t):
        k=ease(rng(t,u-.10,u+.10));bounce(R,t,.10+.25*k,2.2);r.at(-.26,40,8).pose('idle',t+.4,look=(6,2),curl=.8);raise_(r,c,k,out_=.34,h=.80);show(c,t>u-.16)
        if t<=u-.16: r.reach('R',r.near('Spine01',(-.12,-.25,.10)),(-1,-.1,-.6))
        r.feel('stare' if t<u-.1 else 'shout');a.at(.52,40.45,-16).pose('idle',t+1,look=(-12,mix(0,14,ease(rng(t,u+.55,u+.9)))));a.feel('worry' if t<u else 'shock' if t<u+.55 else 'sad');q=ease(t/d);cam(mix((.35,36.2,1.3),(.05,36.6,1.42),q),mix((.02,40,1.62),(.02,40,1.68),q),27,shake=.014+.05*math.exp(-abs(t-u)*8),t=t*1.4,f=6)
    return fr
def s_leave(d):
    R=ground('N');goal(52.5,1);r=ref();c=[yc(s=1.),yc(s=1.),yc(s=1.)];w=yc('#ff1420',1.)
    def fr(t):
        bounce(R,t,.05);y=40+t*.75;r.at(.05,y,178).pose('slump_walk',t,look=(0,16));q=ease(t/d)
        for i,o in enumerate(c+[w]): o.location=((-.75,.55,-.35,.75)[i],(38.7,38.9,37.9,37.8)[i],.02);o.rotation_euler=(math.radians(90),0,math.radians((20,-35,60,10)[i]))
        cam(mix((.5,36.5,1.1),(.3,37.2,1.35),q),mix((0,40.5,1.15),(0,41,1.2),q),28,shake=.012,t=t,f=6,focus=(0,y,1.3))
    return fr
def s_oh(d):
    R=ground('N');r=ref();bk=book();C=[yc(s=1.75) for _ in range(3)];N=[title3d(n,.36,(0,0,0),'#17181b','#ffe100',.01) for n in '123'];X=(-.54,0,.54)
    def fr(t):
        bounce(R,t,.04);on=t>1.25;r.at(0,40,0).pose('idle_relaxed',t,look=(0,14 if t<.25 else (mix(14,-6,ease(rng(t,.25,.45))) if t<1.7 else 0)));p=r.near('Spine01',(.10,-.36,-.04));r.reach('L',p+Vector((.10,.03,-.08)),(1,.2,-.8));bk.location=p;bk.rotation_euler=(math.radians(-24),0,0);k=ease(rng(t,1.4,1.65));j=r.joint('RightHand').lerp(r.near('Spine01',(-.30,-.36,.12)),1-k);r.reach('R',j.lerp(r.near('Head',(-.19,-.05,.12)),k),(-1,-.1,-.2));r.feel('think' if t<.95 else 'shock' if t<1.75 else 'sad')
        for i,o in enumerate(C): t0=.22+i*.33;pop(o,t,t0);z=2.36+.025*math.sin(t*3+i);o.location=(X[i],39.7,z);o.rotation_euler=(0,math.radians((-7,0,7)[i]),0);N[i].location=(X[i],39.65,z);N[i].rotation_euler=o.rotation_euler;pop(N[i],t,t0)
        q=ease(t/d);cam(mix((.3,36.0,1.55),(0,36.55,1.62),q),mix((0,40,1.52),(0,40,1.50),q),27,shake=.012,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#8fd0ff','#1f6fd0',.85);cyc('#1c6fe0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d8e6ff',1.4,shadow=False);r=ref();a=Chk();C=[yc(s=.92,g=1.1) for _ in range(3)];N=[title3d(n,.19,(0,0,0),'#17181b','#ffe100',.004) for n in '123'];r.at(-.34,.1,10).pose('idle',.3,look=(4,2),curl=.8);r.reach('R',r.near('Spine01',(-.12,-.50,.05)),(-1,.2,-.6));r.feel('shout');a.at(.40,.25,-14).pose('idle',.6,look=(-8,0));a.feel('shock');p=r.joint('RightHand')
    for i,o in enumerate(C): o.location=p+Vector(((.0,.20,.40)[i],-.06-.03*i,(.15,.21,.15)[i]));o.rotation_euler=(0,math.radians((-14,0,14)[i]),0);N[i].location=o.location+Vector((0,-.02,0));N[i].rotation_euler=o.rotation_euler
    cam((.03,-3.3,1.48),(.03,0,1.62),35,f=5,focus=(0,0,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];end=T['l8']['e']+1.35;w=word
    C=[('one',s_one,0),('two',s_two,w('l1','Then')-.05),('forgot',s_forgot,s('l2')-.06),('world',s_world,s('l3')-.06),('shout',s_shout,w('l3','and')-.04),('deaf',s_deaf,7.42),('write',s_write,s('l4')-.08),('note',s_note,w('l4','against')-.05),('stay',s_stay,s('l5')-.08),('play',s_play,w('l5','and')-.05),('clock',s_clock,s('l6')-.08),('yell',s_yell,w('l6','he')-.05),('three',s_three,s('l7')-.08),('red',s_red,w('l7','And')-.05),('leave',s_leave,s('l8')-.08),('oh',s_oh,w('l8','World')-.06)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
