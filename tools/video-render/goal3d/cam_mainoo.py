"""cam_mainoo.py : the main camera of the move -> cam_mainoo.json [[t, x,y,z, look x,y,z, lens]..]. It follows whoever has the ball: [time, who, offset from him, look-ahead, height, lens]."""
import json,os,numpy as np;from scipy.ndimage import gaussian_filter1d as G
H_=os.path.dirname(os.path.abspath(__file__));P={k:np.array(v) for k,v in json.load(open(H_+"/pos_mainoo.json")).items()};BK=np.array(json.load(open(H_+"/ball_mainoo.json")))
at=lambda n,t:np.array([np.interp(t,BK[:,0],BK[:,j]) for j in(1,3)]) if n=="ball" else np.array(n,float) if isinstance(n,tuple) else np.array([np.interp(t,P[n][:,0],P[n][:,j]) for j in(1,2)])
# the long switch: the camera climbs, sails across with the ball and comes down behind the winger
K=[(0,"mai",(1.7,5.0),(-.5,-1.1),1.25,47),(.6,"mai",(1.9,5.2),(-1.1,-1),1.25,47),(1.15,"ball",(3.2,6.6),(-.4,-.8),1.4,48),(1.9,"uras",(2.1,5.6),(.3,-.9),1.25,47),(3.0,"uras",(1.5,5.5),(.5,-1),1.25,47),(3.55,"uras",(.6,6.2),(1.2,-1.6),1.35,49),(4.25,(-18.5,71.0),"ball",(-1.5,-6),2.9,53),(5.1,(-9.5,65.5),"ball",(-1,-6),4.2,54),(5.9,(3.5,55.5),"ball",(0,-4),4.0,52),(6.75,(17.5,42.0),(25.0,27.0),(0,0),2.6,49),(7.6,"ugar",(-2.2,7.0),(-.1,-.8),1.5,47),(8.3,"ugar",(-.9,5.8),(-.5,-1),1.3,47),(9.6,"ugar",(1.5,5.6),(-.8,-1),1.3,47),(10.7,"ugar",(3.0,5.2),(-1.4,-.8),1.35,48),(11.3,(12.2,22.6),"ball",(-1.2,-1.6),1.6,49),(11.85,(8.4,18.9),(-.5,13.6),(0,0),1.5,50),(12.25,(4.9,18.0),(-5.5,12.2),(0,0),1.45,50),(12.6,(1.0,18.2),(-6.2,11.0),(0,0),1.42,50),(12.86,(-3.3,17.4),(-6.9,9.9),(0,0),1.4,50),(13.0,(-3.6,17.2),(-6.6,9.6),(0,0),1.4,50),(13.2,(-4.1,16.7),(-3.4,6.6),(0,0),1.4,50),(13.45,(-4.4,16.0),(.2,1.2),(0,0),1.45,48),(13.8,(-4.4,15.2),(1.1,-.5),(0,0),1.5,46)]
T=np.arange(0,13.801,.05);R=[]
for t in T:
    i=max(0,min(len(K)-2,np.searchsorted([k[0] for k in K],t,side="right")-1));a,b=K[i],K[i+1];u=np.clip((t-a[0])/(b[0]-a[0]),0,1);u=u*u*(3-2*u);r=[]
    for k in(a,b):
        c=at(k[1],t)
        if isinstance(k[1],tuple):f=at(k[2],t)+k[3];p=c;ly=1.08 if isinstance(k[2],tuple) else 1.08+.72*max(0,np.interp(t,BK[:,0],BK[:,2])-.9)
        else:p=c+k[2];f=c+k[3];ly=1.08
        r.append([p[0],k[4],p[1],f[0],ly,f[1],k[5]])
    R.append(np.array(r[0])*(1-u)+np.array(r[1])*u)
R=np.stack([G(np.array(R)[:,j],4.5,mode="nearest") for j in range(7)],1);
def px(X,r):
    f=np.array(r[3:6])-r[:3];f/=np.linalg.norm(f);s=np.cross(f,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,f);q=np.array(X)-r[:3];k=960/np.tan(np.radians(r[6]/2));return 540+k*(q@s)/(q@f),960-k*(q@u)/(q@f)
# he turns his head in time: wherever the ball would slide to the edge, the view swings a little, smoothly, until it stays inside
for _ in range(14):
    x=np.array([px([np.interp(t,BK[:,0],BK[:,c]) for c in(1,2,3)],r)[0] for t,r in zip(T,R)]);e=np.where(x<250,x-250,np.where(x>830,x-830,0));e=np.clip(e,-400,400);yaw=G(np.arctan(e/(960/np.tan(np.radians(R[:,6]/2)))),3.5)*1.15;d=R[:,[3,5]]-R[:,[0,2]];c,s_=np.cos(yaw),np.sin(yaw);R[:,3]=R[:,0]+d[:,0]*c-d[:,1]*s_;R[:,5]=R[:,2]+d[:,0]*s_+d[:,1]*c
o=[[round(float(t),2),*[round(float(x),3) for x in r]] for t,r in zip(T[::4],R[::4])];json.dump(o,open(H_+"/cam_mainoo.json","w"));v=np.linalg.norm(np.gradient(R[:,[0,2]],.05,axis=0),axis=1);print("camera speed top",v.max().round(1),"at",T[v.argmax()].round(2))

# who gets in the lens, and is the ball in the picture
for n in P:
    d=np.array([np.linalg.norm(at(n,t)-r[[0,2]]) for t,r in zip(T,R)]);f=R[:,[3,5]]-R[:,[0,2]];f/=np.linalg.norm(f,axis=1)[:,None];ah=np.array([((at(n,t)-r[[0,2]])@q)>0 for t,r,q in zip(T,R,f)]);b=(d<3.2)&ah
    if b.any():print("close to the lens:",n,d[b].min().round(1),"m,",T[b].min().round(2),"-",T[b].max().round(2))
def px(X,r):
    f=np.array(r[3:6])-r[:3];f/=np.linalg.norm(f);s=np.cross(f,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,f);q=np.array(X)-r[:3];k=960/np.tan(np.radians(r[6]/2));return 540+k*(q@s)/(q@f),960-k*(q@u)/(q@f)
q=[(round(float(t),2),*[int(v) for v in px([np.interp(t,BK[:,0],BK[:,c]) for c in(1,2,3)],r)]) for t,r in zip(T,R)];bad=[x for x in q if not(60<x[1]<1020)];print("ball out of the picture:",bad[::2]);print("ball",q[::6])
