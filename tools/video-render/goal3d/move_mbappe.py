"""move_mbappe.py POSE_DIR : everyone's own movement from the TV clip (track/people.py) -> move_mbappe.json. Clip time t = world time + 7.25.
Turns each reading into bones of fixed length, fixes left/right swaps, smooths, puts the standing foot on the grass where the picture shows it."""
import numpy as np,json,sys,os
from scipy.ndimage import gaussian_filter1d as G
D=sys.argv[1];OFF=7.25;L=json.load(open(D+"/locb.json"));C=np.array(L["C"]);TA=np.array(L["t_all"]);CA=np.array(L["cam_all"]);EA=np.array(L["edge_all"]);DT=1/25
def R(pan,tilt,roll):
    f=np.array([np.sin(pan)*np.cos(tilt),-np.sin(tilt),-np.cos(pan)*np.cos(tilt)]);r=np.array([np.cos(pan),0,np.sin(pan)]);u=np.cross(r,f)
    return np.array([np.cos(roll)*r+np.sin(roll)*u,-np.sin(roll)*r+np.cos(roll)*u,f])
def ray(t,p):
    c=[np.interp(t,TA,CA[:,j]) for j in range(3)];f=np.exp(c[2]);d=np.array([(p[0]-853-np.interp(t,TA,EA)+L["clock"])/f,-(p[1]-480)/f,1])@R(c[0],c[1],L["roll"]);return d
def at(t,p,y):d=ray(t,p);return C+d*(y-C[1])/d[1]
N=dict(head=(7,8),ls=(11,),rs=(12,),le=(13,),re=(14,),lw=(15,),rw=(16,),lh=(23,),rh=(24,),lk=(25,),rk=(26,),la=(27,),ra=(28,),lt=(31,),rt=(32,));J=["neck"]+list(N)
SW=[J.index(n if n in("neck","head") else {"l":"r","r":"l"}[n[0]]+n[1]) for n in J];I={n:i for i,n in enumerate(J)}
LEN=dict(hips=.10,sho=.185,torso=.50,ua=.29,fa=.26,th=.43,sh=.43,ft=.17)
def load(n):
    z=np.load(f"{D}/b/{n}.npz");j=z["j"];X=np.stack([j[:,N["ls"]+N["rs"]].mean(1)]+[j[:,list(v)].mean(1) for v in N.values()],1);U=z["u"];return z["t"],X,np.stack([U[:,[11,12]].mean(1)]+[U[:,list(v)].mean(1) for v in N.values()],1)
def unswap(t,X,U):
    # best chain of swapped / not swapped
    n=len(t);S=np.stack([X,X[:,SW]],1);cost=np.zeros((n,2));bk=np.zeros((n,2),int);W=np.ones(len(J));W[[I[k] for k in("lw","rw","le","re")]]=.4
    for i in range(1,n):
        for a in(0,1):
            c=[cost[i-1,b]+min(3,(np.linalg.norm(S[i,a]-S[i-1,b],axis=1)*W).sum()/(1+4*(t[i]-t[i-1]))) for b in(0,1)];bk[i,a]=int(np.argmin(c));cost[i,a]=min(c)+.05*a
    k=int(np.argmin(cost[-1]));o=[]
    for i in range(n-1,-1,-1):o.append(k);k=bk[i,k]
    o=np.array(o[::-1]);X=X.copy();U=U.copy();X[o==1]=X[o==1][:,SW];U[o==1]=U[o==1][:,SW];return X,U,int(o.sum())
def upright(t,X,fw):
    """one camera reads depth badly, so a man can seem to tip towards it or away: take out the slow part of that lean, keep every quick movement"""
    X=X.copy();an=(X[:,I["la"]]+X[:,I["ra"]])/2;nk=X[:,I["neck"]];hp=(X[:,I["lh"]]+X[:,I["rh"]])/2;d=lambda v:(v*fw).sum(1);w=max(4,int(12))
    s1=G(d(nk-hp)/np.maximum(.25,(nk-hp)[:,1]),w);s2=G(d(hp-an)/np.maximum(.4,(hp-an)[:,1]),w);lo=np.minimum(0,X[:,:,1]-hp[:,None,1]);hi=np.maximum(0,X[:,:,1]-hp[:,None,1])
    return X-(s1[:,None]*hi+s2[:,None]*lo)[...,None]*fw[:,None]
def clean(t,X,sg=1.3):
    # drop frames that jump, then even steps and a light smooth
    m=np.median(np.stack([np.roll(X,k,0) for k in(-3,-2,-1,0,1,2,3)]),0);bad=np.linalg.norm(X-m,axis=2).mean(1)>.16;bad[:3]=bad[-3:]=False;t,X=t[~bad],X[~bad]
    g=np.arange(t[0],t[-1]+1e-6,1/50);Y=np.stack([[np.interp(g,t,X[:,a,b]) for b in range(3)] for a in range(X.shape[1])],0).transpose(2,0,1);return g,G(Y,sg*50/30,axis=0),int(bad.sum())
def bones(Y,k=1.):
    u=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-6);O=np.zeros_like(Y);hip=(Y[:,I["lh"]]+Y[:,I["rh"]])/2;hl=u(Y[:,I["lh"]]-Y[:,I["rh"]]);O[:,I["lh"]]=hl*LEN["hips"]*k;O[:,I["rh"]]=-hl*LEN["hips"]*k
    O[:,I["neck"]]=u(Y[:,I["neck"]]-hip)*LEN["torso"]*k;s=u(Y[:,I["ls"]]-Y[:,I["rs"]]);O[:,I["ls"]]=O[:,0]+s*LEN["sho"]*k;O[:,I["rs"]]=O[:,0]-s*LEN["sho"]*k;O[:,I["head"]]=O[:,0]+u(Y[:,I["head"]]-Y[:,0])*.22*k
    for a in "lr":
        for p,q,l in((a+"s",a+"e","ua"),(a+"e",a+"w","fa"),(a+"h",a+"k","th"),(a+"k",a+"a","sh"),(a+"a",a+"t","ft")):O[:,I[q]]=O[:,I[p]]+u(Y[:,I[q]]-Y[:,I[p]])*LEN[l]*k
    return O
FL=dict(la=.075,ra=.075,lt=.03,rt=.03);low=lambda O:np.max(np.stack([f-O[:,I[j],1] for j,f in FL.items()]),0)
H=dict(hero=1.0,coman=1.01,thuram=1.09,rabiot=1.06,molina=.99,enzo=1.0,mac=1.0,romero=1.04,acuna=.97,tch=1.05,depaul=1.02,ref=1.03,ota=1.03,kolo=1.06);out={};gaps={}
cuts=dict(hero=[(2.2,2.88),(6.12,6.72),(9.84,9.98)],molina=[(1.6,3.0),(6.3,8.6),(9.5,10.25)])
for n,k in H.items():
    t,X,U=load(n)
    for a,b in cuts.get(n,[]):q=(t<a)|(t>b);t,X,U=t[q],X[q],U[q]
    X,U,sw=unswap(t,X,U);K=np.array(L['pos'][n]);fw=np.stack([np.interp(t,K[:,0],K[:,1])-C[0],0*t,np.interp(t,K[:,0],K[:,2])-C[2]],1);fw/=np.linalg.norm(fw,axis=1)[:,None];X=upright(t,X,fw);g,Y,bad=clean(t,X);O=bones(Y,k);hy=G(low(O),3)
    # where his hips are: the picture's hip point, taken down the line of sight to his measured hip height
    hp=U[:,[I["lh"],I["rh"]]].mean(1);P=np.array([at(ti,p,np.interp(ti,g,hy)) for ti,p in zip(t,hp)])[:,[0,2]];md=np.stack([np.median(np.stack([P[np.clip(np.arange(len(P))+s,0,len(P)-1)] for s in range(-4,5)]),0)],0)[0];ok=np.linalg.norm(P-md,axis=1)<.6
    gp=np.stack([G(np.interp(g,t[ok],P[ok][:,a]),5) for a in(0,1)],1)
    out[n]=[g,np.c_[gp[:,0],hy,gp[:,1]],O];gaps[n]=[(a,b) for a,b in zip(t[:-1],t[1:]) if b-a>.3 or (n!="hero" and b-a>.21)];v=np.linalg.norm(np.gradient(gp,g,axis=0),axis=1);print(f"{n:7} {g[0]:.2f}-{g[-1]:.2f}s frames {len(t)} swapped {sw} dropped {bad} hips {hy.min():.2f}-{hy.max():.2f} top speed {v.max():.1f} m/s start {gp[0].round(1)} end {gp[-1].round(1)}")
# ── the close-up: same man, other camera. Turn it so it meets the wide picture, and walk him back from there on his standing foot
t,X,U=load("close");X,U,sw=unswap(t,X,U);X=upright(t,X,np.tile([-1.,0,0],(len(t),1)));g,Y,bad=clean(t,X,1.0);g2,h2,O2=out["coman"];ref=O2[0];A=bones(Y[-4:].mean(0)[None],1.01)[0];best=min(np.linspace(-np.pi,np.pi,721),key=lambda a:np.linalg.norm(np.c_[A[:,0]*np.cos(a)+A[:,2]*np.sin(a),A[:,1],-A[:,0]*np.sin(a)+A[:,2]*np.cos(a)]-ref,axis=1).sum())
yaw=best+np.radians(np.interp(g,[0,.5,1.6],[YA:=float(os.environ.get("YAW","-14")),YA*.8,0]));c,s=np.cos(yaw)[:,None],np.sin(yaw)[:,None];Y=np.stack([Y[...,0]*c+Y[...,2]*s,Y[...,1],-Y[...,0]*s+Y[...,2]*c],-1);O=bones(Y,1.01);hy=G(low(O),3)
# the lens follows him there, so how far he ran comes from his speed: a standing start, then up to the 5.9 m/s measured at the cut
sp=np.interp(g,[0,.3,.6,1.0,1.7],[.9,1.2,2.5,4.6,5.9]);z0=h2[0,2]+.03*5.9;zz=z0+(np.cumsum(sp[::-1])[::-1]-sp[-1])/50;path=np.stack([h2[0,0]+.9*((1.67-g)/1.67),zz],1)
print("close turn",round(np.degrees(best)),"swapped",sw,"dropped",bad,"start",path[0].round(1))
out["coman"]=[np.r_[g,g2],np.r_[np.c_[path[:,0],hy,path[:,1]],h2],np.r_[O,O2]]
BALL=np.array(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"ball_mbappe.json"))));bl=lambda t:np.array([np.interp(t-OFF,BALL[:,0],BALL[:,j]) for j in(1,2,3)])
# where a boot meets the ball: (moment, foot). The picture shows which foot; the man is out by up to half a metre, the ball is not
# Coman's dribble, read frame by frame: -1 = whichever boot is nearer. Between 1.05-1.7 and 1.95-3.0 he really does knock it ahead and chase it
TOUCH=dict(coman=[(.05,-1),(.44,-1),(.74,-1),(.92,-1),(1.8,-1),(3.1,-1),(3.43,1),(3.62,1),(3.9,1),(4.2,1),(4.44,1),(5.325,1)],rabiot=[(6.14,1),(7.47,0)])
def toball(t):b=bl(t);v=bl(t+.06)-b;v[1]=0;v/=max(np.linalg.norm(v),1e-6);return b-v*.16
CLOSE=dict(coman=[(0,1.0,.52),(1.72,1.86,.55),(3.06,5.33,.5)])
def hug(n,g,h):
    """while the ball is at his feet in the picture, his hips stay within reach of it"""
    h=h.copy();sp=CLOSE.get(n)
    if not sp:return h
    for _ in range(3):
        T_,V_=[g[0]-1],[np.zeros(2)]
        for a,b,mxd in sp:
            for t in np.arange(a,b+1e-6,.04):
                q=np.array([np.interp(t,g,h[:,c]) for c in(0,2)]);d=bl(t)[[0,2]]-q;L_=np.linalg.norm(d);T_.append(t);V_.append(d*max(0,1-mxd/L_))
        T_.append(g[-1]+1);V_.append(V_[-1]);V_=np.array(V_);V_[0]=V_[1];mv=np.stack([G(np.interp(g,T_,V_[:,c]),5) for c in(0,1)],1);h[:,[0,2]]+=mv
    return h
SIDE=[(3.3,.05),(3.62,.25),(3.9,.34),(4.17,.42),(4.3,.46),(4.44,.38),(4.57,.16),(4.7,.1),(4.84,.1),(5.1,.06),(5.24,.14)]   # metres the ball sits to his right, read off the frames
def side(g,h,O):
    """hips go where the clip has them: the ball that far to his right and a short step in front"""
    h=h.copy();R=O[:,I["rh"]]-O[:,I["lh"]];R=np.stack([G(R[:,0],6),G(R[:,2],6)],1);R/=np.linalg.norm(R,axis=1)[:,None];F=np.stack([R[:,1],-R[:,0]],1)
    v=np.stack([np.gradient(G(h[:,c],6),g) for c in(0,2)],1);F*=np.sign((F*v)[(g>2)&(g<3)].sum());b=np.array([bl(t)[[0,2]] for t in g]);off=np.interp(g,*zip(*SIDE));w=np.clip((g-3.2)/.25,0,1)*np.clip((5.34-g)/.06,0,1);w=G(w,2)
    T_=b-R*off[:,None]-F*.28;d=np.stack([G(((T_-h[:,[0,2]])*w[:,None])[:,c],4) for c in(0,1)],1);h[:,[0,2]]+=d;return h
def near(n,g,h,O):
    h=hug(n,g,h)
    if n=="coman":h=side(g,h,O)
    """first bring the man close enough to reach it"""
    h=h.copy()
    for t,f in TOUCH.get(n,[]):
        q=np.array([np.interp(t,g,h[:,a]) for a in(0,2)]);d=toball(t)[[0,2]]-q;L_=np.linalg.norm(d);mv=d*max(0,1-.52/L_);h[:,[0,2]]+=mv*np.exp(-((g-t)/(.32 if n!="coman" else .14))**2/2)[:,None]
    return h
def strike(n,g,h,O,k):
    """then swing that boot to the ball and away again, knee bending to suit"""
    O=O.copy();TH,SH=LEN["th"]*k,LEN["sh"]*k
    for t,f in TOUCH.get(n,[]):
        i=int(np.argmin(abs(g-t)));LG=[(I["la"],I["lk"],I["lh"],I["lt"]),(I["ra"],I["rk"],I["rh"],I["rt"])]
        if f<0:f=int(np.argmin([np.linalg.norm(((O[i,q[0]]+O[i,q[3]])/2+h[i]-bl(t))[[0,2]]) for q in LG]))
        a,kn,hp,to=LG[f];mid=(O[i,a]+O[i,to])/2+h[i];d=toball(t)-mid;d[1]=max(.09-mid[1],-.3)
        w=np.exp(-((g-t)/(.085 if t in(5.325,6.14,7.47) else .065))**2/2);H0=O[:,hp];r=O[:,a]+w[:,None]*d-H0;L0=np.linalg.norm(r,axis=1);r*=(np.minimum(L0,(TH+SH)*.998)/L0)[:,None];L1=np.linalg.norm(r,axis=1);u=r/L1[:,None]
        b=O[:,kn]-H0;b=b-(b*u).sum(1)[:,None]*u;fw=O[:,to]-O[:,a];fw=fw-(fw*u).sum(1)[:,None]*u;b=b+.05*fw;b/=np.maximum(np.linalg.norm(b,axis=1),1e-6)[:,None]
        x=(TH**2-SH**2+L1**2)/(2*L1);y=np.sqrt(np.maximum(0,TH**2-x**2));ft=O[:,to]-O[:,a];on=(w>.01)[:,None];O[:,kn]=np.where(on,H0+u*x[:,None]+b*y[:,None],O[:,kn]);O[:,a]=np.where(on,H0+r,O[:,a]);O[:,to]=O[:,a]+ft
        m=(O[i,a]+O[i,to])/2+h[i];print(n,t,"boot to ball",round(float(np.linalg.norm((m-bl(t))[[0,2]])),2),"m, boot height",m[1].round(2))
    return O
def lock(g,h,O,k,kick=()):
    """a foot on the grass stays on its spot: find when each foot is down, pin it there, let the hips share the correction, bend the knee to reach"""
    dt=1/50;n=len(g);A=[I["la"],I["ra"]];W=O+h[:,None];hv=G(np.linalg.norm(np.gradient(h[:,[0,2]],dt,axis=0),axis=1),5);P=[];rep=[]
    for a in A:
        p=W[:,a];v=G(np.linalg.norm(np.gradient(p[:,[0,2]],dt,axis=0),axis=1),1.5);lo=p[:,1]<np.minimum(W[:,A[0],1],W[:,A[1],1])+.05+.02;on=lo&(v<.55*hv+.9)&(p[:,1]<.2)
        for kt,kf in kick:
            if kf<0 or A[kf]==a:on&=abs(g-kt)>.14
        runs=[];i=0
        while i<n:
            if on[i]:
                j=i
                while j+1<n and (on[j+1] or (j+3<n and on[j+2:j+4].any())):j+=1
                if j-i>=2:runs.append((i,j))
                i=j+1
            else:i+=1
        # long stands are cut where the man really shuffles his foot
        o=[]
        for i,j in runs:
            b=i
            for q in range(i,j+1):
                if np.linalg.norm(p[q,[0,2]]-p[b:q+1,[0,2]].mean(0))>.16:
                    if q-b>=2:o.append((b,q-1))
                    b=q
            if j-b>=2:o.append((b,j))
        P.append(o)
    def need(W):
        D=np.full((n,2,2),np.nan)
        for f,a in enumerate(A):
            for i,j in P[f]:c=np.median(W[i:j+1,a][:,[0,2]],0);D[i:j+1,f]=c-W[i:j+1,a][:,[0,2]]
        return D
    for _ in range(4):
        D=need(W);m=np.nanmean(np.where(np.isnan(D).all(1,keepdims=True),0,D),1);h=h.copy();h[:,[0,2]]+=G(m,3.5,axis=0);W=O+h[:,None]
    D=need(W);O=O.copy();TH,SH=LEN["th"]*k,LEN["sh"]*k
    for f,(a,kn,hp,to) in enumerate(((I["la"],I["lk"],I["lh"],I["lt"]),(I["ra"],I["rk"],I["rh"],I["rt"]))):
        d=D[:,f];w=(~np.isnan(d[:,0])).astype(float);d=np.nan_to_num(d);ww=G(w,2.2);off=G(d,2.2,axis=0)/np.maximum(ww,1e-3)[:,None]*np.minimum(1,ww*1.6)[:,None];off=np.where(w[:,None]>0,d,off)
        H0=O[:,hp];t=O[:,a]+np.c_[off[:,0],0*w,off[:,1]];r=t-H0;L0=np.linalg.norm(r,axis=1);r*=(np.minimum(L0,(TH+SH)*.998)/L0)[:,None];L1=np.linalg.norm(r,axis=1);u=r/L1[:,None]
        b=O[:,kn]-H0;b=b-(b*u).sum(1)[:,None]*u;fw=np.cross(O[:,I["rh"]]-O[:,I["lh"]],np.array([0,1.,0]));fw/=np.maximum(np.linalg.norm(fw,axis=1),1e-6)[:,None];fw*=np.sign((fw*(O[:,to]-O[:,a])).sum(1).mean() or 1);b=b+.03*fw;b/=np.maximum(np.linalg.norm(b,axis=1),1e-6)[:,None]
        x=(TH**2-SH**2+L1**2)/(2*L1);y=np.sqrt(np.maximum(0,TH**2-x**2));ft=O[:,to]-O[:,a];O[:,kn]=H0+u*x[:,None]+b*y[:,None];O[:,a]=H0+r;O[:,to]=O[:,a]+ft
    W=O+h[:,None]
    for f,a in enumerate(A):
        for i,j in P[f]:rep+=list(np.linalg.norm(np.diff(W[i:j+1,a][:,[0,2]],axis=0),axis=1)/dt)
    return h,O,(np.median(rep) if rep else 0,np.percentile(rep,90) if rep else 0,sum(len(q) for q in P))
def easy(O,k,jit=1.3):
    """no leg snaps straight: a soft limit near full stretch, the knee's direction never flips, and the small shakes are taken out"""
    O=O.copy();TH,SH=LEN["th"]*k,LEN["sh"]*k;C2=TH+SH;s=.07*C2;mx=.992*C2
    for a,kn,hp,to in((I["la"],I["lk"],I["lh"],I["lt"]),(I["ra"],I["rk"],I["rh"],I["rt"])):
        H0=O[:,hp];r=G(O[:,a]-H0,jit,axis=0);ft=G(O[:,to]-O[:,a],jit,axis=0);ft*=(LEN["ft"]*k/np.maximum(np.linalg.norm(ft,axis=1),1e-6))[:,None];L0=np.linalg.norm(r,axis=1);L1=np.where(L0>mx-s,mx-s*np.exp(-(L0-(mx-s))/s),L0);u=r/L0[:,None]
        b=O[:,kn]-H0;b=b-(b*u).sum(1)[:,None]*u;ln=np.linalg.norm(b,axis=1);fw=ft-(ft*u).sum(1)[:,None]*u;b=b+.09*fw/np.maximum(np.linalg.norm(fw,axis=1),1e-6)[:,None];b=G(b,2.2,axis=0);b=b-(b*u).sum(1)[:,None]*u;b/=np.maximum(np.linalg.norm(b,axis=1),1e-6)[:,None]
        x=(TH**2-SH**2+L1**2)/(2*L1);y=np.sqrt(np.maximum(0,TH**2-x**2));O[:,kn]=H0+u*x[:,None]+b*y[:,None];O[:,a]=H0+u*L1[:,None];O[:,to]=O[:,a]+ft
    return O
res={};import math
KK=dict(H)
for n in out:
    g,h,O=out[n];h=near(n,g,h,O);h,O,q=lock(g,h,O,KK[n],TOUCH.get(n,()));h[:,1]=G(low(O),2);O=strike(n,g,h,O,KK[n]);O=easy(O,KK[n]);h[:,1]=G(low(O),1.5);out[n]=[g,h,O];print(f"{n:7} standing foot slides {q[0]:.2f} m/s (9 in 10 under {q[1]:.2f}), {q[2]} steps")
for n,(g,h,O) in out.items():
    cut=[g[0]-1]+[c for ab in gaps.get(n,[]) for c in ab]+[g[-1]+1];res[n]=[]
    for a,b in zip(cut[::2],cut[1::2]):
        a,b=max(a,g[0]),min(b,g[-1])
        if b-a<.55:continue
        q=np.arange(a,b,DT);F=lambda m:np.stack([np.interp(q,g,m[:,i]) for i in range(m.shape[1])],1);hh=F(h);OO=F(O.reshape(len(g),-1)).reshape(len(q),-1,3)
        if n=="coman":
            k=abs(q-1.66)<.5;hh[:,0]=np.where(k,G(hh[:,0],3),hh[:,0]);hh[:,2]=np.where(k,G(hh[:,2],3),hh[:,2]);OO=np.where((abs(q-1.66)<.12)[:,None,None],G(OO,1.5,axis=0),OO)
        res[n].append(dict(t0=round(float(q[0])-OFF,3),dt=DT,names=J,hips=hh.round(3).tolist(),j=(OO+hh[:,None]).round(3).tolist()))
    if not res[n]:del res[n]
    else:print(n,[(round(c["t0"]+OFF,2),round(c["t0"]+OFF+len(c["j"])*DT,2)) for c in res[n]])
json.dump(res,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"move_mbappe.json"),"w"),separators=(",",":"))
