# 004 · Born with a number on your back (block world fable). Real fact behind the ending: clubs keep number 12 for the fans.
from blocks import *
RED='#d8232f';ME=dict(skin='#f2c79a',shirt=RED,pants='#2b3550',num=12,hair='short',hairc='#7a4320')
def me(**k): return Blok(**{**ME,**k})
def town(road=True):
    day();studs(160,160,'green');[cloud(*q) for q in((-22,60,24,2.2),(14,66,29,2.6),(30,58,21,1.8),(-4,72,20,1.5))]
    if road: box((5.2,120,.06),P_('#6a707c'),(0,10,.02));[box((.18,1.6,.02),P_('#ffffff'),(0,-20+i*4,.06)) for i in range(16)];[box((1.5,120,.12),P_('#d9d3c4'),(q*3.4,10,.05)) for q in(-1,1)]
    C=['#f3c97a','#8fc9e8','#f2a48c','#b7dba0','#d9b8e8','#f6e3b0','#9fd6cf'];R=['#c2453c','#3d5a9e','#7a4a2c','#c2453c','#4a7a46']
    for i in range(7):
        for q in(-1,1): house(q*8.2,-2+i*7.6,6,5.4,4.2+((i*3+q)%3)*.7,C[(i*2+(q>0)*3)%7],R[(i+(q>0))%5],face=-90*q)
        tree(4.9*(1 if i%2 else -1),1.8+i*7.6,.8)
def walkers(n=6,seed=2,nums=(7,10,3,8,5,9,2,11,6,4)):
    g=random.Random(seed);W_=[]
    for i in range(n): W_.append((Blok(skin=g.choice(SKN),shirt=g.choice(['#2f6fd0','#2ea36b','#f2a81d','#8a4bc2','#e2574c','#2aa6b8']),pants=g.choice(['#2b3550','#3c3f4a','#54412f']),num=nums[i%10],hair=HRS[i%5],hairc=g.choice(HRC)),(3.1 if i%2 else -3.1)+g.uniform(-.35,.35),g.uniform(0,1)))
    return W_
def s_born(d):
    day('#ffe3c4','#f7c79c',(-5,-9,10),2.5);studs(40,40,'sand');box((26,.3,9),P_('#9fd0ea'),(0,6.2,4.5));box((26,.32,.35),P_('#f4f4f4'),(0,6.1,1.2));N=(7,10,4,9,12);B=[];C=('#4fa8e8','#f2b51d','#4fb866','#e86a92','#d8232f');up=Matrix(((-1,0,0),(0,0,1),(0,1,0))).to_quaternion();[box((1.9,.22,1.7),P_('#d6f0ff',.1),(x,5.96,4.6)) for x in(-4.4,0,4.4)]
    for i,n in enumerate(N):
        x=-4.4+i*2.2;y=2.;[box((.09,2.0,.09),P_('#f4f4f4'),(x+q*.70,y,z)) for q in(-1,1) for z in(.62,1.10)];[box((.07,.07,.5),P_('#f4f4f4'),(x+q*.70,y-.86+k*.246,.86)) for k in range(8) for q in(-1,1)];[box((1.4,.09,.09),P_('#f4f4f4'),(x,y+q*1.0,z)) for q in(-1,1) for z in(.62,1.10)];[box((.07,.07,.5),P_('#f4f4f4'),(x-.52+k*.26,y+1.0,.86)) for k in range(5)];[box((.12,.12,1.3),P_('#f4f4f4'),(x+a*.70,y+b*1.0,.62)) for a in(-1,1) for b in(-1,1)];box((1.34,1.94,.28),P_('#e9dcc0'),(x,y,.60),bev=.08)
        b=Blok(skin=SKN[(i*2)%5],shirt=C[i],pants=C[i],num=n,hair='short',hairc=HRC[i%6],scale=.62,face='baby',shoes=C[i]);b.root.rotation_mode='QUATERNION';b.root.rotation_quaternion=up;B.append((b,x,y))
    def fr(t):
        for i,(b,x,y) in enumerate(B): w=math.sin(t*5+i*1.7);b.set((150+10*w,26),(150-10*w,26),6+9*w,6-9*w,hd=(24*math.sin(t*1.6+i),0),bz=.0,ls=9);b.root.location=(x,y-.85,.88)
        q=ease(rng(t,0,d));cam(mix((-3.9,-1.5,4.6),(4.35,-.55,4.0),q),mix((-3.9,2.0,.8),(4.42,1.9,.85),q),mix(27,33,q),f=6,shake=.01,t=t)
    return fr
def s_job(d):
    town();W_=walkers(9)
    def fr(t):
        for i,(b,x,p) in enumerate(W_): s_=1 if i%3 else -1;b.at(x*.86,(i*3.1-6)+t*1.9*s_,180 if s_>0 else 0).pose('walk',t,p*3)
        cam(mix((1.5,-14.5,2.6),(.3,-12.4,3.1),ease(t/d)),(0,8,1.7),29,f=8,shake=.015,t=t)
    return fr
def s_ones(d):
    town(False);box((40,14,.1),P_('#d9d3c4'),(0,0,.0));house(0,6,11,6,5.0,'#cfc6ae','#22345c',shop='BANK',door=False);box((2.6,.2,3.),P_('#7a4a2c'),(0,2.9,1.5));[cyl(.32,3.9,P_('#efe9da'),(x,2.3,1.95),seg=14) for x in(-4,-2.2,2.2,4)];A=[Blok(skin=SKN[1],shirt='#2ea36b',pants='#22242c',num=1,front='1',hair='short',glove='#ffffff'),Blok(skin=SKN[3],shirt='#f2a81d',pants='#22242c',num=1,front='1',hair='curly',hairc='#1d1512',glove='#ffffff')];th=Blok(skin=SKN[0],shirt='#33343c',pants='#33343c',hair='none',hat='beanie',hairc='#22232a',face='shock');sk=box((.6,.5,.7),P_('#c9b26a'),(0,0,-5),bev=.15)
    for b in A: b.feel('shout')
    def fr(t):
        x=ease(rng(t,.35,.75));th.at(mix(-3.2,-1.2,rng(t,0,.6)),-1.2,-78).pose('run' if t<.6 else 'idle',t);A[0].at(mix(-1.0,-.6,x),mix(1.7,1.0,x),mix(0,-50,x),.55*math.sin(3.14*rng(t,.35,.95))).pose('star',t);A[1].at(1.15,1.5,0).pose('star',t+.5);cam(mix((.5,-8.2,1.9),(.1,-7.4,1.8),ease(t/d)),(-.1,1.2,2.25),27,f=6,shake=.015,t=t)
    return fr
def s_fives(d):
    day('#2a2350','#141033',(-6,-9,10),.8);studs(40,40,'road');house(0,6,13,6,7,'#3a2a5e','#ff4fa0',shop='CLUB',door=False);box((2.6,.2,3.2),P_('#151324'),(0,2.9,1.6));light('AREA',(-3,-4,5),(0,1,1.5),420,'#ff9ad0',2);light('AREA',(4,-3,4),(0,1,1.5),300,'#7fb8ff',2,shadow=False);A=[Blok(skin=SKN[3],shirt='#17181f',pants='#17181f',num=5,front='5',hair='none',scale=1.22,face='bored'),Blok(skin=SKN[0],shirt='#17181f',pants='#17181f',num=5,front='5',hair='short',hairc='#1d1512',scale=1.22,face='bored')];k=Blok(skin=SKN[1],shirt='#2aa6b8',pants='#54412f',num=8,hair='spiky',scale=.80,face='flat')
    def fr(t):
        A[0].at(-.78,1.2,4).pose('cross',t);A[1].at(.80,1.2,-4).pose('cross',t+1);x=t%1.15;p=mix(-1.6,-.25,rng(x,0,.42)) if x<.42 else mix(-.25,-1.6,out(rng(x,.42,.9)));k.at(.02,p,180,.25*math.sin(3.14*rng(x,.42,.9))).pose('run' if x<.42 else 'cheer',t);cam(mix((1.9,-6.6,2.2),(1.3,-6.0,2.0),ease(t/d)),(0,.8,1.75),30,f=6,shake=.015,t=t)
    return fr
def s_nines(d):
    town(False);studs(30,30,'sand',(0,0,.03));box((3.4,3.4,1.),P_('#cfd3dc'),(0,3,.5),bev=.08);box((2.6,2.6,.9),P_('#dfe3ea'),(0,3,1.4),bev=.08);words3d('NUMBER 9',.46,flat('#22345c',1.),(0,1.66,1.42),depth=0);g=Blok(skin='#e8b93a',shirt='#e8b93a',pants='#d9a52c',num=9,front='9',ink='#a87812',hairc='#d9a52c',shoes='#d9a52c',hair='short',scale=1.5,face='proud');n=Blok(skin=SKN[2],shirt=RED,pants='#ffffff',num=9,front='9',hair='curly',hairc='#1d1512',face='smug');F=[Blok(skin=SKN[i],shirt=c,num=k,hair=HRS[i]) for i,c,k in((0,'#2f6fd0',7),(4,'#2ea36b',3))];ph=box((.10,.04,.2),P_('#17181f'),(0,0,-5),bev=.01)
    def fr(t):
        g.at(0,3,0,1.85).set((168,16),(20,20),14,-10,hd=(-10,-8));n.at(-1.35,-.55,14).pose('point',t);F[0].at(1.45,-.8,150).pose('cheer',t);F[1].at(2.1,.4,125).pose('cheer',t+.6);F[0].feel('grin');F[1].feel('grin');cam(mix((-1.3,-7.4,1.0),(.6,-7.0,1.4),ease(t/d)),(0,1.8,2.55),25,f=7,shake=.012,t=t)
    return fr
def s_tens(d):
    town();n=Blok(skin=SKN[1],shirt='#ffd21c',pants='#ffffff',num=10,front='10',ink='#22345c',hair='spiky',hairc='#2b2b33',face='smug');K=[Blok(skin=SKN[i%5],shirt=c,num=k,hair=HRS[i%5],hairc=HRC[i%6],scale=.60,face='grin') for i,(c,k) in enumerate((('#2f6fd0',6),('#2ea36b',4),('#e2574c',2),('#8a4bc2',11),('#2aa6b8',8),('#f2a81d',3)))];box((2.1,40,.05),P_('#b71f2c'),(0,8,.09));S_=[sph(.05,flat('#fff7c8',1.6),(0,0,-5),seg=6) for _ in range(5)]
    def fr(t):
        n.at(0,3.2-t*1.4,0).pose('walk',t);n.neck.rotation_euler.z=.25*math.sin(t*2)
        for i,k in enumerate(K): k.at((-1.12,1.12)[i%2]*(1+.10*(i//2)),1.5+(i//2)*1.25-t*.9,(-40,40)[i%2],.12*abs(math.sin(t*7+i))).pose('cheer',t+i)
        cam(mix((.9,-4.3,1.15),(.5,-4.0,1.2),ease(t/d)),(0,2.2,1.35),29,f=5,shake=.015,t=t)
    return fr
def s_me(d):
    town();m=me(face='smile');W_=walkers(4,5)
    def fr(t):
        for i,(b,x,p) in enumerate(W_): b.at(x,(i*3.4+4)+t*1.5,180).pose('walk',t,p*3)
        a=mix(178,-6,ease(rng(t,.62,1.12)));m.at(0,0,a).pose('idle',t,look=(0,0));m.feel('smile' if t<1.25 else 'blink' if t<1.36 else 'flat');cam(mix((.4,-4.5,1.75),(.15,-3.5,1.6),ease(t/d)),(0,0,1.32),32,f=3.4,shake=.012,t=t)
    return fr
def s_bench(d):
    town();bench(-3.3,2.,58);bench(0,1.6,0);m=me(face='bored');W_=walkers(5,8,(10,9,7,10,9));bd=[(box((.12,.16,.10),P_('#8d93a3'),(0,0,-5),bev=.03),x) for x in(1.25,1.5)]
    def fr(t):
        m.at(-.45,1.55,0,-.02).pose('sit',t,look=(18*math.sin(t*2.2),2));m.feel('bored' if t<.9 else 'flat')
        for i,(b,x,p) in enumerate(W_): s_=1 if i%2 else -1;b.at(s_*(-3.4+t*3.0)-i*.8*s_,3.1+.55*i,0).pose('walk',t,p*3);b.root.rotation_euler.z=math.radians(90 if s_>0 else -90)
        cam(mix((.9,-5.3,1.45),(.35,-4.6,1.35),ease(t/d)),(-.2,1.4,1.0),30,f=4,shake=.012,t=t)
    return fr
def s_school(d):
    day('#fff3dc','#ffe6b8',(-5,-8,10),2.0);studs(30,30,'sand');box((14,.3,7),P_('#f7e6b8'),(0,6,3.5));box((6.,.2,2.6),P_('#2c6e4f'),(0,5.8,2.9));words3d('1 + 11 = 12',.8,flat('#ffffff',1.),(0,5.68,2.9),depth=0);bench(1.7,-1.2,-22);m=me(face='bored',scale=.66);K=[]
    for r in range(3):
        for c in range(3): x=-2.6+c*1.55;y=4.2-r*1.75;box((1.15,.62,.08),P_('#c98f55'),(x,y+.35,.62),bev=.02);[box((.07,.07,.6),P_('#3c3f4a'),(x+a*.5,y+.35,.3)) for a in(-1,1)];k=Blok(skin=SKN[(r+c)%5],shirt=('#2f6fd0','#2ea36b','#f2a81d','#e2574c','#8a4bc2')[(r*2+c)%5],num=(7,10,9,3,8,5,11,4,6)[r*3+c],hair=HRS[(r+c*2)%5],hairc=HRC[(r*c)%6],scale=.62);box((.5,.5,.36),P_('#7f8694'),(x,y-.25,.18));K.append((k,x,y-.25))
    def fr(t):
        for i,(k,x,y) in enumerate(K): k.at(x,y,180,.06).pose('sit',t+i)
        m.at(1.55,-1.32,-14,.0).pose('sit',t,look=(0,6));cam(mix((3.3,-5.4,2.2),(3.0,-5.1,2.1),t/d),(.55,1.5,1.25),27,f=6)
    return fr
def s_party(d):
    day('#3a2a66','#1b1440',(-6,-9,10),.7);studs(30,30,'grey');box((16,.3,8),P_('#3b2a6b'),(0,6,4));light('AREA',(-3,-2,5),(0,2,1.),480,'#ffb0e0',2);light('AREA',(4,-1,4),(0,2,1.),360,'#8fd0ff',2,shadow=False);[sph(.2,P_(c,.3),(x,5.6,4.2+.35*math.sin(x*2)),seg=10) for x,c in zip((-4,-3,-2,-1,0,1,2,3,4),['#ff5a8a','#ffd21c','#4fd0ff','#7dff6a']*3)];bench(1.3,-1.2,-18);m=me(face='bored');K=[Blok(skin=SKN[i%5],shirt=c,num=n,hair=HRS[i%5],hairc=HRC[i%6],face='grin',hat='party' if i%2 else None) for i,(c,n) in enumerate((('#ffd21c',10),('#d8232f',9),('#2f6fd0',7),('#2ea36b',11),('#8a4bc2',8)))]
    def fr(t):
        for i,k in enumerate(K): k.at((-2.2,-.9,.4,1.7,-1.6)[i],(2.4,3.2,2.6,3.4,4.3)[i],(-10,10,0,-14,8)[i]).pose('dance',t,i*.7)
        m.at(1.15,-1.32,-12).pose('sit',t,look=(0,4));cam(mix((2.9,-6.0,2.0),(2.6,-5.6,1.9),t/d),(.35,1.2,1.35),28,f=6,shake=.01,t=t)
    return fr
def s_bday(d):
    day('#ffe3ee','#ffc4da',(-5,-9,10),2.2);studs(30,30,'sand');box((16,.3,8),P_('#ffd9e6'),(0,6,4));words3d('HAPPY BIRTHDAY 12',.68,flat('#d8232f',1.),(-.2,5.8,4.0),depth=0);box((2.4,1.3,.12),P_('#ffffff'),(-1.1,1.9,.95),bev=.03);[box((.12,.12,.95),P_('#ffffff'),(-1.1+a*1.05,1.9+b*.5,.47)) for a in(-1,1) for b in(-1,1)];cyl(.5,.34,P_('#8a4a2c'),(-1.1,1.9,1.18),seg=24);cyl(.51,.10,P_('#ffd0e0'),(-1.1,1.9,1.36),seg=24);CN=[(cyl(.028,.24,P_('#4fd0ff'),(-1.1+.3*math.cos(a),1.9+.3*math.sin(a),1.5),seg=8),sph(.045,flat('#ffd84a',1.8),(-1.1+.3*math.cos(a),1.9+.3*math.sin(a),1.67),(1,1,1.6),seg=8)) for a in(0,1.26,2.5,3.77,5.03)]
    n=Blok(skin=SKN[1],shirt='#ffd21c',pants='#ffffff',num=10,front='10',ink='#22345c',hair='spiky',hairc='#2b2b33',face='smug');K=[Blok(skin=SKN[i+2],shirt=c,num=k,hair=HRS[i+1],face='grin',hat='party') for i,(c,k) in enumerate((('#2f6fd0',7),('#2ea36b',9)))];bench(1.55,-1.0,-20);m=me(face='bored',hat='party')
    def fr(t):
        n.at(-1.1,3.05,0).set((8,6),(8,6),lean=16 if t>.35 else 6,hd=(0,6));n.feel('smug' if t<.4 else 'sing2' if t<.8 else 'grin');[show(f,t<.62) for _,f in CN];K[0].at(-2.6,2.7,-26).pose('cheer',t);K[1].at(.45,2.9,22).pose('cheer',t+.5);m.at(1.4,-1.12,-14).pose('sit',t,look=(24*ease(rng(t,.3,.7)),6));m.feel('bored' if t<.85 else 'sad');cam(mix((2.6,-6.2,2.1),(2.2,-5.4,1.9),ease(t/d)),(.05,1.2,1.5),28,f=6)
    return fr
# ---- the final
def ground(sky_=True,rows=9):
    if sky_: day('#9fc4f2','#2f6cc4',(-10,-12,16),2.8)
    pitch('pitch',False);goal(52.5,1);steps(-26,26,59.,rows);box((54,.3,1.2),P_('#22345c'),(0,57.8,.6));[words3d('KNOWITBALL',.78,flat('#ffffff',1.,fog=True),(x,57.6,.6),depth=0) for x in(-20,-12,-4,4,12,20)]
def board(txt='0 - 1',clock='89:00',loc=(0,70.6,11.5)):
    box((9.4,.5,4.2),P_('#14161e'),loc,bev=.1);words3d('TOWN        AWAY',.72,flat('#ffffff',1.),(loc[0],loc[1]-.3,loc[2]+1.35),depth=0);words3d(clock,.78,flat('#ffd21c',1.15),(loc[0],loc[1]-.3,loc[2]-1.45),depth=0);return words3d(txt,1.9,flat('#ff4b3a',1.2),(loc[0],loc[1]-.3,loc[2]+.05),depth=0)
SEAT=lambda x0,x1,rows=9: seats(x0,x1,59.,rows,z0=.12)
def players():
    H=[Blok(skin=SKN[(i*2)%5],shirt=RED,pants='#ffffff',num=n,front='KNOWITBALL',hair=HRS[i%5],hairc=HRC[i%6]) for i,n in enumerate((9,10,7))];A=[Blok(skin=SKN[(i+1)%5],shirt='#2f6fd0',pants='#22345c',num=n,hair=HRS[(i+2)%5],hairc=HRC[(i+1)%6]) for i,n in enumerate((4,5,1))];return H,A
def s_final(d):
    ground();board('0 - 1','88:00');F=Fans(SEAT(-24,24),poses=('sit','cheer'),face0='flat');H,A=players();b=Ball('ball_modern',r=.17)
    def fr(t):
        F.state(lambda i,x,y,p:('cheer' if (p*7+t*1.5)%1<.35 else 'sit',.0),t)
        for i,(h,a) in enumerate(zip(H,A)): h.at((-1.5,1.9,-3.4)[i],(44.5,41.8,38)[i]+t*2.0,180).pose('run',t,i);a.at((.2,3.4,-1.9)[i],(46.5,44,41)[i]+t*1.5,(170,20,150)[i]).pose('run',t,i+.4)
        b.at((-1.2,45.4+t*2.1,.17),(1,0,0,t*12));q=ease(t/d);cam(mix((-7,18,9),(-3,24,5.2),q),mix((0,60,5.4),(0,60,6.0),q),26,f=12,shake=.02,t=t)
    return fr
def s_quiet(d):
    ground();board('0 - 1','89:00');F=Fans(SEAT(-14,14,7),poses=('slump','sit'),face0='sad');m=me(face='sad');M=[Blok(skin=SKN[2],shirt=RED,num=12,hair='curly',hairc='#1d1512',face='sad'),Blok(skin=SKN[4],shirt=RED,num=12,hair='long',hairc='#c98a3a',face='cry')];H,A=players()
    [o[0].location.__setattr__('z',-9) for o in F.o if abs(o[0].location.x)<1.5 and o[0].location.y<59.5];Z=[(o,(-9 if (abs(o.location.x)<1.5 and o.location.y<59.5) else z)) for o,k,z,p in F.o]
    def fr(t):
        for o,z in Z: o.location.z=z
        m.at(0,58.95,0,.12).pose('slump',t);M[0].at(-.95,58.95,8,.12).pose('slump',t+1);M[1].at(.95,58.95,-8,.12).pose('slump',t+2);q=ease(t/d);cam(mix((3.2,52.4,3.4),(.7,54.4,2.2),q),mix((0,60.5,2.2),(0,59,1.5),q),mix(26,30,q),f=5,shake=.01,t=t)
    return fr
def hush(F,hide=1.6): return [(o,(-9 if (abs(o.location.x)<hide and o.location.y<59.5) else z)) for o,k,z,p in F.o]
def s_stand(d):
    ground();F=Fans(SEAT(-12,12,7),poses=('slump','sit'),face0='sad');Z=hush(F);m=me(face='sad');M=[Blok(skin=SKN[2],shirt=RED,num=12,hair='curly',hairc='#1d1512',face='sad'),Blok(skin=SKN[4],shirt=RED,num=12,hair='long',hairc='#c98a3a',face='sad')]
    def fr(t):
        for o,z in Z: o.location.z=z
        k=ease(rng(t,.18,.62));m.at(0,mix(58.95,58.80,k),0,mix(.12,.46,k));m.pose('slump' if k<.4 else 'idle',t);m.feel('sad' if t<.5 else 'flat')
        [x.at(p,58.95,f,.12).pose('slump',t+p,look=(l*ease(rng(t,.6,1.0)),-14*ease(rng(t,.6,1.0)))) for x,p,f,l in((M[0],-.95,8,46),(M[1],.95,-8,-46))];q=ease(rng(t,.1,d));cam(mix((-.9,54.0,1.15),(-.5,54.0,1.35),q),mix((0,59,1.35),(0,59,2.0),q),29,f=4,shake=.01,t=t)
    return fr
def s_sing(d):
    ground();F=Fans(SEAT(-12,12,7),poses=('slump','sit'),face0='flat');Z=hush(F);m=me(face='sing');M=[Blok(skin=SKN[2],shirt=RED,num=12,hair='curly',hairc='#1d1512',face='shock'),Blok(skin=SKN[4],shirt=RED,num=12,hair='long',hairc='#c98a3a',face='shock')]
    def fr(t):
        for o,z in Z: o.location.z=z
        m.at(0,58.75,0,.46).pose('sing',t);m.feel('sing' if int(t*5)%3 else 'sing2');[x.at(p,58.95,f,.12).pose('sit',t+p,look=(l,-16)) for x,p,f,l in((M[0],-.95,8,46),(M[1],.95,-8,-46))];q=ease(t/d);cam(mix((.5,55.0,1.75),(.2,55.7,2.05),q),mix((0,59,2.1),(0,59,2.25),q),mix(32,36,q),f=3.2,shake=.02,t=t)
    return fr
def rise(t,sp,x0=0.,r0=59.):
    """who is on their feet: it spreads out from our man"""
    def f(i,x,y,p):
        w=math.hypot(x-x0,(y-r0)*1.3)/sp+p*.22-t
        if w>0: return 'slump',0.
        k=-w
        if k<.28: return 'stand',.10*math.sin(3.14*k/.28)
        return ('sing' if (k*2.4+p)%1<.5 else 'sing2'),.05*abs(math.sin((t+p*.2)*5))
    return f
def s_row(d,A1=1.05,A2=2.35):
    ground();F=Fans(SEAT(-24,24),face0='sad');m=me(face='sing')
    def fr(t):
        F.state(rise(t+.35,3.2) if t<A1 else rise((t-A1)*3.2+1.4,3.4) if t<A2 else rise((t-A2)*5+4.4,6.),t);m.at(0,58.4,0,.46).pose('sing',t);m.feel('sing' if int(t*5)%3 else 'sing2')
        if t<A1: q=ease(t/A1);cam(mix((1.8,53.2,1.9),(1.3,53.6,2.0),q),(-.4,59,1.75),30,f=4,shake=.015,t=t)
        elif t<A2: q=ease(rng(t,A1,A2));cam(mix((-7.4,55.2,2.7),(-5.2,55.0,3.1),q),mix((-.6,59.6,2.1),(3.2,60.4,2.6),q),27,f=7,shake=.015,t=t)
        else: q=ease(rng(t,A2,d));cam(mix((3.,43.5,3.6),(0.,35.,6.6),q),(0,62,4.4),27,f=12,shake=.02,t=t)
    return fr
def s_backs(d):
    sky('#9fc4f2','#2f6cc4',1.);light('SUN',(10,14,16),(0,0,0),3.,'#fff3da',angle=.05);light('SUN',(-10,16,9),(0,0,0),1.0,'#cfe2ff',shadow=False);pitch('pitch',False);goal(52.5,1);steps(-26,26,59.,9);S2=terrace(-44,44,-60,10,face=1,crowd=('crowd_blue_0','crowd_blue_1'),each=15.);F=Fans(SEAT(-15,15,9),poses=('sing','sing2'))
    def fr(t):
        F.state(lambda i,x,y,p:(('sing' if (t*2.2+p)%1<.5 else 'sing2'),.05*abs(math.sin((t+p*.2)*5))),t);q=ease(t/d);cam(mix((5.5,73.6,9.2),(-4.6,72.4,8.8),q),mix((3.0,62,4.9),(-2.6,61,4.9),q),30,f=6,shake=.012,t=t)
    return fr
def s_twelve(d):
    sky('#9fc4f2','#2f6cc4',.9);light('SUN',(10,14,16),(0,0,0),2.7,'#fff3da',angle=.05);light('SUN',(-10,16,9),(0,0,0),.9,'#cfe2ff',shadow=False);pitch('pitch',False);goal(52.5,1);steps(-26,26,59.,4);b4=set(D.objects);steps(-26,26,59+4*1.05,5,z0=4*.62);B_=[o for o in D.objects if o not in b4];terrace(-44,44,-60,10,face=1,crowd=('crowd_blue_0','crowd_blue_1'),each=15.);F=Fans(SEAT(-15,15,9),poses=('sing','sing2'));C=[((-2.75,66.3,3.75),(-2.45,62.2,3.05)),((3.75,66.0,3.65),(3.3,62.2,3.0)),((.6,71.4,10.7),(.0,61.0,3.1))]
    def fr(t):
        i=0 if t<.74 else 1 if t<1.52 else 2;F.state(lambda i,x,y,p:(('sing' if (t*2.2+p)%1<.5 else 'sing2'),.05*abs(math.sin((t+p*.2)*5))),t);[setattr(o,'hide_render',i<2) for o in B_]
        for o,k,z,p in F.o: o.hide_render=i<2 and o.location.y>62.6
        a,b=C[i];u=t-(0,.74,1.52)[i];cam((a[0],a[1]-u*.4,a[2]),b,(38,38,27)[i],f=(3,3,9)[i],shake=.012,t=t)
    return fr
def s_won(d):
    ground();bt=board('1 - 1','90:00');bw=words3d('2 - 1',1.9,flat('#7dff6a',1.2),bt.location,depth=0);F=Fans(SEAT(-24,24),poses=('sing','cheer'));H,A=players();b=Ball('ball_modern',r=.17);n=H[0]
    def fr(t):
        c=.42;F.state(lambda i,x,y,p:(('cheer' if t>c+.3+p*.15 else 'sing'),(.22 if t>c+.3 else .05)*abs(math.sin((t+p*.2)*8))),t);k=rng(t,c,c+.34);n.at(-.7,45.6,180).pose('kick',(t-c+.32)*1.1) if t<c+.45 else n.at(-.7+ (t-c-.45)*2.4,45.6-(t-c-.45)*3.4,20).pose('cheer',t);n.feel('shout' if t<c+.4 else 'grin');p=Vector((-.45,46.3,.17)).lerp(Vector((2.5,54.1,1.7)),k);b.at(p,(1,.3,0,t*16));A[2].at(mix(0,1.5,k),51.4,-20,.5*math.sin(3.14*rng(t,c,c+.6))).pose('dive' if t>c+.08 else 'star',t);A[2].root.rotation_euler.y=math.radians(-62*k);[a.at(x,y,150).pose('sad' if t>c+.5 else 'run',t) for a,x,y in((A[0],1.8,47),(A[1],-2.6,48))];H[1].at(2.9,43,180).pose('cheer' if t>c+.4 else 'run',t);show(bt,t<c+.5);show(bw,t>=c+.5)
        cam(mix((-2.8,39.6,1.5),(-2.2,38.4,2.6),ease(t/d)),mix((.4,52,1.9),(.2,56,4.4),ease(rng(t,c+.2,d))),27,f=8,shake=.03 if t>c+.3 else .012,t=t*1.5)
    return fr
def s_since(d):
    town(False);box((60,26,.1),P_('#d9d3c4'),(0,-2,.0));box((16,3,9.5),P_('#e8e4d8'),(0,7,4.75),bev=.1);box((17,3.6,.7),P_('#b71f2c'),(0,7,9.7),bev=.1);box((4.4,.3,3.4),P_('#22345c'),(0,5.4,1.7));words3d('TOWN STADIUM',1.15,flat('#22345c',1.),(0,5.34,8.1),depth=0);box((4.0,.22,3.5),P_('#c9952c'),(0,5.42,5.45),bev=.08);box((3.6,.24,3.1),P_('#fdf6e4'),(0,5.38,5.45),bev=.03)
    sh=P_(RED);[box(s_,sh,l,r_,bev=.05) for s_,l,r_ in(((1.5,.16,1.75),(0,5.24,5.35),(0,0,0)),((.62,.15,.95),(-.95,5.24,5.72),(0,28,0)),((.62,.15,.95),(.95,5.24,5.72),(0,-28,0)))];words3d('12',1.1,flat('#ffffff',1.),(0,5.14,5.3),depth=0);[cloud(*q) for q in((-12,30,17,1.6),(11,34,20,1.9))];W_=[Blok(skin=SKN[i%5],shirt=RED,num=12,hair=HRS[i%5],hairc=HRC[i%6],scale=(.86,.86,.6,.86)[i]) for i in range(4)];m=me()
    def fr(t):
        for i,w in enumerate(W_): w.at((-2.6,2.3,-1.6,3.3)[i],(-.6,.2,-.4,-1.2)[i]+t*.55,180).pose('walk',t,i)
        m.at(.15,-1.4,180).pose('idle',t,look=(0,-20));q=ease(t/d);cam(mix((-1.0,-7.4,1.5),(.3,-5.0,3.0),q),mix((0,4,4.2),(0,5.4,5.3),q),mix(27,31,q),f=9,shake=.01,t=t)
    return fr
def s_us(d):
    ground();F=Fans(SEAT(-24,24),poses=('cheer','sing'));Z=hush(F,2.0);m=me(face='grin');M=[Blok(skin=SKN[2],shirt=RED,num=12,front='KNOWITBALL',hair='curly',hairc='#1d1512',face='grin'),Blok(skin=SKN[4],shirt=RED,num=12,front='KNOWITBALL',hair='long',hairc='#c98a3a',face='grin')];g=random.Random(4);CF=[(box((.13,.02,.09),flat(g.choice(['#ffffff','#ffd21c','#ff5a4a']),1.),(0,0,0)),g.uniform(-7,7),g.uniform(54.6,60),g.uniform(0,9),g.uniform(.8,1.5)) for _ in range(110)]
    def fr(t):
        F.state(lambda i,x,y,p:(('cheer' if (t*1.9+p)%1<.6 else 'sing'),.14*abs(math.sin((t+p*.2)*7))),t)
        for o,z in Z: (o.location.__setattr__('z',z) if z<0 else None)
        m.at(0,58.6,0,.12+.07*abs(math.sin(t*7))).set((60,64),(60,64),hd=(6*math.sin(t*3),-6));m.feel('grin' if t<1.0 else 'proud' if t<1.9 else 'grin');M[0].at(-.98,58.7,6,.12+.07*abs(math.sin(t*7+.4))).set((60,62),(165,14),hd=(8,-4));M[1].at(.98,58.7,-6,.12+.07*abs(math.sin(t*7+.9))).set((165,14),(60,62),hd=(-8,-4))
        for o,x,y,z,v in CF: h=(z-t*v)%9;o.location=(x+.3*math.sin(t*2+z),y,h);o.rotation_euler=(t*5+z,t*3+x,0)
        q=ease(t/d);cam((mix(.3,0,q),mix(55.1,46.8,q),mix(1.85,6.6,q**.62)),mix((0,58.6,1.62),(0,60.6,3.2),q),mix(33,29,q),f=5,shake=.012,t=t)
    return fr
def cover():
    kib.FOG[0]=None;sky('#e8584c','#b4202c',.9);cyc('#d63a3f');light('AREA',(-3,-3.4,4),(0,0,1.2),420,'#fff0dc',2.);light('AREA',(3,-1,3),(0,0,1.2),160,'#ffd0c8',1.6,shadow=False);bench(0,.35,0);m=me(face='sad',front='12');m.at(0,.28,0,-.02).pose('sit',.4,look=(0,8));cam((.0,-4.9,1.35),(0,0,1.32),33,f=6,focus=(0,0,1.3))
def shots(T,word):
    s=lambda i:T[i]['s'];e=lambda i:T[i]['e'];end=e('us')+1.3
    C=[('born',s_born,0),('job',s_job,s('job')-.12),('ones',s_ones,s('ones')-.1),('fives',s_fives,s('fives')-.06),('nines',s_nines,s('nines')-.1),('tens',s_tens,s('tens')-.08),('me',s_me,s('me')-.5),('bench',s_bench,s('bench')-.06),('school',s_school,s('school')-.06),('party',s_party,s('party')-.06),('bday',s_bday,s('bday')-.1),('final',s_final,s('final')-.4),('quiet',s_quiet,s('quiet')-.2),('stand',s_stand,s('stand')-.25),('sing',s_sing,word('stand','And')-.08),('row',s_row,s('row')-.1),('backs',s_backs,s('backs')-.15),('twelve',s_twelve,s('twelve')-.06),('won',s_won,s('won')-.4),('since',s_since,s('since')-.08),('us',s_us,s('us')-.2)]
    return [(n,f,a_,C[i+1][2] if i+1<len(C) else end) for i,(n,f,a_) in enumerate(C)]
