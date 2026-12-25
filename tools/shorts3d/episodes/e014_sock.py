# 014 · The answers in his sock (a World Cup quarter-final shoot-out, Berlin, 2006). No names on screen.
from sets import *
KP=dict(skin='#f0c8a4',hair='#6a4a2c',shirt='#d9dde2',trim='#8d949d',shorts='#23262d',socks='#23262d',boots='#f4f4f2',gloves='#f2f3f5',long=True,number=1)
AR=dict(shirt='#f6f8fa',second='#74b9ea',pattern='stripes:.075',trim='#17181b',shorts='#17181b',socks='#f6f8fa',boots='#17181b')
def keeper(): return Man('toon-p1',**KP)
def last(): return Man('toon-p3',skin='#e8b48c',hair='#2a1b12',bald='clean',**{**AR,'number':5})
def arg(i): b,s,h,n=[('toon-p2','#e6b088','#17110f',2),('toon-p5','#f0c49c','#2a1b12',18),('toon-p6','#e2aa80','#17110f',20),('toon-d2','#e8b890','#3a2416',9)][i];return Man(b,skin=s,hair=h,**{**AR,'number':n})
def berlin(st='N',back=True,g=1,rows=8):
    sky('#ffe9c9','#4f9fe0',.9);light('SUN',(-9,-11,12),(0,0,0),3.1,'#ffeccb',angle=.05);light('SUN',(10,8,9),(0,0,0),1.1,'#bfdcff',shadow=False);pitch('pitch');R=[]
    for s in st: R+=stand(s,rows=rows,crowd=('crowd_mixed_0','crowd_red_0','crowd_mixed_1','crowd_yellow_0'),board='#23305c')
    if g: goal(52.5,1,back=back)
    return R
def grp(): r=D.objects.new('g',None);kib.S.collection.objects.link(r);return r
INK='#1d3f9c'
def shirt(p,x,z,s=1.):
    w=mat('#74b9ea',.9,key='ic1');v=mat('#ffffff',.9,key='ic2');k=mat('#17181b',.9,key='ic3')
    box((.20*s,.012,.21*s),k,(x,-.008,z),parent=p);[box((.036*s,.014,.19*s),w if i%2==0 else v,(x+(i-2)*.036*s,-.010,z),parent=p) for i in range(5)]
    for q in(-1,1): box((.085*s,.012,.10*s),w,(x+q*.125*s,-.009,z+.055*s),(0,q*28,0),parent=p)
WAY=(1,-1,-1,1,1)
def note(sc=1.,rows=5,back='#efe6cf'):
    """a sheet of hotel paper, 1 wide and 1.4 high, front towards -y: shirts and pencil arrows, never a name"""
    r=grp();pa=mat('#fbf5e2',.85,key='pap');f=[box((1.,.008,.70),pa,(0,0,q*.35),(0,0,0),parent=r) for q in(-1,1)];box((1.,.004,.006),mat('#c9bd9d',.9,key='fold'),(0,-.012,0),parent=r);A=[]
    for i in range(rows):
        z=.52-i*.26;shirt(r,-.30,z,.95);a=arrow(.46,.075,.17,mat(INK,.8,key='ink1'),.012);a.parent=r;a.location=((-.06 if WAY[i]>0 else .40),-.012,z);a.rotation_euler=(math.radians(90),0,0) if WAY[i]>0 else (math.radians(90),math.pi,0);A.append(a)
    r.scale=(sc,)*3;r['A']=len(A);return r,A
def folded():
    r=grp();box((.075,.012,.125),mat('#fbf5e2',.8,key='pap'),(0,0,0),bev=.003,parent=r);box((.077,.003,.004),mat('#b9ab86',.9,key='fold2'),(0,-.007,.012),parent=r);box((.077,.003,.004),mat('#b9ab86',.9,key='fold2'),(0,-.007,-.03),parent=r);return r
def reading(k,n,t,up=0.,tilt=32):
    """holds the paper in both hands and reads it"""
    p=k.near('Spine01',(0,-.36,.06+up));f=k.root.rotation_euler.z;n.location=p;n.rotation_euler=(math.radians(tilt),0,f+math.pi)
    for sd,g in(('L',1),('R',-1)): k.reach(sd,k.near('Spine01',(g*.165,-.28,-.05+up)),(g*1.,.2,-.8))
def sweat(m,n=5):
    c=mat('#a9e2ff',.08,spec=.9,glow=.25,key='sw');P=((.040,-.122,.140),(-.056,-.118,.125),(.060,-.090,.110),(-.076,-.075,.135),(.008,-.128,.145))[:n];O=[sph(.0105,c,sc=(1,.8,1.5),seg=10) for _ in P]
    def f(t):
        for i,(o,(x,y,z)) in enumerate(zip(O,P)): u=(t*.55+i*.37)%1;m.on(o,'Head',(x,y,z-.075*u))
    return f
def s_sock(d):
    R=berlin('N',g=0);k=keeper();n=folded();blades(0,0,1.6,9000)
    def fr(t):
        bounce(R,t,.04);u=ease(rng(t,.35,1.15));k.at(0,0,mix(24,2,u)).pose('idle',t*.5,lean=mix(74,66,u),look=(mix(0,-52,u),mix(4,-40,u)),plant=True,curl=.55);k.feel(None if t<.6 else 'smug')
        a=k.near('RightLeg',(-.05,-.052,-.055));p=a.lerp(a+Vector((-.07,-.30,.36)),u);n.location=p;n.rotation_euler=(math.radians(mix(13,-4,u)),math.radians(mix(-4,-14,u)),math.radians(10));k.reach('R',p+Vector((-.03,.03,.14)),(-1,.4,.2));k.reach('L',k.near('LeftLeg',(.07,-.12,.05)),(1,.3,.3))
        q=ease(rng(t,.15,d));cam(mix((-.30,-1.35,.50),(-.30,-2.35,.85),q),mix((-.06,0,.47),(.10,0,.80),q),30,shake=.008,t=t,f=3.2,focus=p)
    return fr
def s_where(d):
    R=berlin('N');k=keeper();a=arg(0);b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.06);k.at(.35*math.sin(t*1.6),51.9,0).pose('ready_shuffle',t);a.at(-.42,45.2,180).pose('idle',t,look=(0,0));b.at((.30,46.2,.11));q=ease(t/d);cam(mix((.75,40.4,1.05),(.30,41.4,1.6),q),mix((.0,50,1.35),(.05,51,1.3),q),32,shake=.015,t=t,f=7,focus=(0,46,1.2))
    return fr
def s_note(d):
    lab();r,A=note(1.75);r.location=(0,0,1.75);r.rotation_euler=(math.radians(-6),0,0);pc=grp();cyl(.05,1.0,mat('#ffc52e',.5,key='pen'),(0,0,.68),parent=pc,seg=6);cyl(.0,.18,mat('#f0cf9d',.7,key='pw'),(0,0,.09),r2=.05,parent=pc,seg=6);cyl(.052,.1,mat('#ef7a86',.6,key='rub'),(0,0,1.22),parent=pc,seg=12)
    def fr(t):
        st=.22;dt=(d-.75)/5
        for i,a in enumerate(A): u=rng(t,st+i*dt,st+i*dt+dt*.7);show(a,u>0);a.scale=(max(.02,u),1,1)
        r.rotation_euler=(math.radians(-6),0,math.radians(mix(-7,6,t/d)));bpy.context.view_layer.update();i=min(4,max(0,int((t-st)/dt)));u=rng(t,st+i*dt,st+i*dt+dt*.7);w=WAY[i];x=(-.06+.46*u if w>0 else .40-.46*u);z=.52-i*.26;tip=r.matrix_world@Vector((x,-.03,z+.0));pc.location=tip;pc.rotation_euler=(math.radians(34),math.radians(28+4*math.sin(t*20)),0)
        q=ease(t/d);cam(mix((-.5,-6.6,2.0),(.35,-5.5,1.75),q),mix((.1,0,1.62),(.05,0,1.60),q),30,f=9)
    return fr
def s_read(d):
    R=berlin('N');k=keeper();r,A=note(.24)
    def fr(t):
        bounce(R,t,.05);u=ease(rng(t,.15,.75));k.at(0,51.4,-6).pose('idle_relaxed',t,look=(0,mix(-2,20,u)));p1=k.near('Spine01',(0,-.36,.06));reading(k,r,t,mix(-.32,.10,u));r.scale=(mix(.10,.24,u),.24,mix(.10,.24,u));k.feel('think' if t<1.1 else 'look_l' if t<1.5 else 'look_r' if t<1.9 else 'smug');q=ease(t/d);cam(mix((-.85,47.7,1.55),(-.25,48.7,1.62),q),mix((0,51.4,1.25),(0,51.4,1.42),q),34,shake=.012,t=t,f=4,focus=(0,51.2,1.5))
    return fr
def dive(k,side,t,t0,x=0.,y=51.9,face=0,rate=1.):
    c=min(1.0,max(0,t-t0)*rate+.08);k.at(x+(1 if side=='left' else -1)*1.05*ease(rng(c,.12,.72)),y,face,.22*math.sin(math.pi*rng(c,.2,.72))).pose('mocap_dive_'+side,c,loop=False)
def s_dive1(d):
    R=berlin('S',g=0);goal(52.5,1,back=False);n=SoftNet();k=keeper();a=arg(1);b=Ball('ball_classic');X=Vector((.3,44.6,.11));h=Vector((2.35,54.3,1.15))
    def fr(t):
        c=.22;hit=.72;bounce(R,t,.06);a.at(.27,42.35,180).pose('mocap_kick_l',1.40+(t-c),loop=False);dive(k,'left',t,.0,0,51.8,0,.85);k.feel('shout');w=t-hit
        p=X if t<c else X.lerp(h,rng(t,c,hit)) if w<0 else Vector((h.x,h.y,max(.11,h.z-2*max(0,w-.1)**2)));kk=0 if w<0 else .6*out(min(1,w/.12))*math.exp(-max(0,w-.12)*2.6);n.at(h.x,p.z,kk);p=p+Vector((0,max(0,kk*.9-.05),0));b.at(p,(1,.2,0,min(t,hit)*18));cam((mix(.6,1.3,t/d),58.6,1.5),(mix(.7,1.35,ease(t/d))+.35*ease(t/d),50,1.05),24,shake=.015+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=7,focus=(1,51.8,1))
    return fr
def s_dive2(d):
    R=berlin('N');k=keeper();b=Ball('ball_classic');X=Vector((.35,45.5,.4));H=[None]
    def fr(t):
        hit=.52;bounce(R,t,.06);dive(k,'right',hit,.0,0,51.6,0,.85);H[0]=H[0] or k.joint('RightHand')+Vector((-.10,-.12,.05));dive(k,'right',t,.0,0,51.6,0,.85);k.feel('shout');h=H[0];w=t-hit;p=X.lerp(h,rng(t,.05,hit)) if w<0 else h+Vector((-1.6*w,-2.6*w,1.6*w-4*w*w));p.z=max(.11,p.z);b.at(p,(1,.2,0,t*16));q=ease(t/d);cam(mix((.2,45.2,.95),(-1.0,45.9,.95),q),mix((-.45,51.6,1.15),(-1.75,51.6,1.0),q),28,shake=.02+(.03*math.exp(-w*5) if w>0 else 0),t=t,f=6,focus=(-.8,51.5,1))
    return fr
def s_last(d):
    R=berlin('N',g=0);m=last();b=Ball('ball_classic');A=[arg(i) for i in(0,1,2)]
    def fr(t):
        bounce(R,t,.05);y=8-t*1.15;m.at(0,y,0).pose('walk',t,mixin=[('idle',t,1.,('LeftArm','LeftFore','LeftHand'))]);p=m.near('Spine02',(.27,-.10,.0));b.at(p,(0,0,1,.4));m.reach('L',p+Vector((.10,-.02,-.02)),(1,.5,-.4));m.feel('worry' if t>.9 else None)
        for i,o in enumerate(A): o.at((-1.7,-.75,1.45)[i],(14.5,15,14.6)[i],(8,2,-8)[i]).pose(('idle','applause','idle_talk')[i],t+i);o.feel('worry')
        q=ease(t/d);cam((mix(.6,.15,q),y-mix(3.7,2.9,q),mix(1.0,1.35,q)),(0,y,1.33),30,shake=.02,t=t,f=5)
    return fr
def s_notlist(d):
    lab();r,A=note(1.12);m=last();v=cross(.95);qs=title3d('?',.72,(.60,-.1,2.36),'#ffe14a','#5b4300',.16)
    def fr(t):
        r.location=(-.52,.1,1.36);r.rotation_euler=(math.radians(-4),0,math.radians(10));m.at(.60,-.25,-8).pose('idle',t,look=(28 if t<1.0 else 0,0));m.feel('think' if t<1. else 'worry');pop(qs,t,.25);v.location=(-.52,-.35,1.36);pop(v,t,.95,s=1.05);q=ease(t/d);cam(mix((-.4,-6.0,1.6),(.3,-5.3,1.55),q),(.04,0,1.38),27,f=9)
    return fr
def s_anyway(d):
    R=berlin('S',g=0);k=keeper();r,A=note(.21);m=last();b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.04);w=.006*math.sin(t*3);k.at(0,51.23,0).pose('idle',t*.8);r.location=(w,50.62,1.335+w);r.rotation_euler=(math.radians(20),0,math.pi+.04*math.sin(t*2))
        for sd,g in(('L',1),('R',-1)): k.reach(sd,Vector((g*.150+w,50.80,1.315+w)),(g*1.,.2,-.6))
        m.at(-.10,46.3,180).pose('idle',t);m.feel('worry');b.at((.28,47.4,.11));q=ease(t/d);cam(mix((-.03,51.12,1.74),(.02,51.06,1.72),q),mix((.0,50.2,1.40),(0,50.2,1.38),q),23,shake=.008,t=t,f=7,focus=(0,50.62,1.35))
    return fr
def s_ages(d):
    R=berlin('N');k=keeper();r,A=note(.30);m=last();b=Ball('ball_classic')
    def fr(t):
        bounce(R,t,.05);k.at(.45,51.2,0).pose('idle',t*.8,look=(0,20));reading(k,r,t,.03);k.feel('think');m.at(-.42,45.2,180).pose('idle',t,look=(-8,0));b.at((.12,46.5,.11));q=ease(t/d);cam(mix((.45,40.9,1.55),(.3,41.7,1.65),q),(.0,50,1.28),32,shake=.012,t=t,f=6,focus=(.3,50,1.3))
    return fr
def s_watch(d):
    R=berlin('N',g=0);m=last();sw=sweat(m)
    def fr(t):
        bounce(R,t,.04);m.at(0,40,0).pose('idle',t,look=(3*math.sin(t*2),-2));sw(t);m.feel('stare' if t<.8 else 'blink' if t<.9 else 'worry');q=ease(t/d);cam(mix((.22,38.1,1.62),(.06,38.7,1.62),q),(0,40,1.55),36,shake=.01,t=t,f=3.2,focus=(0,39.9,1.6))
    return fr
def s_knows(d):
    R=berlin('N',g=0);m=last();sw=sweat(m);w=flat('#ffffff',1.05);C_=((.45,40.45,2.62,.50),(.06,40.45,2.52,.36),(.86,40.45,2.55,.38),(.24,40.45,2.92,.38),(.68,40.45,2.92,.38),(.14,40.1,2.03,.075),(.06,40.0,1.92,.045));cl=[sph(r,w,(x,y,z),(1,.25,1)) for x,y,z,r in C_];k=Man('toon-p1',scale=.42,**KP);r,A=note(.26)
    for o in [r,*r.children_recursive]: o.visible_shadow=False if hasattr(o,'visible_shadow') else None
    def fr(t):
        bounce(R,t,.04);on=t>.3;m.at(-.22,40,0).pose('idle',t,look=(-6 if on else 0,-7 if on else 0));sw(t+1.5);m.feel('worry' if t<.75 else 'shock');s=out(rng(t,.3,.52))
        for o,c in zip(cl,C_): o.hide_render=not on;o.scale=(c[3]*max(.01,s),c[3]*.25*max(.01,s),c[3]*max(.01,s))
        k.at(.62,40.22,0,2.24).pose('idle',t,look=(0,2));k.feel('smug' if t>.75 else 'think');k.reach('R',k.near('Spine01',(-.24,-.30,.16)),(-1,.2,-.8));k.see(on);r.location=(.29,40.0,2.68);r.rotation_euler=(0,0,0);show(r,on)
        q=ease(t/d);cam(mix((.16,36.05,1.75),(.18,36.3,1.82),q),(.22,40,2.0),32,shake=.01,t=t,f=5,focus=(-.1,40,1.7))
    return fr
def s_save(d):
    R=berlin('N');k=keeper();m=last();b=Ball('ball_classic');X=Vector((-.35,46.6,.11));H=[None]
    def fr(t):
        c=.16;hit=.62;bounce(R,t,.06 if t<hit else .16,1.6 if t<hit else 2.4);dive(k,'left',hit,.0,-.3,51.4,0,.75);H[0]=H[0] or k.joint('LeftHand')+Vector((.08,-.13,.05));dive(k,'left',t,.0,-.3,51.4,0,.75);k.feel('shout');h=H[0];w=t-hit
        m.at(-.38,44.35,180).pose('mocap_kick_l',1.40+(t-c),loop=False);p=X if t<c else X.lerp(h,rng(t,c,hit)) if w<0 else h+Vector((.55*w,-2.6*w,2.2*w-4.5*w*w));p=Vector((p.x,p.y,max(.11,p.z)));b.at(p,(1,.2,0,t*16));q=ease(t/d);cam(mix((1.0,41.2,1.25),(1.35,46.3,1.0),q),mix((-.1,51,1.15),(1.25,51.4,.95),q),28,shake=.02+(.04*math.exp(-w*5) if w>0 else 0),t=t,f=7,focus=(.6,51,1))
    return fr
def s_win(d):
    R=berlin('N',g=0);k=keeper();m=last();r,A=note(.30)
    def fr(t):
        bounce(R,t,.22,2.4);k.at(.1,40,0,.05*abs(math.sin(t*7))).pose('idle',t,look=(0,-6));h=k.near('Head',(-.40,-.12,.26+.02*math.sin(t*9)));k.reach('R',h,(-1,.1,-.4));k.reach('L',k.near('Head',(.38,-.05,.28)),(1,.1,-.3));k.grip((1.,.5));r.location=h+Vector((-.02,-.07,.22));r.rotation_euler=(0,math.radians(-8+5*math.sin(t*9)),math.radians(-6));k.feel('laugh' if t>.25 else 'shout');m.at(1.15,43.6,20).pose('dejected',t);m.feel('sad');q=ease(t/d);cam(mix((-.35,36.3,1.5),(.0,36.9,1.6),q),mix((.0,40,1.42),(0,40,1.48),q),30,shake=.012,t=t,f=5,focus=(0,40,1.6))
    return fr
def cover():
    kib.FOG[0]=None;sky('#9fd0ff','#1f6fd0',.7);cyc('#1f78e0');light('AREA',(-2.6,-3.2,3.6),(0,0,1.3),250,'#fff4e2',2.);light('AREA',(2.8,1.2,2.6),(0,0,1.3),190,'#d5e8ff',1.4,shadow=False);k=keeper();m=last();r,A=note(.31);sw=sweat(m)
    k.at(-.27,-.2,6).pose('idle',.3,look=(-4,0));k.feel('smug');h=k.near('Spine01',(.06,-.42,.0));k.reach('R',h,(-1,.2,-.8));r.location=h+Vector((.03,-.10,.15));r.rotation_euler=(math.radians(-8),math.radians(-6),math.radians(-4));m.at(.44,.5,-12).pose('idle',.6,look=(-14,0));m.feel('worry');sw(.4);cam((.05,-3.2,1.46),(.05,0,1.58),38,f=5,focus=(-.2,-.2,1.5))
def shots(T,word):
    s=lambda i:T[i]['s'];w=word;end=T['l8']['e']+1.35
    C=[('sock',s_sock,0),('where',s_where,s('l2')-.1),('note',s_note,w('l2','somebody')-.08),('read',s_read,s('l3')-.08),('dive1',s_dive1,s('l4')-.08),('dive2',s_dive2,(s('l4')+T['l4']['e'])/2+.15),('last',s_last,s('l5')-.1),('notlist',s_notlist,w('l5','And')-.06),('anyway',s_anyway,s('l6')-.08),('ages',s_ages,w('l6','For')-.1),('watch',s_watch,s('l7')-.08),('knows',s_knows,w('l7','And')-.08),('save',s_save,s('l8')-.3),('win',s_win,T['l8']['e']+.25)]
    return [(n,f,a,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a) in enumerate(C)]
