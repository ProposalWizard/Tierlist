import cv2,sys,numpy as np,mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import PoseLandmarker,PoseLandmarkerOptions,RunningMode
name,v,t0,t1,keys,mask=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),sys.argv[5],(sys.argv[6] if len(sys.argv)>6 else "")
P=lambda s:np.array([[float(q) for q in k.split(",")] for k in s.split(";")])
K=P(keys);M=P(mask) if mask else None
lm=PoseLandmarker.create_from_options(PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path="pose_heavy.task"),running_mode=RunningMode.IMAGE,num_poses=3,min_pose_detection_confidence=.15,min_pose_presence_confidence=.15))
c=cv2.VideoCapture(v);fps=c.get(5);i=0;out=[];tiles=[]
B=[(11,13),(13,15),(12,14),(14,16),(11,12),(11,23),(12,24),(23,24),(23,25),(25,27),(24,26),(26,28),(27,31),(28,32)]
S=640
while True:
    ok,f=c.read()
    if not ok:break
    t=i/fps;i+=1
    if t<t0 or t>t1:continue
    if M is not None:
        x0,x1=[int(np.interp(t,M[:,0],M[:,j])) for j in(1,2)];
        if x1>x0:f[:,x0:x1]=(60,120,60)
    x,y,h=[np.interp(t,K[:,0],K[:,j]) for j in(1,2,3)];best=None
    for s in(1,.8,1.25,1.5):
        for fl in(0,1):
            H=h*s;A=np.array([[S/(2*H),0,S/2-x*S/(2*H)],[0,S/(2*H),S/2-y*S/(2*H)]])
            g=cv2.warpAffine(f,A,(S,S),flags=cv2.INTER_CUBIC)
            if fl:g=g[:,::-1].copy()
            r=lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(g,cv2.COLOR_BGR2RGB)))
            for I,W in zip(r.pose_landmarks,r.pose_world_landmarks):
                I=np.array([[p.x,p.y,p.visibility] for p in I]);W=np.array([[p.x,-p.y,-p.z] for p in W])
                if fl:
                    sw=[0,4,5,6,1,2,3,8,7,10,9]+[q for a in range(11,33,2) for q in(a+1,a)];I=I[sw];W=W[sw];I[:,0]=1-I[:,0];W[:,0]*=-1
                px=(I[:,:2]-.5)*2*H+[x,y];hc=px[23:25].mean(0);d=np.hypot(*(hc-[x,y]))/h
                if d>.55:continue
                sc=I[11:33,2].mean()-.5*d
                if best is None or sc>best[0]:best=(sc,px,W,I[:,2],s,fl)
    A=np.array([[300/(2*h),0,150-x*300/(2*h)],[0,300/(2*h),150-y*300/(2*h)]]);g=cv2.warpAffine(f,A,(300,300),flags=cv2.INTER_CUBIC)
    if best:
        q=(best[1]@A[:,:2].T+A[:,2]).astype(int)
        for a,b in B:cv2.line(g,tuple(map(int,q[a])),tuple(map(int,q[b])),(0,200,255) if a%2 else (255,80,255),2)
    cv2.putText(g,f"{t:.2f} {best[0] if best else 0:.2f}",(4,14),0,.45,(255,255,255),1);tiles.append(g)
    out.append((t,best))
n=len(tiles);C=8;R=-(-n//C);tiles+=[np.zeros((300,300,3),np.uint8)]*(R*C-n)
cv2.imwrite(name+".jpg",np.vstack([np.hstack(tiles[r*C:r*C+C]) for r in range(R)]))
np.savez(name+"_t.npz",t=[o[0] for o in out],ok=[o[1] is not None for o in out],px=[o[1][1] if o[1] else np.zeros((33,2)) for o in out],W=[o[1][2] if o[1] else np.zeros((33,3)) for o in out],vis=[o[1][3] if o[1] else np.zeros(33) for o in out])
print(name,n,"found",sum(o[1] is not None for o in out))
