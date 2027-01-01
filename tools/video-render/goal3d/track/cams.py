"""cams.py VIDEO loc.json : the TV camera in EVERY frame. Matches the crowd and grass with the nearest solved frames (the camera only turns and zooms) -> adds t_all, cam_all to loc.json"""
import sys,json,cv2,numpy as np
from scipy.optimize import least_squares
from scipy.interpolate import PchipInterpolator as PI
v,loc=sys.argv[1:3];L=json.load(open(loc));T=np.array(L["t"]);K=np.array(L["cam"]);E=PI(T,np.array(L["edge"],float));roll=L["roll"]
def R(pan,tilt):
    f=np.array([np.sin(pan)*np.cos(tilt),-np.sin(tilt),-np.cos(pan)*np.cos(tilt)]);r=np.array([np.cos(pan),0,np.sin(pan)]);u=np.cross(r,f)
    return np.array([np.cos(roll)*r+np.sin(roll)*u,-np.sin(roll)*r+np.cos(roll)*u,f])
px=lambda t:853+float(E(np.clip(t,T[0],T[-1])))-L["clock"]
c=cv2.VideoCapture(v);fps=c.get(5);F=[];i=0
while i/fps<T[-1]+.07:
    ok,f=c.read();F.append(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY));i+=1
t0=int(np.ceil(1.65*fps));S=cv2.SIFT_create(1500,contrastThreshold=.02);mask=np.full(F[0].shape,255,np.uint8);mask[:85]=0
ft=lambda g:S.detectAndCompute(g,mask);KF=[round(t*fps) for t in T];FK=[ft(F[k]) for k in KF];bf=cv2.BFMatcher();out=[];tt=[];w=[]
I=PI(T,K)
for n in range(t0,len(F)):
    t=n/fps;kp,d=ft(F[n]);near=np.argsort(abs(T-t))[:2];A=[];B=[]
    for k in near:
        k2,d2=FK[k];m=[a for a,b in bf.knnMatch(d,d2,k=2) if a.distance<.75*b.distance]
        if len(m)<12:continue
        p=np.float32([kp[a.queryIdx].pt for a in m]);q=np.float32([k2[a.trainIdx].pt for a in m]);H,ok=cv2.findHomography(p,q,cv2.RANSAC,3)
        if ok is None or ok.sum()<12:continue
        ok=ok.ravel()>0;f=np.exp(K[k][2]);tk=KF[k]/fps;q=q[ok];ray=np.c_[(q[:,0]-px(T[k]))/f,-(q[:,1]-480)/f,np.ones(len(q))]@R(*K[k][:2]);A.append(p[ok]);B.append(ray)
    g=I(np.clip(t,T[0],T[-1]))
    if A:
        A=np.vstack(A);B=np.vstack(B);x0=px(t)
        def res(a):
            y=B@R(a[0],a[1]).T;f=np.exp(a[2]);return np.r_[x0+f*y[:,0]/y[:,2]-A[:,0],480-f*y[:,1]/y[:,2]-A[:,1]]
        r=least_squares(res,g,x_scale=[.01,.01,.02],loss="soft_l1",f_scale=1.5);g=r.x;w.append(np.median(abs(r.fun)))
    out.append(list(map(float,g)));tt.append(t)
L["t_all"]=tt;L["cam_all"]=out;L["edge_all"]=[float(E(np.clip(t,T[0],T[-1]))) for t in tt];json.dump(L,open(loc,"w"));print("frames",len(tt),"matched",len(w),"median miss px",np.median(w).round(2),"worst",max(w).round(2))
