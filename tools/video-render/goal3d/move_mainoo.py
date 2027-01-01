"""move_mainoo.py DIR : everyone's own movement, read from both angles -> move_mainoo.json (bones) and pos_mainoo.json (paths for the moments nobody filmed him).
World t = TV time - 5.8. The sharp TV angle (pa, pb) leads; the high camera (ph) fills what it missed, moved onto it where both saw him. Steps are track/body.py's; here only who touches the ball, when and with which foot."""
import json,sys,os,numpy as np;from scipy.ndimage import gaussian_filter1d as G
H_=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H_+"/track");import body as B;from body import I,LEN,low,lock,easy,J;from cam import Cam
D=sys.argv[1];SRC=[("pa",Cam(D+"/tv_a.json"),0.,"b"),("pb",Cam(D+"/tv_b.json"),0.,"b"),("ph",Cam(D+"/hi.json"),2.47,"t")];OFF=5.8;DT=1/25;BALL=np.array(json.load(open(H_+"/ball_mainoo.json")));bl=lambda t:np.array([np.interp(t-OFF,BALL[:,0],BALL[:,j]) for j in(1,2,3)]);FT=json.load(open(D+"/feet.json"))
K=dict(mai=.972,uras=1.03,ugar=1.0,uwb=1.02,ubru=.99,umct=1.07,uamr=1.03,s2=1.02,s3=1.04,s6=1.0,s24=1.03,s8=.99,s16=1.05,s17=1.0,s20=.96,ref=1.01,gk=1.03)
# (moment, foot 0 left 1 right -1 nearer), read frame by frame off big crops
TOUCH=dict(mai=[(5.8,1),(6.13,0),(6.55,0),(18.74,1)],uras=[(7.72,0),(9.05,-1),(9.41,1)],ugar=[(13.53,-1),(14.03,-1),(14.52,-1),(14.95,-1),(15.5,-1),(16.05,-1),(16.72,1)],ubru=[(17.69,1)]);HARD=(6.55,9.41,16.72,17.69,18.74)
def man(n,k,sm=5):
    """B.man for more than one angle"""
    R=[]
    for d,C,of,tg in SRC:
        p=f"{D}/{d}/{n}_{tg}.npz"
        if not os.path.exists(p) or len(np.load(p)["t"])<4:continue
        import body;_g=C.gr;_at=C.at;C.gr=lambda q,t,y=0.,_g=_g,of=of:_g(q,t-of,y);C.at=lambda t,_at=_at,of=of:_at(t-of);t,X,U=B.load(p,C);hp=U[:,[I["lh"],I["rh"]]].mean(1);P=np.array([C.gr(q,ti,.93*k) for q,ti in zip(hp,t)]);m=np.array([abs(C_px(C,q,ti,of)) for q,ti in zip(P,t)]);C.gr=_g;C.at=_at
        # a reading that is crumpled up, or not where he stands, is no reading
        tor=np.linalg.norm(U[:,0]-hp,axis=1)/m;leg=np.maximum(np.linalg.norm(U[:,I["la"]]-hp,axis=1),np.linalg.norm(U[:,I["ra"]]-hp,axis=1))/m;f=np.array(FT[n]);Fx=np.stack([np.interp(t,f[:,0],f[:,1]),np.interp(t,f[:,0],f[:,2])],1);P=P.copy()
        if d=="ph":  # the high camera looks along the grass, so distance drifts: only its small movements count, his measured feet say where he is
            e=P[:,[0,2]]-Fx;e=np.stack([np.array([np.median(e[max(0,i-9):i+10,a]) for i in range(len(e))]) for a in(0,1)],1);P[:,[0,2]]-=np.stack([G(e[:,a],6) for a in(0,1)],1)
        dd=np.hypot(P[:,0]-Fx[:,0],P[:,2]-Fx[:,1]);ok=(tor>.27)&(tor<.68)&(leg>.52)&(leg<1.12)&(dd<1.3)
        fw=P-C.C;fw[:,1]=0;fw/=np.linalg.norm(fw,axis=1)[:,None];R.append([d,t[ok],X[ok],U[ok],P[ok],fw[ok]])
    if not R:return None
    main=[r for r in R if r[0]!="ph"];hi=[r for r in R if r[0]=="ph"];parts=list(main)
    if hi:
        d,t,X,U,P,fw=hi[0];P=P.copy()
        if main:
            mt=np.concatenate([r[1] for r in main]);mP=np.concatenate([r[4] for r in main]);o=np.argsort(mt);mt,mP=mt[o],mP[o];near=lambda x:np.abs(mt[:,None]-x[None]).min(0);q=near(t)<.06
            if q.sum()>5:e=np.stack([np.interp(t[q],mt,mP[:,a])-P[q][:,a] for a in range(3)],1);e=np.stack([G(np.interp(t,t[q],e[:,a]),12) for a in range(3)],1);P=P+e
            keep=near(t)>.10
        else:keep=np.ones(len(t),bool)
        parts.append([d,t[keep],X[keep],U[keep],P[keep],fw[keep]])
    t=np.concatenate([r[1] for r in parts]);o=np.argsort(t);t=t[o];X,U,P,fw=[np.concatenate([r[a] for r in parts])[o] for a in(2,3,4,5)];q=np.r_[True,np.diff(t)>1e-3];t,X,U,P,fw=t[q],X[q],U[q],P[q],fw[q]
    if len(t)<8:return None
    X,U,sw=B.unswap(t,X,U);X=B.upright(t,X,fw);g,Y,bad=B.clean(t,X);O=B.bones(Y,k);hy=G(low(O),3);P=P[:,[0,2]];md=np.median(np.stack([P[np.clip(np.arange(len(P))+s,0,len(P)-1)] for s in range(-4,5)]),0);ok=np.linalg.norm(P-md,axis=1)<.6;fe=np.array(FT[n]);ff=lambda x,a:np.interp(x,fe[:,0],G(fe[:,1+a],1.));gp=np.stack([G(ff(g,a)+np.interp(g,t[ok],G(P[ok][:,a]-ff(t[ok],a),1.5)),sm) for a in(0,1)],1)  # where no joint was read he keeps to his measured feet
    gaps=[(round(float(a),2),round(float(b),2)) for a,b in zip(t[:-1],t[1:]) if b-a>.16];v=np.linalg.norm(np.gradient(gp,g,axis=0),axis=1);return g,np.c_[gp[:,0],hy,gp[:,1]],O,dict(n=len(t),swapped=sw,dropped=bad,top=round(float(v.max()),1),gaps=gaps)
def C_px(C,q,t,of):
    from cam import proj;c=C.at(t);return np.exp(c[2])/np.linalg.norm(q-C.C)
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
def apart(g,O,free=()):
    """one angle from behind reads the legs too close together and they cross: each ankle (and a little of the knee) stays on its own side of the middle, except while he swings at the ball"""
    O=O.copy();R=O[:,I["rh"]]-O[:,I["lh"]];R[:,1]=0;R=G(R,2,axis=0);R/=np.maximum(np.linalg.norm(R,axis=1),1e-6)[:,None];keep=np.ones(len(g))
    for a,b in free:keep*=1-np.clip(np.minimum((g-a)/.08,(b-g)/.12),0,1)
    for sd,a,k,t in((1,"ra","rk","rt"),(-1,"la","lk","lt")):
        s=(O[:,I[a]]*R).sum(1)*sd;need=np.maximum(0,.065-s);need=G(need,1.5)*keep
        for j,w in((a,1),(t,1),(k,.5)):O[:,I[j]]+=R*(need*sd*w)[:,None]
    return O
FREE=dict(mai=[(5.7,6.7),(18.55,18.95)],uras=[(7.4,7.95),(9.25,9.6)],ugar=[(16.55,16.9)],ubru=[(17.5,17.85)],gk=[(18.8,40)],s2=[(18.3,18.9)]);HOLD=dict(gk=1.,s2=1.)
res,pos={},{}
def keeper(k=1.03):
    """Ortega is too often half hidden to read: on the clip he stays on his feet, bent low, shuffles across and sinks as the ball passes him"""
    f=np.array(FT["gk"]);g=np.arange(max(f[0,0],13.),21.,DT);x,z=[G(np.interp(g,f[:,0],f[:,a]),6) for a in(1,2)];lowk=np.interp(g,[13,16.5,17.6,18.6,19.0,19.4,21],[.86,.82,.74,.70,.62,.55,.55])*k;out=[];ph=np.cumsum(np.hypot(np.gradient(x),np.gradient(z)))/.55
    for i,t in enumerate(g):
        b=bl(min(t,19.36));fw=np.array([b[0]-x[i],b[2]-z[i]]);
        if i:fw=hd*6+fw/np.linalg.norm(fw)
        fw/=np.linalg.norm(fw);hd=fw;F=np.array([fw[0],0,fw[1]]);R=np.array([-fw[1],0,fw[0]]);hy=lowk[i];bend=np.interp(hy,[.55,.9],[1.05,.45]);q={};w=lambda r,y,d:R*r+F*d+np.array([0,y,0]);S=np.sin(bend);Cb=np.cos(bend);reach=ss3(18.75,19.1,t)
        q["neck"]=w(0,.50*Cb,.50*S);q["head"]=w(0,.50*Cb+.20,.50*S+.10)
        for sd,a in((1,"r"),(-1,"l")):
            st=max(0,np.sin(np.pi*2*(ph[i]+(0 if sd>0 else .5))))*.09*min(1,np.hypot(x[i]-x[i-1],z[i]-z[i-1])/DT/1.) if i else 0;q[a+"s"]=w(.19*sd,.46*Cb,.46*S);q[a+"e"]=w(.33*sd,.46*Cb-.20,.46*S+.10);rr=reach if sd>0 else 0;q[a+"w"]=w(sd*(.38+.14*rr),.46*Cb-.30-.16*rr,.46*S+.30);q[a+"h"]=w(.10*sd,0,0);an=w(.33*sd,.09+st-hy,-.05);h_=q[a+"h"];L=np.linalg.norm(an-h_);T_=.44*k;u=(an-h_)/L;c_=min(.98,L/2/T_);kn=h_+u*L/2+(F*.85+R*.25*sd)/np.hypot(.85,.25)*T_*np.sqrt(1-c_**2);q[a+"k"]=kn;q[a+"a"]=an;q[a+"t"]=an+F*.15+R*.05*sd+np.array([0,-.06,0])
        hp=np.array([x[i],hy,z[i]]);out.append([(q[n]*1+hp).round(3).tolist() for n in J])
    res["gk"]=[dict(t0=round(float(g[0])-OFF,3),dt=DT,names=J,hips=[[round(float(a),3),round(float(c),3),round(float(b_),3)] for a,c,b_ in zip(x,lowk,z)],j=out)];pos["gk"]=[[round(float(t)-OFF,3),round(float(a),2),round(float(c),2)] for t,a,c in zip(g[::5],x[::5],z[::5])]
ss3=lambda a,b,x:(lambda u:u*u*(3-2*u))(min(1,max(0,(x-a)/(b-a))))
# too small for joints: a recorded footballer's strides along his measured feet, a boot on the ball at each touch seen in the clip
MADE=dict(ugar=(7.6,17.9,"mbe"))
def made(n,k):
    import stride;a,b,cf=MADE[n];f=np.array(FT[n]);g=np.arange(a,b,DT);h=np.stack([G(np.interp(g,f[:,0],f[:,1]),5),0*g+.93*k,G(np.interp(g,f[:,0],f[:,2]),5)],1);h=near(n,g,h);h[:,0]=G(h[:,0],3);h[:,2]=G(h[:,2],3);c0=res["mai"][0];O0=(np.array(c0["j"][0])-np.array(c0["hips"][0]))*k/K["mai"]
    c=dict(t0=round(a-OFF,3),dt=DT,names=J,hips=h.tolist(),j=(np.repeat(O0[None],len(g),0)+h[:,None]).tolist());stride.ride(c,json.load(open(f"{H_}/clips_{cf}.json")),a-1,b+1,[(t,"r") for t,_ in TOUCH[n]],OFF);g=c["t0"]+OFF+c["dt"]*np.arange(len(c["j"]));h=np.array(c["hips"]);O=np.array(c["j"])-h[:,None];TOUCH[n]=[(t,1) for t,_ in TOUCH[n]];O=strike(n,g,h,O,k);O=easy(O,k);c.update(j=(O+h[:,None]).round(3).tolist(),hips=h.round(3).tolist());res[n]=[c]
    i=(f[:,0]<a+.2)|(f[:,0]>b-.2);P=np.array(sorted([tuple(q) for q in f[i][::3]]+[(t,x,z) for t,(x,_,z) in zip(g[10:-10:12],h[10:-10:12])]));pos[n]=[[round(float(t)-OFF,3),round(float(x),2),round(float(z),2)] for t,x,z in P]
for n,k in K.items():
    if n=="gk":keeper(k);print("gk crouch and shuffle, as seen");continue
    if n in MADE:made(n,k);print(n,'recorded strides on his own path');continue
    r=man(n,k)
    if r is None:
        f=np.array(FT[n]);pos[n]=[[round(float(t)-OFF,3),round(float(x),2),round(float(z),2)] for t,x,z in f[::3]];res[n]=[];print(n,"no joints: a recorded run on his measured path");continue
    g,h,O,i=r
    for w_ in("le","re","lw","rw"):O[:,I[w_]]=G(O[:,I[w_]],2.6,axis=0)
    O=apart(g,O,FREE.get(n,()));h=near(n,g,h);h,O,q=lock(g,h,O,k,TOUCH.get(n,()));h[:,1]=G(low(O),2);O=strike(n,g,h,O,k);O=easy(O,k);h[:,1]=G(low(O),1.5)
    print(f"{n:4} {g[0]:.2f}-{g[-1]:.2f} frames {i['n']} swapped {i['swapped']} dropped {i['dropped']} hips {h[:,1].min():.2f}-{h[:,1].max():.2f} top {i['top']} m/s | standing foot slides {q[0]:.2f} m/s (9 in 10 under {q[1]:.2f}) | nothing seen {[x for x in i['gaps'] if x[1]-x[0]>.3]}")
    res[n]=[];cut=[g[0]-1]+[c for ab in i["gaps"] if ab[1]-ab[0]>.3 for c in ab]+[g[-1]+1]
    for a,b in zip(cut[::2],cut[1::2]):
        a,b=max(a,g[0]),min(b,g[-1])
        if b-a<.5:continue
        u=np.arange(a,b,DT)
        if n in HOLD and b>=g[-1]-.01:u=np.r_[u,np.full(int(HOLD[n]/DT),u[-1])]
        F=lambda m:np.stack([np.interp(u,g,m[:,j]) for j in range(m.shape[1])],1);hh=F(h);OO=F(O.reshape(len(g),-1)).reshape(len(u),-1,3);res[n].append(dict(t0=round(float(u[0])-OFF,3),dt=DT,names=J,hips=hh.round(3).tolist(),j=(OO+hh[:,None]).round(3).tolist()))
    # the path: his feet as measured over both angles, and the pinned hips wherever his own movement plays
    f=np.array(FT[n]);T=np.arange(min(f[0,0],g[0]),max(f[-1,0],g[-1]),.1);on=np.zeros(len(T))
    for c in res[n]:a=c["t0"]+OFF;b=a+DT*(len(c["j"])-1);on=np.maximum(on,np.clip(np.minimum((T-a)/.3+1,(b-T)/.3+1),0,1)*((T>a-.3)&(T<b+.3)))
    px=[np.interp(T,f[:,0],f[:,j])*(1-on)+np.interp(T,g,h[:,2*j-2])*on for j in(1,2)];P=np.stack([G(p,1.2,mode="nearest") for p in px],1);v0=(P[4]-P[0])/.4;v1=(P[-1]-P[-5])/.4;v1=v1*min(1,4/max(np.hypot(*v1),1e-6))
    pos[n]=[[round(float(t)-OFF,3),round(float(x),2),round(float(z),2)] for t,x,z in [[T[0]-d,*(P[0]-v0*d)] for d in(1.5,.5)]+[[t,*p] for t,p in zip(T[::3],P[::3])]+[[T[-1]+d,*(P[-1]+v1*(d-.15*d*d))] for d in(.1,1,2,3)]]
# where he simply runs, the strides are a recorded footballer's (stride.py); touches, turns, the pass and the shot stay his own
import stride;RIDE=json.load(open(H_+"/ride_mainoo.json")) if os.path.exists(H_+"/ride_mainoo.json") else {}
for n,rs in RIDE.items():
    for a,b,tc,cf in rs:
        cl=json.load(open(f"{H_}/clips_{cf}.json"))
        for c in res[n]:
            e=c["t0"]+OFF+len(c["j"])*c["dt"]
            if c["t0"]+OFF<a+.3 and e>a+.8:print(n,a,b);stride.ride(c,cl,a,min(b,e-.02),[tuple(q) for q in tc],OFF);break
        else:print(n,a,b,"no piece of movement there")
# no man stands inside another: Walker keeps a body's width from Mainoo
def clear(a,b,gap=.66):
    F=lambda n:[(c["t0"]+c["dt"]*np.arange(len(c["hips"])),np.array(c["hips"])) for c in res[n]]
    for c in res[a]:
        t=c["t0"]+c["dt"]*np.arange(len(c["hips"]));h=np.array(c["hips"]);mv=np.zeros((len(t),2))
        for u,q in F(b):
            on=(t>=u[0])&(t<=u[-1]+1.2);p=np.stack([np.interp(t,u,q[:,k]) for k in(0,2)],1);d=h[:,[0,2]]-p;L=np.linalg.norm(d,axis=1);n=d/np.maximum(L,1e-6)[:,None];mv+=n*(np.maximum(0,gap-L)*on)[:,None]
        mv=np.stack([G(mv[:,k],3) for k in(0,1)],1)*1.1;m3=np.stack([mv[:,0],0*mv[:,0],mv[:,1]],1);c["hips"]=(h+m3).round(3).tolist();c["j"]=(np.array(c["j"])+m3[:,None]).round(3).tolist();print(a,"moved off",b,"by up to",np.linalg.norm(mv,axis=1).max().round(2))
clear("s2","mai")
# the tracker puts his right hand inside his body at the strike. The photo of him in this final shows that arm out to the side, hand up: so it is
def arm(n,t0,t1,ease=.14):
    for c in res[n]:
        N=c["names"];I_={q:N.index(q) for q in("ls","rs","re","rw")};j=np.array(c["j"])
        for i in range(len(j)):
            t=c["t0"]+i*c["dt"]+OFF;u=ss3(t0-ease,t0,t)*(1-ss3(t1,t1+ease,t))
            if u<=0:continue
            p=j[i];R=p[I_["rs"]]-p[I_["ls"]];R/=np.linalg.norm(R);Fw=np.cross([0,1.,0],R);Fw[1]=0;Fw/=np.linalg.norm(Fw);La=max(.25,np.linalg.norm(p[I_["re"]]-p[I_["rs"]]));Lb=max(.24,np.linalg.norm(p[I_["rw"]]-p[I_["re"]]));d=lambda v:v/np.linalg.norm(v);U=np.array([0,1.,0])
            a=p[I_["rs"]]+d(R*.80-U*.55-Fw*.10)*La;b=a+d(R*.42+U*.62+Fw*.50)*Lb;j[i,I_["re"]]=p[I_["re"]]*(1-u)+a*u;j[i,I_["rw"]]=p[I_["rw"]]*(1-u)+b*u
        c["j"]=j.round(3).tolist()
arm("mai",18.55,19.0)
json.dump(res,open(H_+"/move_mainoo.json","w"),separators=(",",":"));json.dump(pos,open(H_+"/pos_mainoo.json","w"),separators=(",",":"))
