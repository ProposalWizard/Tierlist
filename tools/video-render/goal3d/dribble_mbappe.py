"""Coman's run with the ball, 0.45 to 5.2 s: one TV angle can't show his legs well enough (he glided), so the strides are a recorded footballer's
(clips_coman.json, from clips.cjs) laid along the measured route. He touches it with the right foot once a cycle; the ball leaves the boot fast, slows, and he catches it up.
Run last: python3 dribble_mbappe.py (after ball_mbappe.py and move_mbappe.py). The tackle before and the pass after stay the TV ones."""
import json,os,numpy as np
from scipy.ndimage import gaussian_filter1d as G
H_=os.path.dirname(os.path.abspath(__file__));F=lambda n:os.path.join(H_,n);OFF=7.25;DT=.02
M=json.load(open(F("move_mbappe.json")));c=M["coman"][0]
if "raw" not in c:c["raw"]=dict(t0=c["t0"],dt=c["dt"],hips=c["hips"],j=c["j"],ball=json.load(open(F("ball_mbappe.json"))))
raw=c["raw"];N=c["names"];I={n:i for i,n in enumerate(N)};h0=np.array(raw["hips"]);j0=np.array(raw["j"]);t0=raw["t0"]+OFF+raw["dt"]*np.arange(len(h0))
T=np.arange(t0[0],t0[-1]-1e-6,DT);up=lambda A:np.stack([np.interp(T,t0,A[:,k]) for k in range(A.shape[1])],1);h=up(h0);o=up((j0-h0[:,None]).reshape(len(t0),-1)).reshape(len(T),-1,3)
ss=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((np.asarray(x)-a)/(b-a),0,1))
W=ss(.42,.78,T)*(1-ss(4.97,5.2,T))                                                   # how much is the recorded run
P=np.stack([G(h[:,0],14),G(h[:,2],14)],1);V=np.gradient(P,DT,axis=0);v=np.linalg.norm(V,axis=1);hd=G(np.unwrap(np.arctan2(V[:,0],V[:,1])),8);A=np.gradient(V,DT,axis=0)
# stride: longer when faster; the left foot is down for the pass, so the right one can swing at it
Ln=np.clip(1.7+(v-2.5)*.34,1.35,3.05);ph=np.cumsum(v/Ln)*DT;ph+=.5-np.interp(5.28,T,ph)%1
C=json.load(open(F("clips_coman.json")));MID=dict(dribble_run=.245,run=.5625);CL=dict(dribble_run=2.144,run=2.46);loc={}
for k in MID:
    q=np.array(C[k]["j"]);ix=[C[k]["names"].index(n) for n in N];q=q[:,ix];m=(q[:,I["rh"]]+q[:,I["lh"]])/2;m[:,0]=m[:,0].mean();u=((ph+MID[k])%1)*48;a=u.astype(int)%48;b=(a+1)%48;f=(u%1)
    q=q-np.stack([m[:,0],0*m[:,0],m[:,2]],1)[:,None];loc[k]=q[a]*(1-f)[:,None,None]+q[b]*f[:,None,None]
w2=.7*ss(3.9,5.6,v)[:,None,None];J=loc["dribble_run"]*(1-w2)+loc["run"]*w2;cl=CL["dribble_run"]*(1-w2[:,0,0])+CL["run"]*w2[:,0,0]
S=(Ln/cl)[:,None];legs=[("ra","rk","rh","rt",0.),("la","lk","lh","lt",.5)];J[:,:,1]-=.02
# into the world: turn to face the way he runs, lean into the bend and the acceleration
s_,c_=np.sin(hd),np.cos(hd);R=lambda q:np.stack([q[...,0]*c_[:,None]+q[...,2]*s_[:,None],q[...,1],-q[...,0]*s_[:,None]+q[...,2]*c_[:,None]],-1)
ft={k:J[:,I[k[3]]]-J[:,I[k[0]]] for k in legs};
for a,_,_,to,_ in legs:J[:,I[a],2]*=S[:,0]
Jw=R(J);lean=np.stack([G(A[:,0],8),G(A[:,1],8)],1)/9.8*.55;L_=np.linalg.norm(lean,axis=1);lean*=(np.minimum(L_,.24)/np.maximum(L_,1e-6))[:,None]
hp=(Jw[:,I["rh"]]+Jw[:,I["lh"]])/2;knee={k[1]:Jw[:,I[k[1]]].copy() for k in legs};anc={k[0]:Jw[:,I[k[0]]].copy() for k in legs};footv={k[0]:R(ft[k][:,None])[:,0] for k in legs}
for i in range(len(N)):Jw[:,i,0]+=lean[:,0]*Jw[:,i,1];Jw[:,i,2]+=lean[:,1]*Jw[:,i,1]
Wd=Jw+np.stack([P[:,0],0*v,P[:,1]],1)[:,None];slide=[]
for a,_,_,_,mid in legs:                                                              # the foot that is down stays exactly where it landed
    an=anc[a]+np.stack([P[:,0],0*v,P[:,1]],1);n0=int(np.floor(ph[0]))
    for k in range(n0,int(ph[-1])+2):
        d=ph-(k+mid);on=np.abs(d)<.2
        if not on.any() or d[0]>0 or d[-1]<0:continue
        i=int(np.argmin(abs(d)));w=1-ss(.09,.2,np.abs(d));slide.append(np.linalg.norm(an[np.abs(d)<.09][:,[0,2]]-an[i,[0,2]],axis=1).max());an[:,[0,2]]+=w[:,None]*(an[i,[0,2]]-an[:,[0,2]])
    Wd[:,I[a]]=an
hips=(Wd[:,I["rh"]]+Wd[:,I["lh"]])/2
h2=h*(1-W)[:,None]+hips*W[:,None];O=o*(1-W)[:,None,None]+(Wd-hips[:,None])*W[:,None,None]
wa={a:(o[:,I[a]]+h)*(1-W)[:,None]+Wd[:,I[a]]*W[:,None] for a in("ra","la")}
k_=np.linalg.norm(j0[:,I["rk"]]-j0[:,I["rh"]],axis=1).mean();kS=np.linalg.norm(j0[:,I["ra"]]-j0[:,I["rk"]],axis=1).mean();LF=np.linalg.norm(j0[:,I["rt"]]-j0[:,I["ra"]],axis=1).mean()
for a,kn,hi,to,_ in legs:                                                             # legs solved again so the thigh and shin keep their length
    r=wa[a]-h2-O[:,I[hi]];L0=np.linalg.norm(r,axis=1);C2=k_+kS;s=.06*C2;mx=.992*C2;L1=np.where(L0>mx-s,mx-s*np.exp(-(L0-(mx-s))/s),L0);u=r/L0[:,None]
    fv=o[:,I[to]]-o[:,I[a]];fv=fv*(1-W)[:,None]+footv[a]*W[:,None];fv*=(LF/np.linalg.norm(fv,axis=1))[:,None]
    b=O[:,I[kn]]-O[:,I[hi]];b=b-(b*u).sum(1)[:,None]*u;g=fv-(fv*u).sum(1)[:,None]*u;b=b+.08*g/np.maximum(np.linalg.norm(g,axis=1),1e-6)[:,None];b/=np.linalg.norm(b,axis=1)[:,None]
    x=(k_**2-kS**2+L1**2)/(2*L1);y=np.sqrt(np.maximum(0,k_**2-x**2));e=(W>0)[:,None];O[:,I[kn]]=np.where(e,O[:,I[hi]]+u*x[:,None]+b*y[:,None],O[:,I[kn]]);O[:,I[a]]=np.where(e,O[:,I[hi]]+u*L1[:,None],O[:,I[a]]);O[:,I[to]]=np.where(e,O[:,I[a]]+fv,O[:,I[to]])
jw=O+h2[:,None]
# the ball: against the right boot once a stride, a straight roll in between, quick off the foot then slowing
B=np.array(raw["ball"]);br=lambda t:np.array([np.interp(t-OFF,B[:,0],B[:,k]) for k in(1,2,3)]);tt=[float(np.interp(k-.1725,ph,T)) for k in range(int(ph[0])-1,int(ph[-1])+2) if ph[0]<k-.1725<ph[-1]]
tt=[t for t in tt if .74<t<5.0];big=int(np.argmin([abs(t-2.35) for t in tt]));skip=tt.pop(big);at=lambda A_,t:np.array([np.interp(t,T,A_[:,k]) for k in range(A_.shape[1])])
tt=[(t,"r") for t in tt]+[(t,"l") for t in [float(np.interp(k+.3275,ph,T)) for k in range(int(ph[0])-1,int(ph[-1])+2)] if .8<t<1.15]   # one with the left in the first burst, so it stays close
tt.sort();K=[(.44,br(.44))]
for t,f in tt:d=np.array([np.sin(np.interp(t,T,hd)),0,np.cos(np.interp(t,T,hd))]);q=at(jw[:,I[f+"t"]],t)*.8+at(jw[:,I[f+"a"]],t)*.2+d*.155;q[1]=.115;K.append((t,q))
K.append((5.325,br(5.325)));K[0][1][1]=K[-1][1][1]=.115;new=[]
for (ta,a),(tb,b) in zip(K,K[1:]):
    for t in np.arange(ta,tb,.02):u=(t-ta)/(tb-ta);new.append([t-OFF,*(a+(b-a)*(u+.45*u*(1-u)))])
ball=[q for q in B.tolist() if q[0]+OFF<.44-.001]+new+[q for q in B.tolist() if q[0]+OFF>=5.325-.001]
if abs(ball[len([q for q in B if q[0]+OFF<.44-.001])+len(new)][0]+OFF-5.325)>.005:ball.insert(len(ball)-len([q for q in B if q[0]+OFF>=5.325-.001]),[5.325-OFF,*K[-1][1]])
c.update(t0=round(float(T[0])-OFF,3),dt=DT,hips=h2.round(3).tolist(),j=jw.round(3).tolist());json.dump(M,open(F("move_mbappe.json"),"w"),separators=(",",":"));json.dump([[round(x,3) for x in q] for q in ball],open(F("ball_mbappe.json"),"w"))
bb=np.array(ball);bt=np.stack([np.interp(T-OFF,bb[:,0],bb[:,k]) for k in(1,2,3)],1);m=(T>.8)&(T<4.95);gap=np.linalg.norm((bt-h2)[:,[0,2]],axis=1);toe=lambda s:np.linalg.norm(jw[:,I[s+"t"]]-bt,axis=1)
print("touches",[(round(t,2),f) for t,f in tt],"knocked ahead past",round(skip,2));print("speed %.1f-%.1f m/s | ball ahead of hips %.2f-%.2f m | boots lift to R %.2f L %.2f m | hips bob %.2f m | foot slide before pinning worst %.2f m"%(v[m].min(),v[m].max(),gap[m].min(),gap[m].max(),jw[m,I["ra"],1].max(),jw[m,I["la"],1].max(),np.ptp(h2[m,1]),max(slide)))
print("nearest left toe to ball %.2f, right %.2f | at touches"%(toe("l")[m].min(),toe("r")[m].min()),[round(float(np.interp(t,T,toe(f))),2) for t,f in tt]);print("lowest joint %.2f"%jw[m][:,:,1].min())
