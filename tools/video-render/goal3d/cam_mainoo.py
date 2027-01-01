"""cam_mainoo.py : the main camera of the move -> cam_mainoo.json [[t, x,y,z, look x,y,z, lens]..]. It follows whoever has the ball: [time, who, offset from him, look-ahead, height, lens]."""
import json,os,numpy as np;from scipy.ndimage import gaussian_filter1d as G
H_=os.path.dirname(os.path.abspath(__file__));P={k:np.array(v) for k,v in json.load(open(H_+"/pos_mainoo.json")).items()};BK=np.array(json.load(open(H_+"/ball_mainoo.json")))
at=lambda n,t:np.array([np.interp(t,BK[:,0],BK[:,j]) for j in(1,3)]) if n=="ball" else np.array(n,float) if isinstance(n,tuple) else np.array([np.interp(t,P[n][:,0],P[n][:,j]) for j in(1,2)])
# the long switch: the camera climbs, sails across with the ball and comes down behind the winger
K=[(0,"mai",(1.7,5.0),(-.5,-1.1),1.25,47),(.6,"mai",(1.9,5.2),(-1.1,-1),1.25,47),(1.15,"ball",(3.2,6.6),(-.4,-.8),1.4,48),(1.9,"uras",(2.1,5.6),(.3,-.9),1.25,47),(3.0,"uras",(1.5,5.5),(.5,-1),1.25,47),(3.55,"uras",(.6,6.2),(1.2,-1.6),1.35,49),(4.25,(-18.5,71.0),"ball",(-1.5,-6),2.9,53),(5.1,(-9.5,65.5),"ball",(-1,-6),4.2,54),(5.9,(3.5,55.5),"ball",(0,-4),4.0,52),(6.75,(17.5,42.0),(25.0,27.0),(0,0),2.6,49),(7.6,"ugar",(-2.2,7.0),(-.1,-.8),1.5,47),(8.3,"ugar",(-.9,5.8),(-.5,-1),1.3,47),# from here he is in the picture all the way: the camera swings round behind the winger, looks across the pitch at his run, and flies in with the ball (Mikey, 1 Jan 2027: "show mainoo in it more")
(9.0,"ugar",(1.6,6.0),(-1.6,-.6),1.35,48),(10.1,(30.6,20.6),(6.0,19.6),(0,0),1.75,56),(10.9,(27.0,18.6),(4.0,16.6),(0,0),1.85,59),(11.5,(18.6,21.6),(-1.0,16.0),(0,0),1.8,51),(12.0,(11.6,22.9),(-3.6,14.4),(0,0),1.7,47),(12.5,(4.3,20.5),(-5.2,11.9),(0,0),1.6,47),(12.86,(-2.0,18.4),(-6.5,10.0),(0,0),1.45,50),(13.06,(-3.6,17.2),(-7.0,9.4),(0,0),1.4,50),(13.27,(-4.1,16.7),(-3.4,6.6),(0,0),1.4,50),(13.45,(-4.4,16.0),(.2,1.2),(0,0),1.45,48),(13.8,(-4.4,15.2),(1.1,-.5),(0,0),1.5,46)]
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
for _ in range(24):
    xb=np.array([px([np.interp(t,BK[:,0],BK[:,c]) for c in(1,2,3)],r)[0] for t,r in zip(T,R)]);m_=(T<9.3)|(T>13.2);lo,hi=np.where(m_,250,150),np.where(m_,830,930);e=np.where(xb<lo,xb-lo,np.where(xb>hi,xb-hi,0))
    xm=np.array([px([*at("mai",t)[:1],1.,at("mai",t)[1]],r)[0] for t,r in zip(T,R)]);on=(T>9.9)&(T<13.05);lm=np.interp(T,[12.5,12.75],[190,300]);em=np.where(xm<lm,xm-lm,np.where(xm>930,xm-930,0))*on;e=np.where(np.abs(e)>0,e,em);e=np.clip(e,-400,400);yaw=G(np.arctan(e/(960/np.tan(np.radians(R[:,6]/2)))),3.5)*1.15;d=R[:,[3,5]]-R[:,[0,2]];c,s_=np.cos(yaw),np.sin(yaw);R[:,3]=R[:,0]+d[:,0]*c-d[:,1]*s_;R[:,5]=R[:,2]+d[:,0]*s_+d[:,1]*c
o=[[round(float(t),2),*[round(float(x),3) for x in r]] for t,r in zip(T[::4],R[::4])];json.dump(o,open(H_+"/cam_mainoo.json","w"));v=np.linalg.norm(np.gradient(R[:,[0,2]],.05,axis=0),axis=1);print("camera speed top",v.max().round(1),"at",T[v.argmax()].round(2))

# who gets in the lens, and is the ball in the picture
for n in P:
    d=np.array([np.linalg.norm(at(n,t)-r[[0,2]]) for t,r in zip(T,R)]);f=R[:,[3,5]]-R[:,[0,2]];f/=np.linalg.norm(f,axis=1)[:,None];ah=np.array([((at(n,t)-r[[0,2]])@q)>0 for t,r,q in zip(T,R,f)]);b=(d<3.2)&ah
    if b.any():print("close to the lens:",n,d[b].min().round(1),"m,",T[b].min().round(2),"-",T[b].max().round(2))
def px(X,r):
    f=np.array(r[3:6])-r[:3];f/=np.linalg.norm(f);s=np.cross(f,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,f);q=np.array(X)-r[:3];k=960/np.tan(np.radians(r[6]/2));return 540+k*(q@s)/(q@f),960-k*(q@u)/(q@f)
q=[(round(float(t),2),*[int(v) for v in px([np.interp(t,BK[:,0],BK[:,c]) for c in(1,2,3)],r)]) for t,r in zip(T,R)];bad=[x for x in q if not(60<x[1]<1020)];print("ball out of the picture:",bad[::2]);print("ball",q[::6])

q=[(round(float(t),2),*[int(v) for v in px([at("mai",t)[0],1.,at("mai",t)[1]],r)]) for t,r in zip(T,R) if t>9.3];print("Mainoo",q[::4])
