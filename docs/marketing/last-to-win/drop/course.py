# THE DROP (Harry, 27 Dec 2026: "all 20 teams falling down obstacle course to the bottom, first to bottom relegated, united palace are in the final 2").
# The course and its physics (pymunk). World: x 0-1080, y down, one screen wide and about seven screens deep. The drop is a fall down the table:
# TOP FOUR, EUROPE, MID TABLE, VAR CHECK, RELEGATION ZONE, then the CHAMPIONSHIP trapdoor. The run never looks at which club a ball is.
import math,random,pymunk
from pymunk import Vec2d as V
R=43;L,RR=46,1034;FPS=60;SUB=6;END=12460
ZONES=[(0,2750,'TOP FOUR'),(2750,5000,'EUROPE'),(5000,7150,'MID TABLE'),(7150,8450,'VAR CHECK'),(8450,END,'RELEGATION ZONE')]
def layout(rg):
    """every piece as plain data: the renderer draws from this same list"""
    P=[]
    a=P.append
    for x in(L,RR): a(dict(k='seg',a=(x,-900),b=(x,END+500),r=12,e=.4,wall=1))
    a(dict(k='gate',y=560,x0=L,x1=RR,open=.75))                                   # they start on a trapdoor
    for r in range(6):                                                             # footballs to bounce off
        y=1000+r*185;n=6 if r%2==0 else 5
        for q in range(n): a(dict(k='peg',c=(L+82+(q+(0 if n==6 else .5))*165,y),r=25,e=.75))
    a(dict(k='spin',c=(300,2290),n=4,l=175,w=11,s=2.1));a(dict(k='spin',c=(780,2290),n=4,l=175,w=11,s=-2.3));a(dict(k='peg',c=(540,2540),r=34,e=.8))
    for q,y in enumerate((2930,3290,3650,4010)):                                   # slides, a boot at the end of each
        if q%2==0: a(dict(k='seg',a=(L,y),b=(800,y+150),r=11,e=.25,f=.2));a(dict(k='boot',c=(985,y+262),s=-1,ph=q*.7))
        else: a(dict(k='seg',a=(RR,y),b=(280,y+150),r=11,e=.25,f=.2));a(dict(k='boot',c=(95,y+262),s=1,ph=q*.7))
    for q in range(5): a(dict(k='peg',c=(L+130+q*182,4480),r=25,e=.75))
    for x,s in((230,1),(540,-1),(850,1)): a(dict(k='spin',c=(x,4760),n=2,l=125,w=12,s=3.0*s))
    for x,y in((250,5200),(540,5330),(830,5200),(390,5520),(690,5520)): a(dict(k='bump',c=(x,y),r=62,e=1.25))      # bouncy drums
    a(dict(k='seg',a=(L,5720),b=(330,5880),r=11,e=.3,f=.2));a(dict(k='seg',a=(RR,5720),b=(750,5880),r=11,e=.3,f=.2))
    a(dict(k='spin',c=(540,6090),n=6,l=205,w=11,s=1.5))
    a(dict(k='seg',a=(540,6420),b=(300,6540),r=11,e=.3,f=.2));a(dict(k='seg',a=(540,6420),b=(780,6540),r=11,e=.3,f=.2))
    for x in(150,930): a(dict(k='spin',c=(x,6760),n=3,l=88,w=11,s=2.6 if x<540 else -2.6))
    for x in(380,540,700): a(dict(k='peg',c=(x,6800),r=25,e=.75))
    a(dict(k='seg',a=(L,7330),b=(330,7760),r=11,e=.2,f=.1));a(dict(k='seg',a=(RR,7330),b=(750,7760),r=11,e=.2,f=.1))       # the VAR funnel
    a(dict(k='seg',a=(330,7760),b=(330,8080),r=11,e=.2,f=.1));a(dict(k='seg',a=(750,7760),b=(750,8080),r=11,e=.2,f=.1))
    a(dict(k='var',y=8080,x0=330,x1=750,hold=.75))
    for r in range(4):
        y=8650+r*180;n=5 if r%2==0 else 6
        for q in range(n): a(dict(k='peg',c=(L+82+(q+(.5 if n==5 else 0))*165,y),r=25,e=.8))
    a(dict(k='goal',y=9560,w=330,amp=290,s=1.15,ph=0));a(dict(k='goal',y=9900,w=330,amp=290,s=1.35,ph=2.2))
    for x,s in((230,1),(540,-1),(850,1)): a(dict(k='spin',c=(x,10270),n=3,l=128,w=12,s=3.4*s))
    a(dict(k='seg',a=(L,10520),b=(430,10680),r=11,e=.3,f=.15));a(dict(k='seg',a=(RR,10760),b=(560,10940),r=11,e=.3,f=.15));a(dict(k='seg',a=(L,11060),b=(470,11230),r=11,e=.3,f=.15))
    for x,y in((720,11330),(300,11480),(560,11560),(830,11620)): a(dict(k='bump',c=(x,y),r=52,e=1.15))
    for x,y in((190,11180),(890,10900)): a(dict(k='bump',c=(x,y-250),r=56,e=1.3))
    a(dict(k='seg',a=(L,11780),b=(385,12080),r=11,e=.2,f=.1));a(dict(k='seg',a=(RR,11780),b=(695,12080),r=11,e=.2,f=.1))
    a(dict(k='spin',c=(540,11960),n=2,l=92,w=11,s=2.2))
    a(dict(k='seg',a=(385,12080),b=(385,END+400),r=11,e=.2,f=.1));a(dict(k='seg',a=(695,12080),b=(695,END+400),r=11,e=.2,f=.1))
    return P
import os
if os.environ.get("DROPV")=="2": from course2 import layout,ZONES      # the second course
def run(seed,maxt=60,rec=True):
    rg=random.Random(seed);S=pymunk.Space();S.gravity=(0,980);S.damping=.90;S.iterations=12;P=layout(rg);st=S.static_body;K=[];ev=[];T=[0.]
    def shp(s,e,f=.3,g=0): s.elasticity=e;s.friction=f;s.collision_type=2;S.add(s);s.pid=g;return s
    for i,p in enumerate(P):
        k=p['k']
        if k=='seg': shp(pymunk.Segment(st,p['a'],p['b'],p['r']),p['e'],p.get('f',.3),i)
        elif k in('peg','bump'): shp(pymunk.Circle(st,p['r'],p['c']),p['e'],.3,i)
        elif k=='gate': p['h']=[shp(pymunk.Segment(st,(p['x0'],p['y']),(p['x1'],p['y']),10),.2,.3,i)]
        elif k=='var': p['h']=[shp(pymunk.Segment(st,(p['x0'],p['y']),(p['x1'],p['y']),12),.2,.3,i)];p['t0']=None;p['t1']=None
        elif k=='spin':
            b=pymunk.Body(body_type=pymunk.Body.KINEMATIC);b.position=p['c'];b.angle=rg.uniform(0,6);b.angular_velocity=p['s'];S.add(b);K.append((i,b))
            for q in range(p['n']): an=q*2*math.pi/p['n'];shp(pymunk.Segment(b,(0,0),(p['l']*math.cos(an),p['l']*math.sin(an)),p['w']),.45,.4,i)
            shp(pymunk.Circle(b,24),.4,.3,i)
        elif k=='boot':
            b=pymunk.Body(body_type=pymunk.Body.KINEMATIC);b.position=p['c'];S.add(b);K.append((i,b));s=p['s'];shp(pymunk.Poly(b,[(-14,-12),(14,-12),(14,60),(-14,60)],radius=8),.5,.3,i);shp(pymunk.Poly(b,[(-14*s,56),(76*s,66),(80*s,92),(-18*s,92)],radius=8),.9,.3,i)
        elif k=='goal':
            b=pymunk.Body(body_type=pymunk.Body.KINEMATIC);S.add(b);K.append((i,b));w=p['w']/2;shp(pymunk.Segment(b,(-w,0),(w,0),11),.55,.25,i);shp(pymunk.Segment(b,(-w,0),(-w,70),9),.4,.3,i);shp(pymunk.Segment(b,(w,0),(w,70),9),.4,.3,i)
    B=[]
    for q in range(20):
        b=pymunk.Body(1,pymunk.moment_for_circle(1,0,R)*1.2);b.position=(L+75+(q%10)*93+(q//10)*30*(1 if q%2 else .6)+rg.uniform(-5,5),110+(q//10)*170+rg.uniform(-30,30));b.velocity=(rg.uniform(-60,60),0);c=pymunk.Circle(b,R);c.elasticity=.55;c.friction=.25;c.collision_type=1;c.bid=q;S.add(b,c);B.append(b)
    def hit(arb,sp,d):
        if arb.is_first_contact:
            j=arb.total_impulse.length
            if j>90: ev.append((T[0],'ball' if arb.shapes[1].collision_type==1 else P[arb.shapes[1].pid]['k'],arb.shapes[0].bid,round(j)))
    S.on_collision(1,2,post_solve=hit);S.on_collision(1,1,post_solve=hit)
    F=[];dt=1/FPS/SUB;var=next(p for p in P if p['k']=='var');n=0;first=None;order=[]
    while T[0]<maxt:
        for _ in range(SUB):
            t=T[0]
            for i,b in K:
                p=P[i]
                if p['k']=='boot':   # swings back slowly, kicks fast
                    c=((t+p['ph'])%1.7)/1.7;an=(-.55+c/.62*.15 if c<.62 else -.40+(c-.62)/.10*1.75 if c<.72 else 1.35-(c-.72)/.28*1.90);an=-an*p['s'];b.angular_velocity=(an-b.angle)/dt
                elif p['k']=='goal':
                    x=540+p['amp']*math.sin(t*p['s']+p['ph']);b.velocity=((x-b.position.x)/dt,0) if n else (0,0)
                    if not n: b.position=(x,p['y'])
            low=max(b.position.y for b in B)
            for b in B:      # keeps the pack together: the further behind, the heavier (by place only, never by club)
                if t>1.5: b.velocity+=(0,min(1,max(0,low-b.position.y-120)/1300)*620*dt)
                v=b.velocity.length
                if v>1200: b.velocity*=1200/v
            S.step(dt);T[0]+=dt;n+=1
        t=T[0]
        for p in P:
            if p['k']=='gate' and p['h'] and t>=p['open']: S.remove(*p['h']);p['h']=[]
        if var['h']:
            m=sum(1 for b in B if b.position.y>7600)
            if var['t0'] is None and m>=3: var['t0']=t;ev.append((t,'whistle',-1,0))
            if var['t0'] is not None and t>=var['t0']+var['hold']: S.remove(*var['h']);var['h']=[];var['t1']=t;ev.append((t,'open',-1,0))
        if rec: F.append(([(round(b.position.x,1),round(b.position.y,1),round(b.angle,3)) for b in B],{i:(round(b.position.x,1),round(b.position.y,1),round(b.angle,4)) for i,b in K}))
        ys=[b.position.y for b in B]
        if first is None and max(ys)>END: first=t;order=sorted(range(20),key=lambda q:-ys[q]);ev.append((t,'down',order[0],0))
        if first is not None and t>first+3.2: break
    return dict(P=P,F=F,ev=ev,first=first,order=order,var=(var['t0'],var['t1']))
def score(seed):
    r=run(seed)
    if r['first'] is None: return None
    f=r['first'];N=int(f*FPS);F=r['F'];w,p=r['order'][:2];Y=[[b[1] for b in F[n][0]] for n in range(0,N,6)]
    lead=[max(range(20),key=lambda q:y[q]) for y in Y];cur=lead[10];st=[];k0=10
    for k in range(10,len(lead)):      # spells in the lead that last long enough to hear the song
        if lead[k]!=cur: st.append((cur,k-k0));cur=lead[k];k0=k
    st.append((cur,len(lead)-k0));L=[q for q,n in st if n>=8];third=len(lead)//3;D=lambda a,b:len({q for q in lead[a:b]});sp=sum(sorted(y)[-1]-sorted(y)[-6] for y in Y[15:])/len(Y[15:]);e=[b[1] for b in F[N][0]];o=sorted(e)[::-1]
    late=[l for l in lead[-60:]];lc=sum(a!=b for a,b in zip(late,late[1:]))
    return seed,round(f,1),'gap',round(e[w]-e[p]),'third',round(o[0]-o[2]),'clubs that led 0.8s+',len(set(L)),'spells',len(L),'leaders per third',D(10,third),D(third,2*third),D(2*third,len(lead)),'6th behind by',round(sp),'last 6s swaps',lc,'most by one club',round(max(sum(n for q2,n in st if q2==q) for q in set(lead))/max(1,len(lead)-10),2)
if __name__=='__main__':
    import sys,time;from multiprocessing import Pool
    a,b=map(int,sys.argv[1:3]);t=time.time()
    with Pool(4) as p:
        O=[r for r in p.imap_unordered(score,range(a,b)) if r]
    O.sort(key=lambda r:-(1.6*r[7]+.35*r[9]+.5*(r[11]+r[12]+r[13])+1.2*min(3,r[17])-r[15]/300-22*max(0,r[19]-.24)-abs(r[1]-40)*.12-max(0,r[3]-110)*.02))
    print(len(O),'of',b-a,'finished',round(time.time()-t),'s');[print(*r) for r in O[:12]]
