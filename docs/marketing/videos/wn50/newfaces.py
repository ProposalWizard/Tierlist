# newfaces.py team=jobid=url ... : find the eleven faces in a new sharp master (left to right) -> master/faces.json + jobs.json, and a numbered sheet
import sys,json,cv2,numpy as np
B='/home/user/Tierlist/.recordings/wn50/';FJ=json.load(open(B+'master/faces.json'));J=json.load(open(B+'master/jobs.json'));S=[]
for a in sys.argv[1:]:
    k,j,u=a.split('=',2);M=cv2.imread(B+f'master/{k}.png');P=cv2.imread(B+f'photos/{k}.png');W=M.shape[1];w=1760;m=cv2.resize(M,(w,round(M.shape[0]*w/W)))
    N=cv2.FaceDetectorYN.create(B+'yunet.onnx','',(w,m.shape[0]),.5,.3,60);f=N.detect(m)[1];f=sorted(([float(v)*W/w for v in q[:4]] for q in f if q[2]>.022*w),key=lambda q:q[0]+q[2]/2)
    s=cv2.SIFT_create(6000);g=lambda i:cv2.cvtColor(cv2.resize(i,(1200,round(i.shape[0]*1200/i.shape[1]))),6);p,q=g(P),g(M);kp,dp=s.detectAndCompute(p,None);kq,dq=s.detectAndCompute(q,None)
    G=[x for x,y in cv2.BFMatcher().knnMatch(dp,dq,k=2) if x.distance<.75*y.distance];A,_=cv2.estimateAffine2D(np.float32([kp[x.queryIdx].pt for x in G]),np.float32([kq[x.trainIdx].pt for x in G]))
    FJ[k]={**{x:y for x,y in dict(faces=[[round(v,1) for v in x] for x in f],sx=A[0,0]*W/1200/(P.shape[1]/1200),sy=A[1,1]*W/1200/(P.shape[1]/1200)).items()}};J[k]=dict(job=j,url=u);print(k,len(f),len(G),A.round(3).tolist())
    for i,(x,y,a,b) in enumerate(f):
        x,y,a,b=[int(v*w/W) for v in(x,y,a,b)];cv2.rectangle(m,(x,y),(x+a,y+b),(0,255,255),2);cv2.putText(m,str(i),(x,y-6),0,1.1,(0,0,255),3)
    S.append(cv2.resize(m,(960,640)))
json.dump(FJ,open(B+'master/faces.json','w'));json.dump(J,open(B+'master/jobs.json','w'))
while len(S)%2: S.append(S[0]*0)
cv2.imwrite('/tmp/faces.jpg',np.vstack([np.hstack(S[a:a+2]) for a in range(0,len(S),2)]))
