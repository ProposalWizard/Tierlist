"""stride.py : puts a recorded footballer's strides under a man while he runs, along his own measured path. One angle from behind sees knees and feet too flat, so he seems to glide.
ride(cap, clips, a, b, touches, OFF): cap = one piece of move_*.json, a..b = clip time where the strides take over, touches = [(time, 'l'|'r')] when a boot must be at the ball. Ball, route, tackles, passes and shots stay as measured."""
import numpy as np;from scipy.ndimage import gaussian_filter1d as G
ss=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((np.asarray(x)-a)/(b-a),0,1));DT=.02
def prep(c,N):
    """a clip: joints round the hips, where in the cycle the right foot is under him, metres covered per cycle"""
    I={n:i for i,n in enumerate(N)};q=np.array(c["j"])[:,[c["names"].index(n) for n in N]];m=(q[:,I["rh"]]+q[:,I["lh"]])/2;z=q[:,I["ra"],2]-m[:,2];y=q[:,I["ra"],1];vz=np.roll(z,-1)-np.roll(z,1);d=c["d"]/len(z);down=(y<y.min()+.03)&(vz<0)
    i=min(np.where(down)[0],key=lambda i:abs(z[i]));speed=-np.median(vz[down])/(2*d);m0=m.copy();m0[:,0]=m[:,0].mean();return q-np.stack([m0[:,0],0*m[:,0],m[:,2]],1)[:,None],i/len(z),speed*c["d"]
def ride(cap,clips,a,b,touches,OFF,fade=.28):
    N=cap["names"];I={n:i for i,n in enumerate(N)};h0=np.array(cap["hips"]);j0=np.array(cap["j"]);t0=cap["t0"]+OFF+cap["dt"]*np.arange(len(h0));T=np.arange(t0[0],t0[-1]-1e-6,DT);up=lambda A:np.stack([np.interp(T,t0,A[:,k]) for k in range(A.shape[1])],1);h=up(h0);o=up((j0-h0[:,None]).reshape(len(t0),-1)).reshape(len(T),-1,3)
    W=(ss(a,a+fade,T) if a>t0[0]+.05 else np.ones(len(T)))*(1-ss(b-fade,b,T));P=np.stack([G(h[:,0],11),G(h[:,2],11)],1);V=np.gradient(P,DT,axis=0);v=np.linalg.norm(V,axis=1);hd=G(np.unwrap(np.arctan2(V[:,0],V[:,1])),7);A=np.gradient(V,DT,axis=0)
    Ln=np.clip(1.7+(v-2.5)*.37,1.35,4.1);f=v/Ln;ph=np.cumsum(f)*DT
    # each touch sits at the moment that leg swings through: whole strides in between, whatever count is nearest his natural one
    if touches:
        X=[(t,float(np.interp(t,T,ph)),.8275 if s=="r" else .3275) for t,s in touches];tg=[X[0][1]+((X[0][2]-X[0][1]+.5)%1-.5)]
        for (t,p,w),(t2,p2,w2) in zip(X,X[1:]):n=max(1,round(p2-p-((w2-w)%1)))if p2-p>.9 else round(p2-p-((w2-w)%1));tg.append(tg[-1]+max(0,n)+((w2-w)%1) if n+((w2-w)%1)>0 else tg[-1]+1)
        ph=ph+np.interp(T,[x[0] for x in X],[g-x[1] for g,x in zip(tg,X)]);ph=G(ph,4);f=np.gradient(ph,DT);print("   strides between touches",[round(g2-g,2) for g,g2 in zip(tg,tg[1:])],"steps a second %.1f-%.1f"%(2*f[(T>a)&(T<b)].min(),2*f[(T>a)&(T<b)].max()))
    Ln=v/np.maximum(f,.3);loc={};CL={}
    for k in("dribble_run","run","sprint"):
        q,mid,cl=prep(clips[k],N);n=len(q);u=((ph+mid)%1)*n;i=u.astype(int)%n;r=(u%1)[:,None,None];loc[k]=q[i]*(1-r)+q[(i+1)%n]*r;CL[k]=cl
    w1=(ss(3.6,5.4,v)*(.85 if touches else 1))[:,None,None];w2=(ss(5.8,8.2,v)*.9)[:,None,None];mixk=lambda d:(d["dribble_run"]*(1-w1)+d["run"]*w1)*(1-w2)+d["sprint"]*w2;J=mixk(loc);cl=(mixk({k:np.full((len(T),1,1),x) for k,x in CL.items()}))[:,0,0];S=np.clip(Ln/cl,.7,1.2)[:,None]
    legs=[("ra","rk","rh","rt",0.),("la","lk","lh","lt",.5)];J[:,:,1]-=.02;s_,c_=np.sin(hd),np.cos(hd);R=lambda q:np.stack([q[...,0]*c_[:,None]+q[...,2]*s_[:,None],q[...,1],-q[...,0]*s_[:,None]+q[...,2]*c_[:,None]],-1);ft={k[0]:J[:,I[k[3]]]-J[:,I[k[0]]] for k in legs}
    for an,*_ in legs:J[:,I[an],2]*=S[:,0]
    Jw=R(J);lean=np.stack([G(A[:,0],8),G(A[:,1],8)],1)/9.8*.55;L_=np.linalg.norm(lean,axis=1);lean*=(np.minimum(L_,.24)/np.maximum(L_,1e-6))[:,None];anc={k[0]:Jw[:,I[k[0]]].copy() for k in legs};footv={k[0]:R(ft[k[0]][:,None])[:,0] for k in legs}
    for i in range(len(N)):Jw[:,i,0]+=lean[:,0]*Jw[:,i,1];Jw[:,i,2]+=lean[:,1]*Jw[:,i,1]
    base=np.stack([P[:,0],0*v,P[:,1]],1);Wd=Jw+base[:,None]
    for an,_,_,_,mid in legs:
        q=anc[an]+base
        for k in range(int(np.floor(ph[0])),int(ph[-1])+2):
            d=ph-(k+mid);on=np.abs(d)<.2
            if not on.any() or d[0]>0 or d[-1]<0:continue
            i=int(np.argmin(abs(d)));w=1-ss(.07,.2,np.abs(d));q[:,[0,2]]+=w[:,None]*(q[i,[0,2]]-q[:,[0,2]])
        Wd[:,I[an]]=q
    hips=(Wd[:,I["rh"]]+Wd[:,I["lh"]])/2;h2=h*(1-W)[:,None]+hips*W[:,None];Of=o*(1-W)[:,None,None]+(Wd-hips[:,None])*W[:,None,None];wa={x:(o[:,I[x]]+h)*(1-W)[:,None]+Wd[:,I[x]]*W[:,None] for x in("ra","la")}
    ln=lambda p,q:np.linalg.norm(j0[:,I[p]]-j0[:,I[q]],axis=1).mean();k_,kS,LF=ln("rk","rh"),ln("ra","rk"),ln("rt","ra")
    for an,kn,hi,to,_ in legs:
        r=wa[an]-h2-Of[:,I[hi]];L0=np.linalg.norm(r,axis=1);C2=k_+kS;s=.06*C2;mx=.992*C2;L1=np.where(L0>mx-s,mx-s*np.exp(-(L0-(mx-s))/s),L0);u=r/L0[:,None];fv=(o[:,I[to]]-o[:,I[an]])*(1-W)[:,None]+footv[an]*W[:,None];fv*=(LF/np.linalg.norm(fv,axis=1))[:,None]
        bb=Of[:,I[kn]]-Of[:,I[hi]];bb=bb-(bb*u).sum(1)[:,None]*u;g=fv-(fv*u).sum(1)[:,None]*u;bb=bb+.08*g/np.maximum(np.linalg.norm(g,axis=1),1e-6)[:,None];bb/=np.linalg.norm(bb,axis=1)[:,None];x=(k_**2-kS**2+L1**2)/(2*L1);y=np.sqrt(np.maximum(0,k_**2-x**2));e=(W>0)[:,None]
        Of[:,I[kn]]=np.where(e,Of[:,I[hi]]+u*x[:,None]+bb*y[:,None],Of[:,I[kn]]);Of[:,I[an]]=np.where(e,Of[:,I[hi]]+u*L1[:,None],Of[:,I[an]]);Of[:,I[to]]=np.where(e,Of[:,I[an]]+fv,Of[:,I[to]])
    m=(T>a+fade)&(T<b-fade);print("   speed %.1f-%.1f m/s, boots lift to R %.2f L %.2f m, longest stride %.1f m"%(v[m].min(),v[m].max(),(Of[:,I["ra"],1]+h2[:,1])[m].max(),(Of[:,I["la"],1]+h2[:,1])[m].max(),Ln[m].max()))
    cap.update(t0=round(float(T[0])-OFF,3),dt=DT,hips=h2.round(3).tolist(),j=(Of+h2[:,None]).round(3).tolist());return cap
