# THE COIN SLOT (Harry, 31 Dec 2026: "find our coin filter videos and remake it with my voiceover: how long until x win/get relegated from prem,
# with an addictive dopamine type game"). The filter: a coin seen edge-on tumbles in a wooden funnel, the year climbs, it ends when it drops through the slot.
# Ours: every bounce is one more season, drums and flippers keep it going, near misses are real. World = the screen, 1080x1920, y down. python3 sim.py a b
import math,random,pymunk
FPS=60;SUB=8;CX=540;SLOT=27;TOPY=1440;W0=0;W1=1080;RIM=960      # funnel: from (0,RIM) down to the slot at TOPY
CL,CT=112,17                                                    # half length and half thickness of the coin, edge-on
DR=[(112,800,50),(968,800,50),(CX-345,1135,46),(CX+345,1135,46)]   # drums: at the sides only, so they never sit on the face
FL=150                                                          # flipper length
def run(seed,maxt=60,rec=True):
    rg=random.Random(seed);S=pymunk.Space();S.gravity=(0,1500);S.damping=.995;S.iterations=20;st=S.static_body;ev=[];T=[0.]
    def shp(s,e,f,k,i=0): s.elasticity=e;s.friction=f;s.collision_type=2;s.kk=(k,i);S.add(s);return s
    shp(pymunk.Segment(st,(-10,-400),(-10,RIM+20),24),.55,.2,'side');shp(pymunk.Segment(st,(1090,-400),(1090,RIM+20),24),.55,.2,'side')
    shp(pymunk.Segment(st,(0,585),(1080,585),10),.4,.2,'roof')
    P=[(CX-SLOT,TOPY),(CX+SLOT,TOPY)]
    shp(pymunk.Poly(st,[(-60,RIM),(CX-SLOT,TOPY),(CX-SLOT,2100),(-60,2100)]),.38,.25,'wood',0);shp(pymunk.Poly(st,[(1140,RIM),(CX+SLOT,TOPY),(CX+SLOT,2100),(1140,2100)]),.38,.25,'wood',1)
    for i,(x,y,r) in enumerate(DR): shp(pymunk.Circle(st,r,(x,y)),1.0,.3,'drum',i)
    F=[]
    for i,s in enumerate((1,-1)):                                # flippers lie flush in the funnel walls, hinged up the wall, tips near the slot
        b=pymunk.Body(body_type=pymunk.Body.KINEMATIC);x=CX-s*225;y=TOPY-225*(TOPY-RIM)/CX-10;b.position=(x,y);S.add(b);a0=math.atan2(TOPY-RIM,CX)*1.0
        shp(pymunk.Segment(b,(0,0),(s*FL*math.cos(a0),FL*math.sin(a0)),13),.35,.5,'flip',i);F.append([b,s,-9.])
    b=pymunk.Body(1,pymunk.moment_for_box(1,(2*CL,2*CT))*1.15);b.position=(CX+rg.uniform(-160,160),700);b.angle=rg.uniform(-.7,.7);b.velocity=(rg.uniform(-200,200),0);b.angular_velocity=rg.uniform(-3,3)
    c=pymunk.Poly.create_box(b,(2*CL,2*CT),radius=2);c.elasticity=.5;c.friction=.25;c.collision_type=1;S.add(b,c)
    def hit(arb,sp,d):
        k,i=arb.shapes[1].kk if arb.shapes[0] is c else arb.shapes[0].kk;j=arb.total_impulse.length
        if k=='drum' and arb.is_first_contact:
            x,y,r=DR[i];q=pymunk.Vec2d(b.position.x-x,b.position.y-y).normalized();b.velocity=b.velocity+q*330;b.angular_velocity+=rg.uniform(-4,4)
        if arb.is_first_contact and j>70:
            p=arb.contact_point_set.points;pt=p[0].point_a if p else b.position;ev.append((T[0],k,i,round(j),round(pt[0]),round(pt[1])))
    S.on_collision(1,2,post_solve=hit);R=[];dt=1/FPS/SUB;end=None;calm=0;last=-9;lie=0
    while T[0]<maxt:
        for _ in range(SUB):
            t=T[0]
            for q in F:
                bb,s,t0=q;u=t-t0;a=0 if u>.36 else -.92*min(1,u/.055) if u<.12 else -.92*(1-(u-.12)/.24);bb.angular_velocity=(a*s-bb.angle)/dt
            S.step(dt);T[0]+=dt
        t=T[0];x,y=b.position;v=b.velocity.length;R.append((round(x,1),round(y,1),round(b.angle,4),round(F[0][0].angle,3),round(F[1][0].angle,3)))
        if end is None and y>TOPY+CL*1.05: end=t;ev.append((t,'in',0,0,CX,TOPY))
        if end is None:
            # the coin has settled: the flippers fire (a player's thumbs, a little late, never quite the same)
            low=y>TOPY-330;calm=calm+1 if low and v<150 else 0
            if calm>=rg.choice((3,5,8)) and t-last>.5:
                k=.0 if rg.random()<.5 else .04;F[0][2]=t+(k if x>CX else 0);F[1][2]=t+(0 if x>CX else k);last=t;calm=0;ev.append((t,'fire',0,0,CX,TOPY));b.velocity+=(rg.uniform(-260,260),-rg.uniform(520,900));b.angular_velocity+=rg.uniform(-7,7)
        elif t>end+3.2: break
    # near misses: an end of the coin was inside the slot, then it came out again
    near=[];ins=False
    for n,(x,y,a,_,_) in enumerate(R):
        tip=y+CL*abs(math.sin(a));i=abs(x-CX)<75 and tip>TOPY+22 and (end is None or n/FPS<end-.5)
        if i and not ins: near.append(n/FPS)
        ins=i
    return dict(R=R,ev=ev,end=end,near=near,seed=seed)
def years(r):
    """every real bounce is one season (two sounds in the same 1/20 s count once)"""
    o=[];l=-1
    for e in r['ev']:
        if e[1] in('in','fire') or (r['end'] and e[0]>r['end']-.1): continue
        if e[0]-l>.05: o.append(e[0]);l=e[0]
    return o
def score(s):
    r=run(s)
    if not r['end']: return s,None
    y=years(r);return s,round(r['end'],1),len(y),[round(n,1) for n in r['near']],sum(e[1]=='drum' for e in r['ev']),sum(e[1]=='fire' for e in r['ev'])
if __name__=='__main__':
    import sys,time;from multiprocessing import Pool
    a,b=map(int,sys.argv[1:3]);t=time.time()
    with Pool(4) as p: O=p.map(score,range(a,b))
    K=[o for o in O if o[1]];print(len(K),'of',b-a,'dropped in',round(time.time()-t),'s; ends',sorted(o[1] for o in K)[::max(1,len(K)//12)]);[print(*o) for o in K if 19<o[1]<30][:25]
