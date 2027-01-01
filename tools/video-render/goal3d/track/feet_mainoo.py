"""feet_mainoo.py DIR : names the paths link.py found (read off its numbered pictures) -> DIR/feet.json {who:[[t,x,z]..]} every .1 s. t = TV clip time."""
import json,sys,numpy as np;from scipy.ndimage import gaussian_filter1d as G
D=sys.argv[1];L={k["id"]:k for k in json.load(open(D+"/links.json"))};A,Z=0,99
# who: (path number, from, to) pieces in order
W=dict(mai=[(6,5,7.03),(33,7.1,Z)],uras=[(1,5,9),(39,9,10.15),(43,10.2,11.9),(49,12,14.2),(64,16.7,Z)],ugar=[(32,6.1,10.6),(45,10.7,Z)],uwb=[(17,5,13.4),(47,13.45,14.3),(58,14.45,Z)],ubru=[(23,5.2,11.9),(48,12.05,Z)],umct=[(24,5,5.5),(30,5.53,11.45),(63,16.45,Z)],uamr=[(15,5,10.3),(44,10.37,12.45)],
 s2=[(12,5,12.6),(51,12.7,14.3),(57,14.45,18.95),(67,19.45,Z)],s3=[(2,5,12.5),(50,12.6,Z)],s6=[(4,5,15.95),(61,16.12,Z)],s24=[(26,5.2,Z)],s8=[(22,5.2,13),(53,13.4,16.1),(62,16.5,Z)],s16=[(25,5.2,13.2),(54,13.6,Z)],s17=[(18,5,13.1),(56,13.8,Z)],s20=[(21,5,7.4),(35,7.53,10.7),(65,17.45,Z)],gk=[(60,15.1,Z)],ref=[(7,5,12.9),(59,14.8,Z)])
o={}
for n,ps in W.items():
    P=[]
    for i,a,b in ps:
        k=L[i];P+=[(t,*p) for t,p in zip(k["t"],k["p"]) if a<=t<=b]
    P=np.array(sorted(P));t=P[:,0];k=np.r_[True,np.diff(t)>.01];P=P[k];t=t[k]
    # a wild mark (box cut by another man) is dropped: more than 1 m off the median of its neighbours
    md=np.array([np.median(P[max(0,i-3):i+4,1:],0) for i in range(len(P))]);P=P[np.linalg.norm(P[:,1:]-md,axis=1)<1.1];g=np.arange(P[0,0],P[-1,0]+.001,.1);x,z=[G(np.interp(g,P[:,0],P[:,j]),2.2,mode="nearest") for j in(1,2)]
    v=np.hypot(np.gradient(x,.1),np.gradient(z,.1));gp=[(round(a,1),round(b,1)) for a,b in zip(P[:-1,0],P[1:,0]) if b-a>.5];print(f"{n:5}{g[0]:6.1f}-{g[-1]:.1f} top {v.max():4.1f} m/s at {g[v.argmax()]:.1f} | not seen {gp}")
    o[n]=[[round(float(q),3) for q in r] for r in zip(g,x,z)]
json.dump(o,open(D+"/feet.json","w"))
