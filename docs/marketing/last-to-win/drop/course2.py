# THE DROP v2 (Harry, 31 Dec 2026: "a v2 of the dropper with united spurs and chelsea fighting for ucl qual"). A new course in the same world:
# out of the RELEGATION ZONE, through MID TABLE and EUROPE, VAR CHECK, the TOP FOUR, then the CHAMPIONS LEAGUE. Used with DROPV=2.
import math
L,RR,END=46,1034,12460
ZONES=[(0,2750,'RELEGATION ZONE'),(2750,5000,'MID TABLE'),(5000,7150,'EUROPE'),(7150,8450,'VAR CHECK'),(8450,END,'TOP FOUR')]
def layout(rg):
    P=[];a=P.append;seg=lambda x0,y0,x1,y1,e=.25,f=.18:a(dict(k='seg',a=(x0,y0),b=(x1,y1),r=11,e=e,f=f));peg=lambda x,y,r=25:a(dict(k='peg',c=(x,y),r=r,e=.75));bump=lambda x,y,r=60,e=1.22:a(dict(k='bump',c=(x,y),r=r,e=e));spin=lambda x,y,n,l,s:a(dict(k='spin',c=(x,y),n=n,l=l,w=11,s=s))
    for x in(L,RR): a(dict(k='seg',a=(x,-900),b=(x,END+500),r=12,e=.4,wall=1))
    a(dict(k='gate',y=560,x0=L,x1=RR,open=.75))
    # three big wheels, then a diamond of footballs with drums either side
    spin(250,1010,3,165,2.0);spin(830,1010,3,165,-2.0);spin(540,1330,4,150,1.7)
    for r,n in enumerate((1,2,3,4,3,2,1)):
        for q in range(n): peg(540+(q-(n-1)/2)*170,1640+r*120)
    bump(150,1680);bump(930,1680);bump(130,2330);bump(950,2330)
    # goals that slide about, one under the other
    for y,s,ph in((2960,1.3,0),(3330,-1.6,1.4),(3700,1.9,2.9)): a(dict(k='goal',y=y,w=340,amp=285,s=s,ph=ph))
    for q in range(6): peg(L+82+q*165,3140)
    for q in range(5): peg(L+165+q*165,3510)
    # a staircase down each side into a boot
    seg(L,4020,430,4110);seg(RR,4020,650,4110);a(dict(k='boot',c=(540,4210),s=1,ph=.2));seg(L,4480,360,4590);seg(RR,4480,720,4590);spin(540,4740,5,190,1.9)
    # Europe: slides with boots, the other way round, then drums
    seg(RR,5080,290,5240);a(dict(k='boot',c=(100,5350),s=1,ph=0));seg(L,5480,790,5640);a(dict(k='boot',c=(980,5750),s=-1,ph=.8));seg(RR,5880,290,6040);a(dict(k='boot',c=(100,6150),s=1,ph=.5))
    for x,y in((420,6390),(700,6330),(870,6560),(560,6620),(250,6600)): bump(x,y,56)
    for x,s in((170,2.8),(910,-2.8)): spin(x,6890,3,95,s)
    for x in(400,540,680): peg(x,6900)
    seg(L,7330,330,7760,.2,.1);seg(RR,7330,750,7760,.2,.1);seg(330,7760,330,8080,.2,.1);seg(750,7760,750,8080,.2,.1);a(dict(k='var',y=8080,x0=330,x1=750,hold=.75))
    # the top four: drums, a wall of wheels, goals, three last slides and the hole
    for x,y in((540,8480),(300,8640),(780,8640),(540,8810),(140,8860),(940,8860)): bump(x,y,58,1.2)
    for x,s in((215,2.6),(540,-2.6),(865,2.6)): spin(x,9180,4,135,s)
    for r in range(3):
        for q in range(5 if r%2==0 else 6): peg(L+82+(q+(.5 if r%2==0 else 0))*165,9480+r*170)
    a(dict(k='goal',y=10060,w=330,amp=290,s=1.3,ph=.7));a(dict(k='goal',y=10420,w=330,amp=290,s=-1.5,ph=2.2))
    seg(RR,10700,560,10860,.3,.15);seg(L,10980,520,11150,.3,.15);spin(850,11200,3,120,-3.0)
    for x,y in((300,11420),(560,11530),(820,11480)): bump(x,y,52,1.15)
    seg(L,11780,385,12080,.2,.1);seg(RR,11780,695,12080,.2,.1);spin(540,11960,2,92,2.2);seg(385,12080,385,END+400,.2,.1);seg(695,12080,695,END+400,.2,.1)
    return P
def score(run,seed):
    """three balls that fight it out: how much of the lead they share, how close they are, how often it changes"""
    r=run(seed)
    if r['first'] is None or len(r['order'])<20: return None
    f=r['first'];N=int(f*60);F=r['F'];T=r['order'][:3];Y=[[b[1] for b in F[n][0]] for n in range(0,N+1,6)];lead=[max(range(20),key=lambda q:y[q]) for y in Y][10:]
    st=[];c=lead[0];n=0
    for q in lead+[-1]:
        if q==c: n+=1
        else: st.append((c,n));c=q;n=1
    ours=sum(q in T for q in lead)/len(lead);each=[lead.count(q)/len(lead) for q in T];e=Y[-1];sw=sum(1 for (x,a),(y,b) in zip(st,st[1:]) if x in T and y in T and a>=5 and b>=5)
    late=sum(1 for x,y in zip(lead[-70:],lead[-69:]) if x!=y);far=sum(max(Y[k+10])-min(Y[k+10][q] for q in T) for k in range(len(lead)))/len(lead)
    s=4*ours+6*min(each)+.35*sw+.35*min(4,late)-(e[T[0]]-e[T[1]])/250-(e[T[0]]-e[T[2]])/500-far/700-abs(f-38)*.06
    return round(s,2),seed,round(f,1),'ours',round(ours,2),'each',[round(v,2) for v in each],'swaps',sw,'late',late,'gaps',round(e[T[0]]-e[T[1]]),round(e[T[0]]-e[T[2]]),'behind',round(far)
if __name__=='__main__':
    import sys,os,time;os.environ['DROPV']='2';import course as C;from multiprocessing import Pool;from functools import partial
    a,b=map(int,sys.argv[1:3]);t=time.time();O=[]
    with Pool(4) as p:
        for r in p.imap_unordered(partial(score,C.run),range(a,b)):
            if r: O.append(r)
    O.sort(reverse=True);print(len(O),'of',b-a,round(time.time()-t),'s');[print(*r) for r in O[:10]]
