# 009 · The keeper who saved the wrong ball (the beach ball goal, October 2009). Words in e009_beachball.json.
from sets import *
from mathutils import Euler
RED=dict(shirt='#c8142a',trim='#c8142a',shorts='#c8142a',socks='#c8142a',boots='#f4f4f2',ink='#ffffff')
STR=dict(shirt='#f4f4f2',second='#d8202c',pattern='stripes:.075',trim='#17181b',shorts='#17181b',socks='#17181b',boots='#f4f4f2',ink='#17181b',chest=None)
GRN=dict(shirt='#1fa653',trim='#0e4a26',shorts='#1fa653',socks='#1fa653',boots='#17181b',long=True,number=25,gloves='#f4f4f2')
P_=[('toon-p2','#eab58c','#5b3a1f'),('toon-p5','#f4d3b4','#c79a55'),('toon-p6','#e0a67c','#2a1a10'),('toon-p1','#8f5a3a','#17110f')]
def red(i,n): b,s,h=P_[i%4];return Man(b,skin=s,hair=h,number=n,**RED)
def keeper(): return Man('toon-p3',skin='#e8b48c',hair='#2a1c14',bald='clean',**GRN)
def striker(): return Man('toon-d1',skin='#5c3521',hair='#120e0c',number=11,**STR)
def mate(i=0): return Man(('toon-p2','toon-p6')[i],skin=('#f0c6a0','#7d4c31')[i],hair=('#2a1a10','#17110f')[i],number=(8,17)[i],**STR)
def kid(): return Man('toon-k1',skin='#f0c6a0',hair='#6b3f1d',shirt='#c8142a',trim='#ffffff',shorts='#2b3550',socks='#ffffff',boots='#f4f4f2')
def ground(st='N',crowd=None):
    sky('#dff0ff','#4f9fe6',.95);R=[]
    for s in st: R+=stand(s,crowd=crowd or ('crowd_red_0','crowd_mixed_0','crowd_red_1','crowd_mixed_1'),board='#a3121f')
    light('SUN',(-9,-14,16),(0,0,0),3.2,'#fff3dc',angle=.05);light('SUN',(10,12,9),(0,0,0),1.,'#c6deff',shadow=False);pitch('pitch');return R
class Beach:
    """the big red beach ball: red panels, thin white ones, white caps. at(place, turn, squash (x,y,z))"""
    def __init__(s,r=.29):
        s.r=r;s.g=D.objects.new('bg',None);kib.S.collection.objects.link(s.g);s.o=sph(r,mat('#e0131f',.28,spec=.6,key='bbr'),seg=18,parent=s.g);me=s.o.data;me.materials.append(mat('#fff8f0',.28,spec=.6,key='bbw'));me.materials.append(mat('#b30c18',.28,spec=.6,key='bbd'));s.o.rotation_mode='QUATERNION'
        for p in me.polygons: c=p.center;k=int(((math.atan2(c.y,c.x)/6.28319)%1)*36);p.material_index=1 if abs(c.z)>.955*max(c.length,1e-6) or k%9==0 or k%9==8 and False else (2 if (k//9)%2 else 0)
    def at(s,p,turn=(1,0,0,0),sq=(1,1,1)): s.g.location=p;s.g.scale=sq;s.o.rotation_quaternion=Quaternion(Vector(turn[:3]).normalized(),turn[3]);return s
    def see(s,on): show(s.o,on)
def spin(b,p,t,w=14): b.at(p,(1,.2,0,t*w));return b
def carry(m,B,t,off=(0,-.37,.16),turn=.5):
    """holds the beach ball in front of his chest with both hands"""
    c=m.near('Spine01',off);B.at(c,(.3,1,.2,turn))
    a=m.root.rotation_euler.z
    for sd,g in(('L',1),('R',-1)): v=Vector((g*(B.r+.015),.02,-.03));v.rotate(Euler((0,0,a)));e=Vector((g*1.,.35,-.7));e.rotate(Euler((0,0,a)));m.reach(sd,c+v,e)
def dive(m,B,t,x0,y,catch,T0=.15,go=.95,cap=.98,up=0):
    """his own right (picture left when he faces us): the clip, moved sideways, hands on the ball from the catch on"""
    k=out(rng(t,0,.6));m.at(x0-go*k,y,0).pose('mocap_dive_right',min(T0+t*.95,cap),loop=False,look=(0,up));h=(m.joint('RightHand')+m.joint('LeftHand'))/2;return h
C0=Vector((0,46.8,.29))
# ------------------------------------------------------------------ shots
def s_wrong(d):
    R=ground('N');goal(52.5,1,back=False);n=SoftNet();g=keeper();B=Beach();b=Ball('ball_classic',r=.13);hit=Vector((1.35,54.25,1.0))
    def fr(t):
        bounce(R,t,.06);h=dive(g,B,t*.42+.30,1.42,51.0,0);g.feel('shout');k=ease(rng(t,0,.34));p=Vector((-.75,49.6,1.0)).lerp(h+Vector((-.42,.06,.05)),k);p.z=max(.29,p.z);B.at(p,(.4,1,.2,-t*5))
        if k>.6: [g.reach(s_,p+Vector((.17,-.02 if s_=='R' else .05,.22 if s_=='L' else -.16)),(0,.4,1 if s_=='L' else -1)) for s_ in 'LR']
        w=t-.5;q=Vector((.75,49.2,.55)).lerp(hit,rng(t,0,.5)) if w<0 else Vector((hit.x,hit.y,max(.13,hit.z-1.6*max(0,w-.1)**2)));kk=0 if w<0 else .55*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.6);n.at(hit.x,q.z,kk);q.y+=kk*.9;spin(b,q,min(t,.6))
        e=ease(t/d);cam(mix((.25,45.6,1.0),(-.05,46.2,1.05),e),(-.02,51.5,.86),25,shake=.015,t=t,f=6)
    return fr
def s_hug(d):
    R=ground('N');goal(52.5,1,back=False);n=SoftNet();g=keeper();B=Beach();b=Ball('ball_classic',r=.13);h=Vector((.66,54.25,1.5))
    def fr(t):
        bounce(R,t,.06);on=ease(rng(t,.62,.85));g.at(-.12,51.0,0).pose('idle',t,look=(mix(-12,24,on),0));carry(g,B,t,turn=.4);g.feel('grin' if t<.68 else 'shock')
        c=.34;w=t-c;q=Vector((1.5,51.5,1.3)).lerp(h,rng(t,.05,c)) if w<0 else Vector((h.x,h.y,max(.13,h.z-1.1*max(0,w-.2)**2)));k=0 if w<0 else .5*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.4);n.at(h.x,q.z,k);q.y+=k*.9;spin(b,q,min(t,c));e=ease(t/d);cam(mix((.15,47.6,1.55),(.05,48.0,1.55),e),(.05,51,1.42),32,shake=.01,t=t,f=5)
    return fr
def s_throw(d):
    R=ground('N',('crowd_red_0','crowd_red_1'));k=kid();A=[Man('toon-p6',skin='#e0a67c',hair='#2a1a10',**RED),Man('toon-p1',skin='#8f5a3a',hair='#17110f',**RED)];B=Beach();rel=.62
    def fr(t):
        bounce(R,t,.08);w=t-rel;k.at(0,60.55,0,.62).pose('idle',t,look=(-38,-2));u=ease(rng(t,.1,.45));v=out(rng(t,.47,rel+.08));hd=k.near('Head',(0,0,.1))
        c0=k.near('Spine01',(0,-.36,.0));c1=hd+Vector((0,.10,.52));c2=hd+Vector((0,-.42,.42));c=c0.lerp(c1,u).lerp(c2,v)
        if w<0: B.at(c,(1,.3,0,.4+u))
        else: p=c2.lerp(Vector((-.75,55.6,2.0)),w/.85);p.z+=2.2*(w/.85)*(1-w/.85);B.at(p,(1,.3,0,1.4+w*6))
        cc=c if w<0 else c2+Vector((0,-.12,-.1))
        for sd,g in(('L',1),('R',-1)): k.reach(sd,cc+Vector((g*(B.r-.02 if w<0 else .24),.03,-.03)),(g,.2,-.4))
        k.feel('grin' if t<.45 else 'laugh')
        for i,m in enumerate(A): m.at((-.95,.98)[i],60.6,(6,-8)[i],.22).pose('applause',t+i*.4,look=((26,-26)[i],-6));m.feel(('grin','oh')[i] if w>-.2 else 'happy')
        e=ease(t/d);cam(mix((.25,55.7,1.8),(.05,55.2,1.8),e),(0,60.5,1.88),35,shake=.015,t=t,f=6)
    return fr
def s_roll(d):
    R=ground('N');goal(52.5,1);g=keeper();A=[red(0,5),red(1,23)];B=Beach();blades(.1,45.4,2.2,12000)
    def fr(t):
        bounce(R,t,.05);x=mix(2.2,-.05,out(rng(t,0,d*1.05)));z=.29+.75*abs(math.cos(min(t,.95)/.95*4.712))*max(0,1-t/.95);B.at((x,45.6,z),(.15,-1,0,(2.2-x)/.29))
        g.at(.55,51.6,0).pose('ready_shuffle',t);g.feel('oh')
        for i,m in enumerate(A): m.at((-1.25,1.75)[i],(49.6,48.9)[i],(-14,20)[i]).pose('idle',t+i,look=((18,-6)[i],-10));m.feel(('look_l','think')[i])
        e=ease(t/d);cam(mix((.4,41.3,.5),(-.05,41.9,.55),e),(.05,47,.95),27,shake=.012,t=t,f=5,focus=(x,46.6,.4))
    return fr
def s_nobody(d):
    R=ground('N');goal(52.5,1);B=Beach();g=keeper();A=[red(0,5),red(3,3)]
    def fr(t):
        bounce(R,t,.05);B.at((0,46.9+.02*math.sin(t*2),.29),(.2,1,0,.5+.05*math.sin(t*2)));L=((ease(rng(t,.95,1.2))))
        for i,m in enumerate(A+[g]):
            f=(-22,22,0)[i];s_=(1,-1,1)[i];m.at((-.98,.98,.03)[i],(47.6,47.7,49.5)[i],-f).pose('idle',t+i*.8,look=(mix(0,(30,-30,0)[i],L),mix(-22,0,L)))
            if L>.02:
                q=ease(rng(t,1.15+.1*i,1.4+.1*i))
                for sd,a in(('L',1),('R',-1)): v=Vector((a*.36,-.28,.12));v=m.near('Spine01',v);m.reach(sd,m.joint(('Left' if a>0 else 'Right')+'Hand').lerp(v,q),(a,.2,-.8))
            m.feel(('think','look_l','think')[i] if t<1.1 else ('oh','smug','happy')[i])
        e=ease(t/d);cam(mix((.25,42.2,1.55),(-.1,42.9,1.45),e),(0,47.6,1.02),28,shake=.012,t=t,f=6)
    return fr
def s_shoot(d):
    R=ground('S',('crowd_red_0','crowd_mixed_0','crowd_red_1','crowd_mixed_1'));a=striker();r=red(2,2);m2=mate(0);b=Ball('ball_classic',r=.12);B=Beach();c=w_=.98
    def fr(t):
        bounce(R,t,.05);a.at(-.35,38.6-2.25,180).pose('mocap_kick_l',1.40+(t-c)*1.0,loop=False);a.feel('shout');r.at(1.35,35.6+t*.8,195).pose('mocap_run',t);r.feel('worry');m2.at(-1.75,34.2+t*.6,180).pose('jog',t);m2.feel('oh')
        p=Vector((-.33,38.62,.12)) if t<c else Vector((-.33,38.62,.12)).lerp(Vector((.12,45.0,.45)),rng(t,c,c+.42));spin(b,p,max(0,t-c)+.1,18);B.at((.42,42.6,.29),(.2,1,0,.6))
        e=ease(t/d);cam(mix((.25,44.4,.85),(.15,44.0,.95),e),(-.02,37.5,1.0),29,shake=.015+(.03*math.exp(-(t-c)*5) if t>c else 0),t=t,f=6,focus=(-.2,38.,1.))
    return fr
def s_hit(d):
    R=ground('N');goal(52.5,1);B=Beach();b=Ball('ball_classic',r=.12);blades(0,46.6,1.7,12000);g=keeper();gr=[(sph(.006,mat('#3d7a2e',.9,key='bit'),(0,0,-9),seg=6),random.Random(i).uniform(-1,1),random.Random(i+50).uniform(-1,1),random.Random(i+90).uniform(.4,1.3)) for i in range(24)];c=.55;H=C0+Vector((.17,-.31,-.05))
    def fr(t):
        bounce(R,t,.02);w=t-c;g.at(.1,51.7,0).pose('ready_shuffle',t*.5);g.feel('shock')
        if w<0: p=Vector((.95,44.9,.2)).lerp(H,rng(t,0,c));B.at(C0,(.2,1,0,.5));spin(b,p,t,9)
        else:
            s_=math.exp(-w*4.5)*math.cos(w*15);B.at(C0+Vector((-.40*w,.34*w,.16*w)),(.4,-1,.2,-.5+w*3),(1+.10*s_,1-.30*s_,1+.14*s_));spin(b,H+Vector((.46*w,.40*w,.12*w)),c+w*.8,9)
        for o,x,y,z in gr: q=z*w*.9-1.1*w*w if w>0 else -9;o.location=(H.x-.1+x*w*.5,H.y+y*w*.5,.03+q if q>0 else -9)
        e=ease(t/d);cam(mix((-.55,44.35,.42),(-.15,44.15,.5),e),mix((.12,46.8,.42),(.02,46.9,.46),e),30,shake=.008+(.02*math.exp(-w*5) if w>0 else 0),t=t,f=4,focus=(.05,46.5,.3))
    return fr
def s_red(d):
    R=ground('N');goal(52.5,1);B=Beach();b=Ball('ball_classic',r=.13);g=keeper();A=[red(1,23)]
    def fr(t):
        bounce(R,t,.04);u=t/d;B.at(mix((.0,46.6,.35),(-.95,49.3,.29+.25*abs(math.sin(t*5))),u),(.8,-.6,0,-t*7));spin(b,mix((.15,46.4,.2),(1.05,50.2,.5),u),t);g.at(mix(.25,-.25,ease(rng(t,.5,d))),51.4,0).pose('ready_shuffle',t,look=(mix(34*math.sin(t*9),-24,ease(rng(t,.7,1.))),-6));g.feel('look_l' if int(t*4.5)%2 and t<.8 else 'look_r' if t<.8 else 'shout');A[0].at(1.9,48.2,30).pose('idle',t);A[0].feel('shock')
        e=ease(u);cam(mix((.1,43.0,1.0),(-.1,44.6,1.15),e),mix((0,48.5,.85),(-.05,50.8,1.0),e),27,shake=.015,t=t,f=6)
    return fr
def s_above(d):
    R=[];ground('');goal(52.5,1);B=Beach(.42);b=Ball('ball_classic',r=.27);g=keeper();A=[red(0,5),red(1,23)];a=striker();U=arrow(4.6,.52,1.15,flat('#ff2330',1.1),.1);V=arrow(5.4,.52,1.15,flat('#ffe14a',1.1),.1);D1=Vector((-2.5,4.1,0));D2=Vector((2.3,5.2,0));O=Vector((0,46.8,0))
    def fr(t):
        k1=out(rng(t,-.15,.25));k2=out(rng(t,.28,.72))
        for o,v,k,x in((U,D1,k1,-.25),(V,D2,k2,.25)): o.location=O+Vector((x,.25,.05));o.rotation_euler=(0,0,math.atan2(v.y,v.x));o.scale=(max(.01,k),max(.01,min(1,k*2)),1)
        B.at(O+D1*(k1*1.05)+Vector((-.25,.25,.6)),(1,.6,0,-t*4));spin(b,O+D2*(k2*1.08)+Vector((.25,.25,.45)),t,8)
        g.root.scale=(1.35,)*3;g.at(-.35-.5*ease(t/d),51.9,0).pose('ready_shuffle',t)
        for i,m in enumerate(A): m.root.scale=(1.35,)*3;m.at((-3.0,3.1)[i],(46.4,48.2)[i],(200,170)[i]).pose('idle',t+i)
        a.root.scale=(1.35,)*3;a.at(.1,42.0,180).pose('jog',t);e=ease(t/d);cam(mix((0,41.8,14.2),(0,43.4,13.2),e),mix((0,47.4,0),(0,48.2,0),e),25,f=12)
    return fr
def s_dive(d):
    R=ground('NE');goal(52.5,1,back=False);n=SoftNet();g=keeper();B=Beach();b=Ball('ball_classic',r=.13);h=Vector((1.75,54.25,1.25))
    def fr(t):
        bounce(R,t,.05 if t<.9 else .02);T=max(0,t-.12)*.5;H_=dive(g,B,T,1.38,51.2,0,.12);g.feel('shout');k=ease(rng(t,.0,.95));p=Vector((-1.25,48.2,.7)).lerp(H_+Vector((-.42,.06,.05)),k);p.z=max(.29,p.z);B.at(p,(.4,1,.2,-min(t,.95)*5))
        if k>.7: [g.reach(s_,p+Vector((.17,-.02 if s_=='R' else .05,.22 if s_=='L' else -.16)),(0,.4,1 if s_=='L' else -1)) for s_ in 'LR']
        c=1.35;w=t-c;q=Vector((.35,46.8,.3)).lerp(h,rng(t,.1,c)) if w<0 else Vector((h.x,h.y,max(.13,h.z-1.5*max(0,w-.12)**2)));kk=0 if w<0 else .55*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.5);n.at(h.x,q.z,kk);q.y+=kk*.9;spin(b,q,min(t,c))
        e=ease(t/d);cam(mix((-1.75,45.9,1.35),(-1.45,46.5,1.5),e),mix((.15,51.3,1.0),(.0,51.4,.85),e),26,shake=.012+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=6,focus=(-.3,51.1,.6))
    return fr
def whistle(): r=D.objects.new('wh',None);kib.S.collection.objects.link(r);m=mat('#ffd21c',.3,key='whs');cyl(.026,.032,m,(0,0,0),(0,90,0),parent=r,seg=20);box((.022,.05,.02),m,(0,.035,.014),parent=r);return r
def s_ref(d):
    R=ground('N');r=Man('toon-p6',skin='#f0c8a2',hair='#77706a',shirt='#1b1d24',trim='#ffd21c',shorts='#1b1d24',socks='#1b1d24',boots='#f4f4f2',chest=None);A=[red(0,5)];S_=[striker(),mate(0),mate(1)];B=Beach();wh=whistle()
    def fr(t):
        bounce(R,t,.12,2.2);r.at(-.28,30,2).pose('idle',t,look=(-30,3));T=r.near('Head',(.0,-.215,.04));k=ease(rng(t,.22,.5));r.head(wh,r.mouth(.015));r.reach('R',r.joint('RightHand').lerp(r.near('Spine01',(-.66,-.30,.30)),k),(-.6,.3,-.8));r.feel('oh')
        A[0].at(.62,30.75,-34).pose('idle',t,look=(-6,4+4*math.sin(t*9)));carry(A[0],B,t);A[0].feel('shout' if int(t*5)%3 else 'angry')
        for i,m in enumerate(S_): m.at((-1.75,-1.05,1.75)[i],(35.5,36.4,36.)[i],(10,-10,-20)[i],.12*abs(math.sin(t*6+i))).pose(('celebrate_roar','celebrate_fist','celebrate_jump')[i],(t*.9+i*.3)%1.5,loop=False,inplace=True);m.feel('grin')
        e=ease(t/d);cam(mix((.1,25.4,1.5),(-.12,25.9,1.55),e),(-.02,30,1.38),26,shake=.012,t=t,f=5)
    return fr
def fans(): return [Man('toon-p6',skin='#e0a67c',hair='#2a1a10',**RED),Man('toon-p1',skin='#8f5a3a',hair='#17110f',**RED)]
def s_who(d):
    R=ground('N',('crowd_red_0','crowd_red_1'));k=kid();A=fans()
    def fr(t):
        bounce(R,t,.02);j=ease(rng(t,.75,1.0));k.at(0,60.55,0,.62).pose('idle',t,look=(24*math.sin(t*4.2)*(1-j)-20-14*j,2));k.feel('look_l' if t<.45 else 'look_r' if t<.85 else 'oh')
        q=ease(rng(t,.85,1.15));k.reach('R',k.joint('RightHand').lerp(k.near('Spine01',(-.10,-.20,.02)),q),(-1,.1,-.7))
        for i,m in enumerate(A): m.at((-.72,.74)[i],60.7,(22,-24)[i],.22).pose('idle',t+i,look=((38*j),(-38*j))[i:i+1]+(-14*j,));m.feel('angry' if t>.8 else 'worry')
        e=ease(t/d);cam(mix((.1,56.6,1.8),(0,57.2,1.78),e),(0,60.5,1.74),38,shake=.01,t=t,f=5)
    return fr
def s_team(d):
    R=ground('N');A=[red(0,5),red(3,3),red(1,23)];g=keeper();B=Beach();S_=[striker(),mate(1)]
    def fr(t):
        bounce(R,t,.02)
        for i,m in enumerate(A[:2]+[g]): m.at((-.72,.78,.05)[i],(30,30.2,31.1)[i],(8,-8,0)[i]).pose('dejected',.6+t*.5+i*.3,loop=False,inplace=True);m.feel('sad')
        A[2].at(1.75,33,-10).pose('dejected',t+.5,loop=False,inplace=True);A[2].feel('worry')
        for i,m in enumerate(S_): m.at((-1.7,-.75)[i],36.4,(10,-10)[i],.15*abs(math.sin(t*7+i))).pose('celebrate_fist',(t+i*.3)%1.4,loop=False,inplace=True);m.feel('grin')
        x=mix(-1.3,.35,t/d);B.at((x,28.9,.29),(0,1,0,x/.29));e=ease(t/d);cam(mix((-.2,24.9,1.45),(.1,25.3,1.4),e),(0,30,1.05),27,shake=.012,t=t,f=6)
    return fr
def s_lost(d):
    R=ground('N',('crowd_red_0','crowd_red_1'));k=kid();A=fans()
    def fr(t):
        bounce(R,t,.0);u=ease(rng(t,.12,.45));k.at(0,60.55,0,.62).pose('idle',t*.6,look=(7*math.sin(t*2.2)*u-34,-7*u),curl=.12);k.feel('worry' if t<.25 else 'shock' if t<1.05 else 'sad')
        for sd,g in(('L',1),('R',-1)): T=k.near('Head',(g*.185,-.05,.10));k.reach(sd,k.joint(('Left' if g>0 else 'Right')+'Hand').lerp(T,u),Vector((g*1.,-.25,-.1)))
        for i,m in enumerate(A): m.at((-.72,.74)[i],60.7,(22,-24)[i],.22).pose('idle',t+i,look=((34,-34)[i]+3*math.sin(t*3),-16));m.feel('angry' if t<1.4 else 'flat')
        e=ease(t/d);cam(mix((.12,56.9,1.75),(0,57.9,1.8),e),mix((0,60.5,1.68),(0,60.5,1.64),e),36,shake=.01,t=t,f=5)
    return fr
def cover():
    kib.FOG[0]=None;sky('#8fd0ff','#1470c0',.85);cyc('#1b8fe0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#fff1c8',1.4,shadow=False)
    g=keeper();B=Beach();b=Ball('ball_classic',r=.14);g.at(-.10,0,0).pose('idle',.3,look=(4,0));carry(g,B,0,turn=.4);g.feel('shock');b.at((.36,-.1,1.60),(.3,.2,1,.8));cam((.02,-3.5,1.46),(.02,0,1.62),36,f=6,focus=(-.05,-.2,1.5))
def shots(T,word):
    w=word;end=T['l8']['e']+1.35
    C=[('wrong',s_wrong,0),('hug',s_hug,w('l1','wrong')-.05),('throw',s_throw,T['l2']['s']-.1),('roll',s_roll,w('l2','onto')-.06),('nobody',s_nobody,T['l3']['s']-.08),('shoot',s_shoot,T['l4']['s']-.1),('hit',s_hit,w('l4','and')-.02),('red',s_red,T['l5']['s']-.1),('above',s_above,w('l5','The',1)-.12),('dive',s_dive,T['l6']['s']-.12),('ref',s_ref,T['l7']['s']-.1),('who',s_who,T['l8']['s']-.1),('team',s_team,w('l8','He')-.06),('lost',s_lost,w('l8','lost')-.12)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
