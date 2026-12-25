# 003 · Football on the Moon. The numbers are in e003_moon.json (gravity 1.62, no air).
from sets import *
SK=['#f0c8a2','#7d4c31','#eab58c','#f4d3b4','#c98e62','#eebf97'];HR=['#3a2416','#1a1210','#5b3a1f','#1c1a1a','#1b1310','#6b4a2c'];BD=['toon-p1','toon-p3','toon-p6','toon-p5','toon-d3','toon-p2']
def a(i,team=WHITE_,n=None): return Astro(BD[i%6],team,skin=SK[i%6],hair=HR[i%6],number=n)
E1=((-150,330,150),62)
def base(sun=(-9,-12,8),pit=True,ep=E1,**k): space(sun,**k);moonland(pit);earth(*ep)
def s_high(d):
    base((9,-14,9),ep=((-330,70,120),52));goal(52.5,1);m=a(1,n=9);D_=[a(0,ORNG_,5),a(2,ORNG_,4),a(3,ORNG_,1)];b=Ball('ball_modern',r=.13);w=flat('#ffe14a',1.15);r=[Trail([(-.95,46.9,.02),(-.95,46.9,4.6)],.03,'#ffe14a',1.15)]+[box((.05,.36,.05),w,(-.95,46.9+.18,z)) for z in(1,2,3,4)];T=[title3d(f'{z}M',.42,(-.95,47.62,z),'#ffe14a','#5b4300',.05,rot=(90,0,90)) for z in(1,2,3,4)];hit=Vector((.2,50.3,4.78));du=Dust(34,3)
    def fr(t):
        z=hop(t+.62,3.05);m.at(0,49.55,205,z).pose('mocap_header_stand',.42+.42*rng(t,.55,1.75)+.2*rng(t,1.75,3),loop=False,look=(8,8-14*rng(t,1.1,1.5)));m.feel('grin' if t<1.0 else 'shout' if t<1.55 else 'laugh')
        c=1.32
        if t<c: p=Vector((1.2,42.6,4.0)).lerp(hit,t/c);p.z+=.55*4*(t/c)*(1-t/c)*.5
        else: k=rng(t,c,c+.75);p=hit.lerp(Vector((.6,53.8,1.4)),k)
        spin(b,p,t);[setattr(o,'hide_render',t<.18+.12*i) for i,o in enumerate(r[1:])];r[0].at(out(rng(t,.05,.7)));[show(o,t>.2+.12*i) for i,o in enumerate(T)]
        for i,g in enumerate(D_): g.at((.75,-.55,.1)[i],(48.6,50.6,51.9)[i],(40,60,0)[i]).pose('ready_shuffle',t+i,look=((-20,30,-10)[i],16));g.feel('shock')
        du.at((0,49.5,0),t+.62,1.3);q=ease(t/d);cam(mix((9.6,47.0,1.05),(8.4,47.9,1.7),q),mix((0,48.7,2.75),(0,49.6,2.95),q),mix(27,29,q),shake=.015,t=t,f=6,focus=(0,49.5,3))
    return fr
def spin(b,p,t,w=9): b.at(p,(.18,.1,1,t*w));return b
def s_scales(d):
    lab();u=dict(skin=SK[1],hair=HR[1]);k=Man('toon-p3',shirt='#ffd21c',trim='#1f8a3b',shorts='#2450b5',socks='#f4f4f2',boots='#17181b',**u);m=Astro('toon-p3',WHITE_,**u);W_=mat('#f2f4f8',.3,key='sc');Y=[]
    for x,c,tn in ((-.78,'#3f9d45','75'),(.78,'#9a9aa2','12')): cyl(.66,.12,mat(c,.95,key='gr'+c),(x,0,.06),seg=40);box((.52,.44,.07),W_,(x,-.02,.155),bev=.03);Y.append(title3d(tn+' KG',.44,(x,-.62,.42),'#ffffff','#0b2f4a',.05,rot=(78,0,0)))
    e=earth((-.78,.7,2.62),.26);n=sph(.24,mat(tex=tx('moon'),rough=1,spec=0,glow=.25,key='mn2'),(.78,.7,2.62),seg=24)
    def fr(t):
        k.at(-.78,0,4,.19).pose('idle',t,look=(0,-16));k.feel('flat');m.at(.78,0,-4,.19).pose('idle',t+1,look=(0,-14));m.feel('oh' if t<.75 else 'grin');s=out(rng(t,.05,.25));Y[0].scale=(max(.01,s),)*3;s=out(rng(t,.5,.72));Y[1].scale=(max(.01,s),)*3;show(Y[1],t>.5);q=ease(t/d);cam(mix((-.25,-5.4,1.55),(.25,-5.1,1.5),q),(0,0,1.32),23,f=9)
    return fr
def lab(): kib.FOG[0]=None;sky('#7fd8f2','#1b98cf',1.);cyc('#1ca6d9');light('AREA',(-3.5,-3,5),(0,0,1.3),420,'#ffffff',2.4);light('AREA',(4,-2,2.5),(0,0,1.3),120,'#d5f0ff',2.,shadow=False)
def s_over(d):
    base((-7,-13,9));goal(52.5,1);A=[a(3,ORNG_,10),a(4,WHITE_,7),a(5,ORNG_,3)];du=[Dust(34,i) for i in range(3)]
    def fr(t):
        for i,m in enumerate(A):
            t0=(-1.25,-.1,-2.6)[i];h=(3.2,3.0,3.3)[i];T=2*math.sqrt(2*h/G_MOON);x=t-t0;z=hop(x,h);u=min(1.12,max(0,x/T));y0,y1=((55.2,49.3),(54.9,50.4),(49.9,55.6))[i];m.at((-1.0,1.35,2.6)[i],mix(y0,y1,min(1,u)),(0,0,180)[i],z).pose('mocap_idle_relaxed' if u<1 else 'idle',t+i,look=(0,-6),mixin=[('mocap_shirt_hold',.4,.0,('Arm',))]);m.feel(('smug','happy','grin')[i]);du[i].at((m.root.location.x,mix(y0,y1,1.),0),x-T,.9)
        q=ease(t/d);cam(mix((.5,43.6,.9),(-.1,44.4,1.5),q),mix((.2,51.5,2.5),(-.1,51.3,2.2),q),mix(27,28,q),shake=.015,t=t,f=7,focus=(-.6,51.5,2.5))
    return fr
def s_kick(d):
    base((8,14,9),ep=((60,-360,170),60));goal(-52.5,-1);k=a(2,ORNG_,1);b=Ball('ball_modern',r=.12);du=Dust(34,4)
    def fr(t):
        c=.80;k.at(.02,-47.9,180).pose('mocap_kick_l',1.40+(t-c)*.95,loop=False);k.feel('angry' if t<c+.1 else 'shout');w=t-c;p=Vector((0,-45.65,.13)) if w<0 else Vector((.55*w,-45.65+4.6*w,.13+5.6*w));spin(b,p,max(0,w));du.at((0,-45.5,0),w,1.5);q=rng(t,0,d);cam((1.35,-41.9,.55),(.25,-46.6,mix(1.05,1.05+2.6*ease(rng(t,c,d)),1)),29,shake=.02,t=t,f=4,focus=(0,-47,1.2))
    return fr
def s_up(d):
    base((-9,-12,9),ep=((-70,250,95),70));b=Ball('ball_modern',r=.62);n=[title3d(str(i),1.25,(0,0,0),'#ffffff','#0b2145',.10) for i in range(1,27)];s_=title3d('SECONDS',.46,(0,0,0),'#ffe14a','#4a3700',.06)
    def fr(t):
        z=mix(74,140,ease(t/d));p=Vector((0,mix(-10,40,t/d),z));spin(b,p,t,2.4);k=min(25,int(26*rng(t,.12,1.45)));cam((p.x+1.5,p.y-6.6,p.z+2.5),(p.x-.2,p.y+3.2,p.z-1.25),24,f=14,focus=p)
        for i,o in enumerate(n): show(o,i==k);o.location=(p.x-.05,p.y+.6,p.z+1.78)
        s_.location=(p.x-.05,p.y+.6,p.z+.98)
    return fr
def s_five(d):
    space((-9,-6,9),far=1700);O=moonland(False,ups=1.6);earth((-150,900,360),110);m=mat(tex=tx('pitch'),rough=1,spec=0,key='pm5');Y0=-230
    for i in range(5): plane(121,84,m,(0,Y0+i*112,.6),(0,0,90))
    [setattr(o.location,'z',-2.) for o in O];n=[title3d(str(i+1),46,(-6,Y0+i*112-6,16),'#ffe14a','#4a3700',3.,rot=(62,0,0)) for i in range(5)];P=[Vector((8,Y0-48+555*i/80,2+4*139*(i/80)*(1-i/80)*.62)) for i in range(81)];tr=Trail(P,1.9,'#ffffff',1.15);b=Ball('ball_modern',r=7.)
    def fr(t):
        u=ease(rng(t,.0,1.55));tr.at(u);i=min(79,int(u*80));p=P[i].lerp(P[i+1],u*80-i);spin(b,p,t,5)
        for j,o in enumerate(n): on=u>(j+.62)/5;show(o,on);s=out(rng(u,(j+.62)/5,(j+.62)/5+.12));o.scale=(max(.01,s),)*3
        q=ease(t/d);cam(mix((-90,-520,190),(-120,-560,250),q),mix((0,40,10),(0,60,20),q),mix(27,25,q),f=16)
    return fr
def s_wall(d):
    base((-9,-12,9));goal(52.5,1);W_=[a(i,ORNG_,(4,5,6)[i]) for i in(0,1,2)];k=a(4,WHITE_,10);b=Ball('ball_modern',r=.13);g=a(5,ORNG_,1);tr=Trail([(1.,29+i*.5,.13+.062*i*.5*1.0) for i in range(30)],.02,'#ffffff',1.,.5)
    def fr(t):
        c=.34;w=t-c;hit=.74;k.at(.98,26.75,180).pose('mocap_kick_l',1.40+w*.8,loop=False);X=(.98,29.,.13);T_=Vector((1.02,38.75,1.74))
        p=Vector(X) if w<0 else Vector(X).lerp(T_,w/(hit-c)) if t<hit else T_+Vector((-1.1*(t-hit),-3.2*(t-hit),1.5*(t-hit)-.81*(t-hit)**2));spin(b,p,min(t,hit)+.3*max(0,t-hit),16);tr.at(rng(t,c,hit)*.66)
        for i,m in enumerate(W_):
            x=(.38,1.02,1.66)[i];v=max(0,t-hit) if i==1 else 0;m.at(x,39.+v*1.15,0,.25*v*(1.6-v*.3) if v else 0).pose('ready_shuffle' if i!=1 or v==0 else 'dejected',t+i,lean=-20*min(1,v*1.4) if v else 0,look=(0,0) if i==1 else ((-40 if i==0 else 40)*ease(rng(t,hit+.1,hit+.5)),0));m.feel(('shock' if v else 'worry') if i==1 else ('laugh' if t>hit+.35 else 'worry'))
        g.at(-.8,51.6,0).pose('ready_shuffle',t);q=ease(t/d);cam(mix((1.65,31.2,1.55),(1.5,34.6,1.62),q),mix((.95,39.5,1.35),(1.02,40.,1.55),q),mix(27,30,q),shake=.012+(.04*math.exp(-max(0,t-hit)*7) if t>hit else 0),t=t,f=5,focus=(1,39,1.5))
    return fr
def s_noair(d):
    space((-8,-10,8),e=3.3);earth((-46,130,30),34);b=Ball('ball_modern',r=.62,rough=.3);T=title3d('NO AIR',1.0,(0,1.2,1.72),'#ffffff','#7a1420',.12)
    def fr(t): spin(b,(0,0,0),t,5.5);s=out(rng(t,.08,.3));T.scale=(max(.01,s),)*3;q=ease(t/d);cam(mix((.5,-6.6,.7),(-.4,-6.0,.6),q),(0,0,.5),29,f=9,focus=(0,0,0))
    return fr
def s_slide(d):
    base((9,12,9),ep=((-60,-330,130),62));m=a(0,ORNG_,5);v=a(3,WHITE_,11);b=Ball('ball_modern',r=.13);du=[Dust(26,i,r=.022) for i in range(6)];X=-18.;Y=-30.
    sg=[title3d(w,.95,(X-2.5,Y+y,1.35),'#ffe14a','#12305f',.08,rot=(90,0,180)) for w,y in (('5 METRES',5.),('10 METRES',17.),('20 METRES',30.),('30 METRES',43.),('40 METRES',56.))]
    def fr(t):
        s_=2.+25.5*t-.6*t*t;y=Y+s_;m.at(X,y,180,-.02).pose('mocap_sliding_tackle',min(1.02,.55+t*.6),loop=False,inplace=True,look=(10*math.sin(t*3),4));m.feel('angry' if t<.55 else 'worry' if t<1.25 else 'shock')
        spin(b,(X-.5+t*1.4,Y+2.5+t*1.5,.13),t);v.at(X-.1,Y+3.2-t*1.6,0,hop(t+.55,1.7)).pose('mocap_celebrate_jump',.5+t*.3,loop=False);v.feel('shock')
        for i,q in enumerate(du): u=(t*1.9+i/6)%1.;q.at((X+.1*math.sin(i*2.),y-.2-u*9,0),u*.9,1.3)
        cam((X+1.55,y+3.7,.95),(X-.25,y-.35,.78),25,shake=.03,t=t*1.5,f=5,focus=(X,y,.6))
    return fr
def whistle(): r=D.objects.new('wh',None);kib.S.collection.objects.link(r);m=mat('#ffd21c',.3,key='whs');cyl(.026,.032,m,(0,0,0),(0,90,0),parent=r,seg=20);box((.022,.05,.02),m,(0,.035,.014),parent=r);return r
REF=dict(WHITE_,shirt='#1b1d24',shorts='#1b1d24',socks='#1b1d24',legs='#1b1d24',boots='#f4f4f4',gloves='#f4f4f4',trim='#ffd21c',second='#ffd21c')
def s_ref(d):
    base((-8,-13,9));r=Astro('toon-p5',REF,skin='#f0c8a2',hair='#6b4a2c');A=[a(i,(WHITE_,ORNG_)[i%2],i+2) for i in range(4)];b=Ball('ball_modern',r=.13);wh=whistle()
    def fr(t):
        r.at(0,10,0).pose('idle',t,look=(0,-3));T=r.near('Head',(-.02,-.36,.055));k=ease(rng(t,.05,.5));r.reach('R',r.joint('RightHand').lerp(T+Vector((-.07,-.02,-.17)),k),(-1,.2,-.6));r.gear();wh.location=T if k>.9 else r.joint('RightHand')+Vector((.03,-.08,.07));r.feel('think' if t<.62 else 'oh' if int(t*7)%2 else 'angry')
        for i,m in enumerate(A): tt=t+i*.9;m.at((-1.9,1.7,-1.1,2.6)[i]+.5*math.sin(tt*.8),(15,16.4,19,20)[i],(200,150,190,170)[i],hop(tt%2.3,1.0)).pose('mocap_run',t*.55+i,speed=1.)
        spin(b,(.4+.8*math.sin(t*1.1),17.4,.4+hop((t+.3)%2.2,.9)),t);q=ease(t/d);cam(mix((.42,7.75,1.62),(.12,8.15,1.66),q),(0,10,1.60),mix(33,36,q),shake=.012,t=t,f=3.4)
    return fr
def s_mute(d):
    base((-8,-13,9));r=Astro('toon-p5',REF,skin='#f0c8a2',hair='#6b4a2c');A=[a(i,(WHITE_,ORNG_)[i%2],i+2) for i in range(5)];b=Ball('ball_modern',r=.13);cd=box((.10,.006,.15),flat('#ff2f2f',1.1))
    def fr(t):
        r.at(0,10,0,hop((t*1.15)%1.0,.18)).pose('idle',t,look=(6*math.sin(t*6),2));h=r.near('Spine01',(-.40,-.16,.80+.05*math.sin(t*14)));r.reach('R',h,(-1,.4,-.4));r.reach('L',r.near('Spine01',(.42+.06*math.sin(t*11),-.30,.30)),(1,.4,-.6));r.gear();cd.location=h+Vector((-.01,-.02,.17));r.feel('shout' if int(t*8)%3 else 'talk')
        for i,m in enumerate(A): tt=t+i*.77;m.at((-1.6,1.55,-2.3,2.6,.4)[i]+.6*math.sin(tt*.9),(12.6,13.4,16,17,19)[i]+.4*math.cos(tt),(205,150,190,165,180)[i]+12*math.sin(tt),hop(tt%2.4,1.1)).pose(('mocap_run','mocap_jog')[i%2],t*.55+i)
        spin(b,(.3+1.3*math.sin(t*1.1),14.6,.35+hop((t+.3)%2.2,1.)),t);q=ease(t/d);cam(mix((-.35,7.4,1.5),(-.9,4.6,2.2),q),mix((0,10,1.62),(0,11.5,1.45),q),mix(33,28,q),shake=.012,t=t,f=5,focus=(0,10,1.5))
    return fr
def s_carry(d):
    base((-8,-13,9));goal(52.5,1);r=Astro('toon-p5',REF,skin='#f0c8a2',hair='#6b4a2c');A=[a(i,(WHITE_,ORNG_)[i%2],i+2) for i in range(6)];b=Ball('ball_modern',r=.15);du=Dust(34,2);cd=box((.12,.006,.18),flat('#ff2f2f',1.1))
    def fr(t):
        r.at(.1,41.2,0,hop((t*.9+.2)%1.3,.34)).pose('idle',t);h=r.near('Spine01',(-.2,-.05,.80));r.reach('R',h,(-1,.4,-.2));r.reach('L',r.near('Spine01',(.3,-.05,.78)),(1,.4,-.2));r.gear();cd.location=h+Vector((-.02,-.02,.19));r.feel('shout')
        for i,m in enumerate(A): tt=t+i*.61;an=i/6*6.28+t*.55;m.at(.1+3.1*math.cos(an),41.4+3.0*math.sin(an),math.degrees(an)+180,hop(tt%2.5,1.25)).pose('mocap_run' if i%2 else 'celebrate_airplane' if False else 'mocap_jog',t*.55+i);m.feel('laugh' if i%2 else 'grin')
        an=t*.55+.5;spin(b,(.1+3.3*math.cos(an),41.4+3.2*math.sin(an),.3+hop((t+.6)%2.2,1.)),t);q=ease(t/d);cam(mix((-1.6,31.8,5.2),(-.6,31.6,6.1),q),(.1,41.4,1.0),26,shake=.012,t=t,f=8)
    return fr
def s_bar(d):
    base((-9,-12,9),ep=((26,330,112),58));goal(52.5,1);k=a(4,WHITE_,10);g=a(5,ORNG_,1);A=[a(0,WHITE_,8),a(2,WHITE_,6)];b=Ball('ball_modern',r=.15);du=Dust(34,4)
    def fr(t):
        c=.62;w=t-c;k.at(.02,38.4,180).pose('mocap_kick_l',1.40+w*.8,loop=False);p=Vector((0,40.65,.15)) if w<0 else Vector((.2*w,40.65+10.5*w,.15+5.2*w));spin(b,p,max(0,w),7);du.at((0,40.7,0),w,1.6);b.o.scale=(.15*(1+max(0,w)*.6),)*3
        g.at(-.2,51.6,0).pose('ready_shuffle' if t<1.0 else 'idle',t,look=(0,40*ease(rng(t,c+.1,c+.8))))
        for i,m in enumerate(A): f=ease(rng(t,1.35,1.9));m.at((-1.55,1.7)[i],(42.6,43.4)[i],mix((165,195)[i],(20,-22)[i],f)).pose('idle',t+i,look=(0,30*ease(rng(t,c+.1,c+.6))*(1-f)));m.feel('flat')
        q=ease(rng(t,.3,d));cam(mix((1.0,34.3,1.0),(.7,34.0,1.35),q),mix((.1,46,1.5),(.15,50,5.6),ease(rng(t,c,c+1.0))-.75*ease(rng(t,1.55,2.2))),mix(28,25,q),shake=.015,t=t,f=6,focus=(0,42,1.4))
    return fr
def s_fetch(d):
    space((-11,-3,6),e=3.4);moonland(True,seed=11,ups=1.1);earth((-28,430,104),96,turn=1.2);k=a(4,WHITE_,10);b=Ball('ball_modern',r=.85);b.at((0,110,3.55),(1,.3,0,.6));fp=[obj(mesh([(-.09,-.16,0),(.09,-.16,0),(.09,.16,0),(-.09,.16,0)],[(0,1,2,3)]),mat('#77777f',1,spec=0,key='fpr'),(0,0,-5)) for _ in range(26)]
    def fr(t):
        T=1.55;v=2.9;n=int((t+.5)/T);z=hop((t+.5)%T,.49);y=66+v*t;st=t>d-1.0;k.at(-.3+.25*math.sin(y*.3),y,180 if not st else mix(180,28,ease(rng(t,d-1.0,d-.55))),z if not st else hop(min((t+.5)%T,T),.49)*(1-rng(t,d-1.,d-.8)));k.pose('mocap_slump_walk' if not st else 'idle',t*1.,look=(0,-8 if not st else 2));k.feel('sad')
        for i,o in enumerate(fp): yy=y-.5-i*1.1;o.location=(-.3+.25*math.sin(yy*.3)+(.12 if i%2 else -.12),yy,.012)
        q=ease(t/d);cam(mix((1.7,58.2,1.2),(2.6,55.6,3.2),q),mix((-.3,74,1.6),(-.6,82,6.6),q),mix(31,27,q),shake=.01,t=t,f=10,focus=(0,y,1.2))
    return fr
def cover():
    space((-7,-12,9),e=3.4,fill=1.2);moonland(True,seed=5);earth((92,250,86),62,turn=.6);m=a(1,n=9);m.at(-.06,0,8,.44).pose('mocap_header_stand',.62,loop=False,look=(-2,9));m.feel('grin');b=Ball('ball_modern',r=.14);b.at((.70,-.30,2.20),(.3,.2,1,.8));light('AREA',(.6,-2.6,2.9),(-.1,0,2.4),55,'#fff4e2',1.2,shadow=False);cam((.22,-4.4,2.42),(.10,0,2.26),32,f=8,focus=(0,0,2.1))
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('fetch')+1.15
    C=[('high',s_high,0),('scales',s_scales,s('weigh')-.07),('over',s_over,4.62),('kick',s_kick,s('kick')-.06),('up',s_up,9.35),('five',s_five,11.32),('wall',s_wall,s('curl')-.06),('noair',s_noair,15.95),('slide',s_slide,s('slide')-.05),('ref',s_ref,s('ref')-.05),('mute',s_mute,21.55),('carry',s_carry,s('carry')-.10),('bar',s_bar,s('fetch')-.06),('fetch',s_fetch,29.5)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
