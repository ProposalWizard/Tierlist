"""pose2.py VIDEO cam.json feet.json OUTDIR offset t0 t1 name.. : reads one man's joints in every frame of one angle (MediaPipe, free). t = master time; clip time = t-offset. Run with -I? needs track/ on the path: run from its own folder."""
import sys,json,cv2,numpy as np,mediapipe as mp;sys.path.insert(0,__file__.rsplit("/",1)[0]);from cam import Cam
from mediapipe.tasks import python as P;from mediapipe.tasks.python import vision as Vn
v,cj,fj,out,off,t0,t1=sys.argv[1:8];off,t0,t1=float(off),float(t0),float(t1);C=Cam(cj);FT=json.load(open(fj))
import os
WANT=json.loads(os.environ.get("WANT","null")) or dict(u="red",s="navy",m="red",r="red",g="yellow",ref="blue") # shirt colour by name or first letter
det=Vn.PoseLandmarker.create_from_options(Vn.PoseLandmarkerOptions(base_options=P.BaseOptions(model_asset_path="/home/user/Tierlist/.recordings/pose/pose_heavy.task"),running_mode=Vn.RunningMode.IMAGE,num_poses=3,min_pose_detection_confidence=.2,min_pose_presence_confidence=.2))
Z=512;BN=((11,13),(13,15),(12,14),(14,16),(11,12),(23,24),(11,23),(12,24),(23,25),(25,27),(24,26),(26,28),(27,31),(28,32));tag="b" if off==0 else "t"
cv=cv2.VideoCapture(v);fps=cv.get(5);st={n:dict(last=None,T=[],U=[],W=[],V=[],th=[]) for n in sys.argv[8:]};i=max(0,round((t0-off)*fps));cv.set(1,i);i-=1
while True:
    ok,f=cv.read();i+=1;ct=i/fps;t=ct+off
    if not ok or t>t1+1e-6 or ct>C.t[-1]+.02:break
    c=C.at(ct);scl=1
    for n,s in st.items():
        K=np.array(FT[n]);a,b=K[0,0],K[-1,0]
        if t<a-.45 or t>b+.5:continue
        # a little past the last marks: carry on at the same speed
        def ext(j):
            if t>b and len(K)>1:return K[-1,j]+(K[-1,j]-K[-2,j])/(b-K[-2,0])*(t-b)
            if t<a and len(K)>1:return K[0,j]-(K[1,j]-K[0,j])/(K[1,0]-a)*(a-t)
            return np.interp(t,K[:,0],K[:,j])
        x,z=ext(1),ext(2);p=C.px([x,.9,z],ct);m=abs(C.px([x,1.9,z],ct)-C.px([x,0,z],ct))[1]/1.9
        if s["last"] is not None:p=p+np.clip(s["last"],-1.2*m,1.2*m)*.8
        if not(-.3*m<p[0]<f.shape[1]+.3*m and -.3*m<p[1]<f.shape[0]+.5*m):s["last"]=None;continue
        best=None;want=WANT.get(n,WANT.get(n[0]))
        for hk,sx,sy in((1.3,0,0),(1.05,0,0),(1.6,0,0),(1.2,.2,.2),(1.45,-.3,-.1),(2.,.2,0)):
            h=hk*m;S=Z/(2*h);pc=p+[sx*m,sy*m];g=cv2.warpAffine(f,np.array([[S,0,Z/2-pc[0]*S],[0,S,Z/2-pc[1]*S]]),(Z,Z),flags=cv2.INTER_CUBIC if S>1 else cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
            r=det.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(g,cv2.COLOR_BGR2RGB)))
            for L,w in zip(r.pose_landmarks,r.pose_world_landmarks):
                q=np.array([[k.x,k.y] for k in L])*Z;hp=q[[23,24]].mean(0);fq=(q-Z/2)/S+pc;dm=np.linalg.norm(fq[[23,24]].mean(0)-p)/m
                # shirt colour between shoulders and hips
                sh=q[[11,12]].mean(0);c0=sh*.55+hp*.45;y0,x0=int(c0[1]),int(c0[0]);rr=max(4,int(.09*m*S));pa=g[max(0,y0-rr):y0+rr,max(0,x0-rr):x0+rr].reshape(-1,3)
                if len(pa)<9:continue
                B,G_,Rr=pa.astype(float).T;mx=pa.max(1);fr=dict(red=(Rr>G_+45)&(Rr>B+20),navy=((B>Rr+12)&(B>G_+6)&(Rr<130))|((mx<110)&(B>=Rr-6)&(G_<B+10)),yellow=(Rr>130)&(G_>130)&(B<120),blue=(B>120)&(G_>100)&(Rr<B),sky=(B>Rr+22)&(B>G_-4)&(B>95),green=(G_>Rr+45)&(G_>125)&(B>45)) # share of the shirt in that colour: a white number must not count against him
                fr={k_:float(v_.mean()) for k_,v_ in fr.items()};ok=fr[want]>.25 and fr[want]>1.5*max(v_ for k_,v_ in fr.items() if k_ not in(want,"blue") and not(want=="sky" and k_=="navy"))
                tall=(q[[27,28],1].max()-q[[7,8],1].mean())/(m*S);tor=np.linalg.norm(sh-hp)/(m*S);lg=np.linalg.norm(q[[27,28]]-hp,axis=1).max()/(m*S);ok=ok and np.linalg.norm(q[11]-q[12])<.6*m*S;sc=dm*.5+(0 if ok else 9)+abs(hk-1.3)*.05+4*max(0,.36-tor)+3*max(0,.58-lg)+3*max(0,tor-.64) # a crumpled little figure is no reading
                if sc<(best[0] if best else .6):best=(sc,fq,np.array([[k.x,k.y,k.z] for k in w]),np.array([k.visibility for k in L]))
            if best and best[0]<.28:break
        h=1.3*m;S=Z/(2*h);g=cv2.warpAffine(f,np.array([[S,0,Z/2-p[0]*S],[0,S,Z/2-p[1]*S]]),(Z,Z),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        if best:
            q=best[1];qd=(q-p)*S+Z/2;s["last"]=q[[23,24]].mean(0)-C.px([x,.9,z],ct);s["T"].append(t);s["U"].append(q);s["W"].append(best[2]);s["V"].append(best[3])
            for a1,b1 in BN:cv2.line(g,tuple(qd[a1].astype(int)),tuple(qd[b1].astype(int)),(0,0,255) if a1%2 else (0,255,255),3)
        elif s["last"] is not None:s["last"]=s["last"]*.7
        cv2.putText(g,f"{t:.2f}",(8,40),0,1.1,(255,255,255),2);s["th"].append(cv2.resize(g,(180,180)))
for n,s in st.items():
    th=s["th"]
    if not th:print(n,"not in view");continue
    th=th[::max(1,len(th)//48)][:48]
    while len(th)%12:th.append(th[0]*0)
    cv2.imwrite(f"{out}/{n}_{tag}.jpg",np.vstack([np.hstack(th[k:k+12]) for k in range(0,len(th),12)]),[1,85]);np.savez(f"{out}/{n}_{tag}.npz",t=s["T"],u=s["U"],w=s["W"],v=s["V"]);print(n,tag,len(s["T"]),"of",len(s["th"]))
