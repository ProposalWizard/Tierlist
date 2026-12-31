# THE FILTER, as it was in our 2025 shorts (Harry, 31 Dec 2026: "take the 20 best performing and recreate them exactly"): a gold bar bounces in a plain
# wooden funnel, the year climbs all the time, it ends when the bar drops through the slot. Sizes measured off the stills. python3 filter_sim.py a b
import math,random,pymunk
FPS=60;SUB=8;CX=540;SLOT=31;TOPY=1545;RIM=1042;CL,CT=148,20.5;ROOF=470;RATE=2.6      # RATE = seasons a second of game time
def run(seed,maxt=75):
    rg=random.Random(seed);S=pymunk.Space();S.gravity=(0,1250);S.iterations=20;st=S.static_body;ev=[];T=[0.]
    def shp(s,e,f): s.elasticity=e;s.friction=f;s.collision_type=2;S.add(s);return s
    for x in(-22,1102): shp(pymunk.Segment(st,(x,-600),(x,1200),24),.8,.1)
    shp(pymunk.Segment(st,(-50,ROOF-24),(1130,ROOF-24),24),.5,.1)
    shp(pymunk.Poly(st,[(-60,RIM-53),(CX-SLOT,TOPY),(CX-SLOT,2300),(-60,2300)]),.62,.12);shp(pymunk.Poly(st,[(1140,RIM-53),(CX+SLOT,TOPY),(CX+SLOT,2300),(1140,2300)]),.62,.12)
    b=pymunk.Body(1,pymunk.moment_for_box(1,(2*CL,2*CT)));sd=rg.choice((-1,1));b.position=(CX+sd*rg.uniform(60,330),760);b.angle=math.pi/2+rg.uniform(-.12,.12);b.velocity=(0,0);b.angular_velocity=rg.uniform(-.5,.5)
    c=pymunk.Poly.create_box(b,(2*CL,2*CT),radius=1);c.elasticity=.85;c.friction=.12;c.collision_type=1;S.add(b,c);lk=[-9]
    def hit(arb,sp,d):
        if not arb.is_first_contact: return
        j=arb.total_impulse.length;p=arb.contact_point_set.points
        if j>60: ev.append((T[0],round(j),round(p[0].point_a[0]) if p else 540,round(p[0].point_a[1]) if p else 1400))
    S.on_collision(1,2,post_solve=hit);R=[];dt=1/FPS/SUB;end=None;calm=0
    while T[0]<maxt:
        for _ in range(SUB): S.step(dt);T[0]+=dt
        t=T[0];x,y=b.position;v=b.velocity.length;R.append((round(x,1),round(y,1),round(b.angle,4)))
        if end is None and y>TOPY+CL*1.02: end=t
        if end is None:       # you tilt the phone: before it can lie still it is thrown up again
            calm=calm+1 if v<330 and y>TOPY-420 else 0
            if calm>4: b.velocity=(rg.uniform(-420,420),-rg.uniform(700,1150));b.angular_velocity=rg.uniform(-7,7);calm=0
            if v>1700: b.velocity*=1700/v
            if abs(b.angular_velocity)>11: b.angular_velocity*=.9
        elif t>end+4: break
    near=[];ins=False
    for n,(x,y,a) in enumerate(R):
        tip=y+CL*abs(math.sin(a));i=abs(x-CX)<90 and tip>TOPY+34 and (end is None or n/FPS<end-.45)
        if i and not ins and (not near or n/FPS-near[-1]>1): near.append(n/FPS)
        ins=i
    return dict(R=R,ev=ev,end=end,near=near,seed=seed)
def score(s): r=run(s);return s,r['end'] and round(r['end'],2),[round(n,2) for n in r['near']]
if __name__=='__main__':
    import sys,time,json,os;from multiprocessing import Pool
    a,b=map(int,sys.argv[1:3]);t=time.time()
    with Pool(4) as p: O=p.map(score,range(a,b))
    K=[o for o in O if o[1]];print(len(K),'of',b-a,round(time.time()-t),'s ends',[round(o[1]) for o in sorted(K,key=lambda o:o[1])][::max(1,len(K)//14)]);G=[o for o in K if 22<o[1]<60 and 1<=len(o[2])<=5 and o[2][0]>6];print(len(G),G[:12])
    json.dump(G,open(os.path.dirname(os.path.abspath(__file__))+'/../../../.recordings/coin/filter_seeds.json','w'))
