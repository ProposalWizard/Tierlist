"""cam_star.py : the camera stays with the scorer for the whole move -> cam_mainoo.json. He is big in the picture all the time; the camera stands on the far side of him from the ball and looks past him, so the play goes on beyond him.
(Mikey, 1 Jan 2027: "can i see mainoo as the main focus throughout the video while i also see the rest of the play like the long ball")
K = [time, metres from him, height, lens, where he stands across the picture (0-1080), where the ball should be]. TH = the way the camera looks, by hand, where the ball is at his feet or must swing late: [time, degrees] (0 = to the goal, 90 = to the right wing)."""
import json,os,numpy as np;from scipy.ndimage import gaussian_filter1d as G
H=os.path.dirname(os.path.abspath(__file__));P={k:np.array(v) for k,v in json.load(open(H+"/pos_mainoo.json")).items()};BK=np.array(json.load(open(H+"/ball_mainoo.json")));DT=.05;T=np.arange(0,13.801,DT)
K=np.array([(0,4.2,1.35,54,600,450),(1.0,4.4,1.35,54,690,400),(1.7,3.9,1.35,58,710,390),(2.2,2.8,1.35,74,700,400),(2.65,2.45,1.35,82,690,420),(3.1,2.7,1.3,80,660,480),(3.7,3.5,1.25,76,640,500),(4.15,4.2,1.2,70,600,520),(4.7,4.5,1.2,64,660,420),(5.5,5.2,1.3,56,720,380),(6.6,9.0,2.1,31,760,350),(8.0,10.4,2.45,26,775,340),(10.6,10.0,2.4,27,770,370),(11.1,8.6,2.1,32,780,280),(11.9,6.8,1.7,39,790,200),(12.3,5.6,1.45,45,740,300),(12.94,5.0,1.3,50,500,420),(13.3,5.0,1.3,50,260,620),(13.8,5.0,1.3,50,200,620)],float)
TH=[(0,-20),(.5,-48),(1.1,-80),(12.94,62),(13.2,38),(13.45,24),(13.8,20)]
ease=lambda c:G(np.interp(T,K[:,0],K[:,c]),5,mode="nearest");d,h,L,xm,xb=[ease(i) for i in range(1,6)];M=np.stack([G(np.interp(T,P["mai"][:,0],P["mai"][:,c]),4,mode="nearest") for c in(1,2)],1);B=np.stack([np.interp(T,BK[:,0],BK[:,c]) for c in(1,2,3)],1);k=960/np.tan(np.radians(L/2))
D=lambda a:np.array([np.sin(a),-np.cos(a)])
def cam(i,th):c=M[i]-D(th)*d[i];return c,th-np.arctan((xm[i]-540)/k[i])
def px(i,X,c,y):f=D(y);r=np.array([np.cos(y),np.sin(y)]);q=np.array(X)-c;return 540+k[i]*(q@r)/(q@f) if q@f>.3 else np.nan
# the angle that puts the ball where it is wanted, searched round the line from him to the ball
th=np.full(len(T),np.nan)
for i,t in enumerate(T):
    if 1.1<t<12.55:
        b=np.arctan2(B[i,0]-M[i,0],-(B[i,2]-M[i,1]));best=min(((abs((px(i,B[i,[0,2]],*cam(i,b+o)) if np.isfinite(px(i,B[i,[0,2]],*cam(i,b+o))) else 1e5)-xb[i])+20*abs(o),b+o) for o in np.radians(np.arange(-50,51,1.))));th[i]=best[1]
for t,a in TH:th[int(round(t/DT))]=np.radians(a)
ok=np.isfinite(th);u=np.unwrap(th[ok]);u=np.where(T[ok]>4.4,u,u);th=np.interp(T,T[ok],u);wrap=np.round((th[-1]-np.radians(20))/(2*np.pi))*2*np.pi;s=np.interp(T,[0,2,2.8,3.3,4.4,5.2,11.5,12.2,13.8],[3,5,7,5,5,7,7,4,3]);S=[G(th,x,mode="nearest") for x in range(3,10)];th=np.array([np.interp(s[i],range(3,10),[q[i] for q in S]) for i in range(len(T))])
def cov(i,t,c,y):
    """who stands in front of him"""
    o={}
    for n in P:
        X=np.array([np.interp(t,P[n][:,0],P[n][:,j]) for j in(1,2)]);e=(X-c)@D(y)
        if n!="mai" and .2<e<(M[i]-c)@D(y) and abs(px(i,X,c,y)-px(i,M[i],c,y))<.55*k[i]/e:o[n]=round(float(e),1)
    return o
R=[];rep=[]
for i,t in enumerate(T):
    c,y=cam(i,th[i]);f=D(y);by=np.arctan2(B[i,1]-h[i],max(2,np.linalg.norm(B[i,[0,2]]-c)));pit=np.clip(by-np.radians(L[i]/2-6),-.02,.3);lo=-np.tan(np.arctan(h[i]/d[i])-np.arctan(480/k[i]));ly=h[i]+(np.tan(pit)*10 if by>.2 else min(-.02*d[i],lo*10));R.append([c[0],h[i],c[1],c[0]+f[0]*10,ly,c[1]+f[1]*10,L[i]])
    g=(ly-h[i])/10;rep.append((round(float(t),1),round(np.degrees(y)),[int(np.nan_to_num(px(i,X,c,y),nan=-9999)) for X in(M[i],B[i,[0,2]])],int(960-k[i]*(np.tan(by)-g)),cov(i,t,c,y)))
R=np.array(R);R[:,4]=G(R[:,4],5,mode="nearest");json.dump([[round(float(t),2),*[round(float(x),3) for x in r]] for t,r in zip(T[::2],R[::2])],open(H+"/cam_mainoo.json","w"))
print("time, look, [Mainoo, ball] across, ball down, men between");[print(*r) for r in rep[::4]]
w=np.degrees(np.gradient(th,DT));print("turns at most",abs(w).max().round(),"deg/s at",T[abs(w).argmax()].round(1))
