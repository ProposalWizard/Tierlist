"""people.py VIDEO loc.json OUT.npz SHEET.jpg name t0 t1 [half height in metres]: follows one measured player, enlarges him and reads his body in every frame.
Saves joints in metres round his hips, already turned into pitch directions. Runs with -I from the pose venv."""
X=dict(acuna=[[10.8,8.98,23.15],[11.35,7.2,20.82]],mac=[[10.8,8.6,21.15],[11.35,6.17,19.46]],tag=[[10.8,3.0,18.9]],hero=[[6.3,-4.1,21.0]])
import sys,json,cv2,numpy as np,mediapipe as mp
from mediapipe.tasks import python as P;from mediapipe.tasks.python import vision as Vn
v,loc,out,sheet,name,t0,t1=sys.argv[1:8];t0,t1=float(t0),float(t1);L=json.load(open(loc));C=np.array(L["C"]);T=np.array(L["t_all"]);cam=np.array(L["cam_all"]);edge=np.array(L["edge_all"],float);K=np.array(sorted(L["pos"].get(name,[[0,30,50],[1,30,50]])+X.get(name,[])))
ip=lambda t,a,b:np.array([np.interp(t,a,b[:,j]) for j in range(b.shape[1])])
def R(pan,tilt,roll):
    f=np.array([np.sin(pan)*np.cos(tilt),-np.sin(tilt),-np.cos(pan)*np.cos(tilt)]);r=np.array([np.cos(pan),0,np.sin(pan)]);u=np.cross(r,f)
    return np.array([np.cos(roll)*r+np.sin(roll)*u,-np.sin(roll)*r+np.cos(roll)*u,f])
def proj(X,t):
    c=ip(t,T,cam);e=np.interp(t,T,edge);q=R(c[0],c[1],L["roll"])@(np.asarray(X)-C);f=np.exp(c[2]);return np.array([853+e-L["clock"]+f*q[0]/q[2],480-f*q[1]/q[2]]),f/q[2]
opt=Vn.PoseLandmarkerOptions(base_options=P.BaseOptions(model_asset_path="/home/user/Tierlist/.recordings/pose/pose_heavy.task"),running_mode=Vn.RunningMode.IMAGE,num_poses=3,min_pose_detection_confidence=.25,min_pose_presence_confidence=.25)
det=Vn.PoseLandmarker.create_from_options(opt);c=cv2.VideoCapture(v);fps=c.get(5);i=-1;TT=[];J=[];VS=[];U=[];thumbs=[];last=None
while True:
    ok,f=c.read();i+=1;t=i/fps
    if not ok or t>t1+1e-6:break
    if t<t0-1e-6:continue
    if name=='close':x,z=30,50;s=330.;px=np.array([np.interp(t,[0,.4,.8,1.2,1.63],[230,300,330,215,260]),470.]);h=480
    else:x,z=ip(t,K[:,0],K[:,1:]);px,s=proj([x,.95,z],t);h=1.45*s
    S=512/(2*h);M=np.array([[S,0,256-px[0]*S],[0,S,256-px[1]*S]]);g=cv2.warpAffine(f,M,(512,512),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    r=det.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(g,cv2.COLOR_BGR2RGB)));best=None
    for a,w in zip(r.pose_landmarks,r.pose_world_landmarks):
        p=np.array([[q.x,q.y] for q in a])*512;hp=p[[23,24]].mean(0);ref=last if last is not None else np.array([256,250.]);d=np.linalg.norm(hp-ref)+1.0*np.linalg.norm(hp-[256,256])
        if best is None or d<best[0]:best=(d,p,np.array([[q.x,q.y,q.z] for q in w]),np.array([q.visibility for q in a]),hp)
    if best and best[0]<190:
        last=best[4];fw=np.array([x,.95,z])-C if name!='close' else np.array([-1.,0,0]);fw/=np.linalg.norm(fw);rt=np.cross(fw,[0,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,fw);w=best[2];J.append(w[:,:1]*rt-w[:,1:2]*up+w[:,2:3]*fw);TT.append(t);VS.append(best[3]);U.append((best[1]-256)/S+px)
        for a,b in((11,13),(13,15),(12,14),(14,16),(11,12),(23,24),(11,23),(12,24),(23,25),(25,27),(24,26),(26,28),(27,31),(28,32)):cv2.line(g,tuple(best[1][a].astype(int)),tuple(best[1][b].astype(int)),(0,0,255) if a%2 else (0,255,255),3)
    else:last=None
    cv2.putText(g,f"{t:.2f}",(8,40),0,1.1,(255,255,255),2);thumbs.append(cv2.resize(g,(200,200)))
n=len(thumbs);thumbs=thumbs[::max(1,n//40)][:40]
while len(thumbs)%10:thumbs.append(thumbs[0]*0)
cv2.imwrite(sheet,np.vstack([np.hstack(thumbs[k:k+10]) for k in range(0,len(thumbs),10)]),[1,85]);np.savez(out,t=TT,j=J,v=VS,u=U);print(name,len(TT),"of",n)
