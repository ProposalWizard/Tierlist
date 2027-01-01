"""move_rashford2.py SUN_DIR : everyone's own movement from the sharp angle -> move_rashford2.json (bones) and pos_rashford2.json (paths for the moments nobody filmed him).
World t = clip time - 22. Steps are track/body.py's; here only who touches the ball, when and with which foot."""
import json,sys,os,numpy as np;from scipy.ndimage import gaussian_filter1d as G
H_=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H_+"/track");import body as B;from body import I,LEN,low,lock,easy,J;from cam import Cam
D=sys.argv[1];C=Cam(D+"/back.json");OFF=22.;DT=1/25;BALL=np.array(json.load(open(H_+"/ball_rashford2.json")));bl=lambda t:np.array([np.interp(t-OFF,BALL[:,0],BALL[:,j]) for j in(1,2,3)])
K=dict(mag=1.08,mbe=.96,ras=1.03,u3=1.0,u17=1.0,u8=.99,u18=1.03,ref=1.02,s29=1.04,s57=1.0,s17=1.0,s13=1.05,s27=1.02,s4=1.06,s20=1.05,s32=1.03,gk=1.07)
CUT=dict(mag=[(26.5,40)],u17=[(27.0,40)],s57=[(20,23.1),(27.55,40)],s29=[(20,22.2)],s17=[(20,25.35)],s20=[(20,32.55)],s32=[(33.55,40)])
# (moment, foot 0 left 1 right -1 nearer)
TOUCH=dict(mag=[(22.38,-1),(24.06,1)],mbe=[(25.68,-1),(28.72,-1),(30.08,1),(30.8,-1),(31.61,0)],ras=[(33.135,0)]);HARD=(24.06,31.61,33.135)
def toball(t):b=bl(t-.02);v=bl(t+.06)-b;v[1]=0;v/=max(np.linalg.norm(v),1e-6);return b-v*.16
def near(n,g,h):
    h=h.copy()
    for t,f in TOUCH.get(n,[]):
        q=np.array([np.interp(t,g,h[:,a]) for a in(0,2)]);d=toball(t)[[0,2]]-q;L_=np.linalg.norm(d);mv=d*max(0,1-.55/L_);h[:,[0,2]]+=mv*np.exp(-((g-t)/.24)**2/2)[:,None];print(f"  {n} {t} hips to ball {L_:.2f} m, moved {np.linalg.norm(mv):.2f}")
    return h
def strike(n,g,h,O,k):
    O=O.copy();TH,SH=LEN["th"]*k,LEN["sh"]*k
    for t,f in TOUCH.get(n,[]):
        i=int(np.argmin(abs(g-t)));LG=[(I["la"],I["lk"],I["lh"],I["lt"]),(I["ra"],I["rk"],I["rh"],I["rt"])];dd=[np.linalg.norm(((O[i,q[0]]+O[i,q[3]])/2+h[i]-bl(t-.02))[[0,2]]) for q in LG]
        if f<0:f=int(np.argmin(dd))
        a,kn,hp,to=LG[f];mid=(O[i,a]+O[i,to])/2+h[i];d=toball(t)-mid;d[1]=np.clip(.09-mid[1],-.3,.2)
        w=np.exp(-((g-t)/(.085 if t in HARD else .065))**2/2);H0=O[:,hp];r=O[:,a]+w[:,None]*d-H0;L0=np.linalg.norm(r,axis=1);r*=(np.minimum(L0,(TH+SH)*.998)/L0)[:,None];L1=np.linalg.norm(r,axis=1);u=r/L1[:,None]
        b=O[:,kn]-H0;b=b-(b*u).sum(1)[:,None]*u;fw=O[:,to]-O[:,a];fw=fw-(fw*u).sum(1)[:,None]*u;b=b+.05*fw;b/=np.maximum(np.linalg.norm(b,axis=1),1e-6)[:,None]
        x=(TH**2-SH**2+L1**2)/(2*L1);y=np.sqrt(np.maximum(0,TH**2-x**2));ft=O[:,to]-O[:,a];on=(w>.01)[:,None];O[:,kn]=np.where(on,H0+u*x[:,None]+b*y[:,None],O[:,kn]);O[:,a]=np.where(on,H0+r,O[:,a]);O[:,to]=O[:,a]+ft
        m=(O[i,a]+O[i,to])/2+h[i];print(f"  {n} {t} {'LR'[f]} boot was {dd[f]:.2f} (other {dd[1-f]:.2f}) m from the ball, now {np.linalg.norm((m-bl(t-.02))[[0,2]]):.2f}, height {m[1]:.2f}")
    return O
TURN=dict(ras=([32.7,33.0,33.3,33.75],[0,38,38,0]))   # the close-up from his left: hips open to the ball as he hits it; the angle from behind sees them flat
def turn(g,O,tv):
    a=np.radians(G(np.interp(g,*tv),4))[:,None];O=O.copy()
    for js,w in((("lh","rh","lk","rk","la","ra","lt","rt"),1.),(("ls","rs","le","re","lw","rw"),.5)):
        c,s=np.cos(a*w),np.sin(a*w);ix=[I[j] for j in js];x,z=O[:,ix,0].copy(),O[:,ix,2].copy();O[:,ix,0]=x*c-z*s;O[:,ix,2]=x*s+z*c
    return O
def apart(g,O,free=()):
    """one angle from behind reads the legs too close together and they cross: each ankle (and a little of the knee) stays on its own side of the middle, except while he swings at the ball"""
    O=O.copy();R=O[:,I["rh"]]-O[:,I["lh"]];R[:,1]=0;R=G(R,2,axis=0);R/=np.maximum(np.linalg.norm(R,axis=1),1e-6)[:,None];keep=np.ones(len(g))
    for a,b in free:keep*=1-np.clip(np.minimum((g-a)/.08,(b-g)/.12),0,1)
    for sd,a,k,t in((1,"ra","rk","rt"),(-1,"la","lk","lt")):
        s=(O[:,I[a]]*R).sum(1)*sd;need=np.maximum(0,.065-s);need=G(need,1.5)*keep
        for j,w in((a,1),(t,1),(k,.5)):O[:,I[j]]+=R*(need*sd*w)[:,None]
    return O
FREE=dict(mbe=[(25.5,25.95),(31.5,31.75)],mag=[(23.95,24.2)],s4=[(33.1,40)],gk=[(33.2,40)]);HOLD=dict(gk=1.,s4=1.)
res,pos={},{}
for n,k in K.items():
    cs=CUT.get(n,[]);sel=lambda t:~np.any([(t>a)&(t<b) for a,b in cs]+[t<0],axis=0);g,h,O,i=B.man(f"{D}/p/{n}_b.npz",C,k,sel)
    if n in TURN:O=turn(g,O,TURN[n])
    for w_ in("le","re","lw","rw"):O[:,I[w_]]=G(O[:,I[w_]],2.6,axis=0)
    O=apart(g,O,FREE.get(n,()));h=near(n,g,h);h,O,q=lock(g,h,O,k,TOUCH.get(n,()));h[:,1]=G(low(O),2);O=strike(n,g,h,O,k);O=easy(O,k);h[:,1]=G(low(O),1.5)
    print(f"{n:4} {g[0]:.2f}-{g[-1]:.2f} frames {i['n']} swapped {i['swapped']} dropped {i['dropped']} hips {h[:,1].min():.2f}-{h[:,1].max():.2f} top {i['top']} m/s | standing foot slides {q[0]:.2f} m/s (9 in 10 under {q[1]:.2f}) | nothing seen {i['gaps']}")
    res[n]=[];cut=[g[0]-1]+[c for ab in i["gaps"] if ab[1]-ab[0]>.3 for c in ab]+[g[-1]+1]
    for a,b in zip(cut[::2],cut[1::2]):
        a,b=max(a,g[0]),min(b,g[-1])
        if b-a<.5:continue
        u=np.arange(a,b,DT)
        if n in HOLD and b>=g[-1]-.01:u=np.r_[u,np.full(int(HOLD[n]/DT),u[-1])]   # he stays down
        F=lambda m:np.stack([np.interp(u,g,m[:,j]) for j in range(m.shape[1])],1);hh=F(h);OO=F(O.reshape(len(g),-1)).reshape(len(u),-1,3);res[n].append(dict(t0=round(float(u[0])-OFF,3),dt=DT,names=J,hips=hh.round(3).tolist(),j=(OO+hh[:,None]).round(3).tolist()))
    # the path: measured where seen, then on at the same pace, easing off
    s=np.arange(g[0],g[-1],.3);P=[[t,np.interp(t,g,h[:,0]),np.interp(t,g,h[:,2])] for t in s];v0=[(np.interp(g[0]+.5,g,h[:,c])-h[0,c])/.5 for c in(0,2)];v1=[(h[-1,c]-np.interp(g[-1]-.5,g,h[:,c]))/.5 for c in(0,2)];cap=lambda v:[x*min(1,6/max(np.hypot(*v),1e-6)) for x in v];v0,v1=cap(v0),cap(v1)
    pre=[[g[0]-d,h[0,0]-v0[0]*d*.9,h[0,2]-v0[1]*d*.9] for d in(3,2,1)];post=[[g[-1]+d,h[-1,0]+v1[0]*(d-.09*d*d),h[-1,2]+v1[1]*(d-.09*d*d)] for d in(.05,1,2,3.5)];pos[n]=[[round(float(t)-OFF,3),round(float(x),2),round(float(z),2)] for t,x,z in pre+P+post]
# where he simply runs, the strides are a recorded footballer's (stride.py); the turn, the shoulder fight, the pass and the shot stay his own
import stride;RIDE=dict(mag=[(21.9,23.75,[(22.38,"r")])],mbe=[(26.45,28.3,[]),(29.25,31.42,[(30.08,"r"),(30.8,"l")])],s17=[(26.6,28.2,[]),(29.35,31.8,[])])
for n,rs in RIDE.items():
    cl=json.load(open(f"{H_}/clips_{n}.json"))
    for a,b,tc in rs:
        for c in res[n]:
            if c["t0"]+OFF<a+.3 and c["t0"]+OFF+len(c["j"])*c["dt"]>a+.8:e=c["t0"]+OFF+len(c["j"])*c["dt"];print(n,a,b);stride.ride(c,cl,a,min(b,e-.02),tc,OFF);break
        else:print(n,a,b,"no piece of movement there")
json.dump(res,open(H_+"/move_rashford2.json","w"),separators=(",",":"));json.dump(pos,open(H_+"/pos_rashford2.json","w"),separators=(",",":"))
