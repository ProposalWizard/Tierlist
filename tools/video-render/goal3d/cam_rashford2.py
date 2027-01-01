"""cam_rashford2.py : the main camera of the move -> cam_rashford2.json [[t, x,y,z, look x,y,z, lens]..]. It follows whoever has the ball: [time, who, offset from him, look-ahead, height, lens]."""
import json,os,numpy as np;from scipy.ndimage import gaussian_filter1d as G
H_=os.path.dirname(os.path.abspath(__file__));P={k:np.array(v) for k,v in json.load(open(H_+"/pos_rashford2.json")).items()};BK=np.array(json.load(open(H_+"/ball_rashford2.json")))
at=lambda n,t:np.array([np.interp(t,BK[:,0],BK[:,j]) for j in(1,3)]) if n=="ball" else np.array(n,float) if isinstance(n,tuple) else np.array([np.interp(t,P[n][:,0],P[n][:,j]) for j in(1,2)])
K=[(0,"mag",(-3.6,4.9),(.4,-1.2),1.2,47),(1.6,"mag",(-3.4,5.2),(.7,-1.8),1.2,47),(2.15,"ball",(-4.8,6.2),(.2,-1.2),1.35,48),(2.8,"ball",(-4.2,7.2),(-.4,-.4),1.4,47),(3.42,"ball",(-4.0,6.6),(-.2,-1.6),1.35,47),(3.95,"mbe",(-3.1,6.0),(.2,-.1),1.25,46),(5.0,"mbe",(-3.5,5.4),(.5,-1),1.25,47),(7.0,"mbe",(-3.0,5.4),(.2,-.8),1.25,47),(8.2,"mbe",(-.9,5.9),(-.4,-.9),1.4,47),(9.55,"mbe",(-.9,6.0),(-.1,-1),1.5,47),(9.95,"ball",(.8,7.6),(-.6,-.6),1.65,47),(10.3,"ball",(-3.4,6.4),(-1.2,-.3),1.6,48),(10.65,(-4.6,15.0),(-3.0,6.4),(1.5,-.8),1.4,49),(11.0,(-5.0,13.4),(-3.2,5.3),(.6,-.8),1.15,47),(11.25,(-4.9,12.2),(-3.1,5.6),(.7,-2),1.2,47),(11.7,(-3.6,6.0),(-3.9,10.6),(.4,-3),1.45,44),(12.0,(-3.3,3.0),(-4.0,12.6),(.2,-3),1.55,43)]
T=np.arange(0,12.001,.05);R=[]
for t in T:
    i=max(0,min(len(K)-2,np.searchsorted([k[0] for k in K],t,side="right")-1));a,b=K[i],K[i+1];u=np.clip((t-a[0])/(b[0]-a[0]),0,1);u=u*u*(3-2*u);r=[]
    for k in(a,b):f=at(k[1],t);r.append([*(f+k[2])[:1],k[4],(f+k[2])[1],(f+k[3])[0],1.08,(f+k[3])[1],k[5]])
    R.append(np.array(r[0])*(1-u)+np.array(r[1])*u)
R=np.stack([G(np.array(R)[:,j],4.5,mode="nearest") for j in range(7)],1);hi=np.interp(T,[11.1,11.6],[0,.75]);R[:,4]+=hi
o=[[round(float(t),2),*[round(float(x),3) for x in r]] for t,r in zip(T[::4],R[::4])];json.dump(o,open(H_+"/cam_rashford2.json","w"));v=np.linalg.norm(np.gradient(R[:,[0,2]],.05,axis=0),axis=1);print("camera speed top",v.max().round(1),"at",T[v.argmax()].round(2))

# who gets in the lens, and is the ball in the picture
for n in P:
    d=np.array([np.linalg.norm(at(n,t)-r[[0,2]]) for t,r in zip(T,R)]);f=R[:,[3,5]]-R[:,[0,2]];f/=np.linalg.norm(f,axis=1)[:,None];ah=np.array([((at(n,t)-r[[0,2]])@q)>0 for t,r,q in zip(T,R,f)]);b=(d<3.2)&ah
    if b.any():print("close to the lens:",n,d[b].min().round(1),"m,",T[b].min().round(2),"-",T[b].max().round(2))
def px(X,r):
    f=np.array(r[3:6])-r[:3];f/=np.linalg.norm(f);s=np.cross(f,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,f);q=np.array(X)-r[:3];k=960/np.tan(np.radians(r[6]/2));return 540+k*(q@s)/(q@f),960-k*(q@u)/(q@f)
q=[(round(float(t),2),*[int(v) for v in px([np.interp(t,BK[:,0],BK[:,c]) for c in(1,2,3)],r)]) for t,r in zip(T,R)];bad=[x for x in q if not(60<x[1]<1020)];print("ball out of the picture:",bad[::2]);print("ball",q[::6])
