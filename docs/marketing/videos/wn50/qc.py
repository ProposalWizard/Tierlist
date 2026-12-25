# original | master side by side, with the face numbers carried over onto the master
import cv2,json,numpy as np,os,sys
from concurrent.futures import ProcessPoolExecutor as P
cv2.setNumThreads(1)
D=json.load(open('photos.json'))
def one(k):
    o=cv2.imread(f'photos/{k}.png');m=cv2.imread(f'master/{k}.png')
    if m is None: return k,None
    W=1400;m2=cv2.resize(m,(W,round(m.shape[0]*W/m.shape[1])),interpolation=3);so=W/o.shape[1];o2=cv2.resize(o,(W,round(o.shape[0]*so)),interpolation=3)
    s=cv2.SIFT_create(6000);a,da=s.detectAndCompute(o2,None);b,db=s.detectAndCompute(m2,None)
    g=[x for x,y in cv2.BFMatcher().knnMatch(da,db,k=2) if x.distance<.75*y.distance]
    A,inl=cv2.estimateAffine2D(np.float32([a[x.queryIdx].pt for x in g]),np.float32([b[x.trainIdx].pt for x in g]),ransacReprojThreshold=6)
    det=cv2.FaceDetectorYN.create('yunet.onnx','',(W,m2.shape[0]),.5,.3,500);_,F=det.detect(m2);F=[] if F is None else F
    out=[];mm=m2.copy();oo=o2.copy()
    for i,f in enumerate(D[k]['faces']):
        x,y,w,h=[v*so for v in f[:4]];c=A@np.array([x+w/2,y+h/2,1]);w2=w*A[0,0]
        best=min(F,key=lambda q:np.hypot(q[0]+q[2]/2-c[0],q[1]+q[3]/2-c[1]),default=None)
        d=np.hypot(best[0]+best[2]/2-c[0],best[1]+best[3]/2-c[1])/max(w2,1) if best is not None else 9
        bx=[float(v)*m.shape[1]/W for v in best[:4]] if d<.6 else None
        out.append(bx)
        for im,p in((mm,(best[0],best[1]) if bx else c),(oo,(x,y))): 
            q=(int(p[0]),int(p[1])-4);cv2.putText(im,str(i),q,0,.9,(0,0,0),6);cv2.putText(im,str(i),q,0,.9,(0,255,255) if bx else (0,0,255),2)
    H=max(o2.shape[0],m2.shape[0]);pad=lambda i:cv2.copyMakeBorder(i,0,H-i.shape[0],0,8,cv2.BORDER_CONSTANT)
    cv2.imwrite(f'qc/{k}.jpg',np.hstack([pad(oo),pad(mm)]),[1,82])
    return k,dict(faces=out,A=(A*np.array([[so,so,1]])*(m.shape[1]/W)).tolist(),inl=int(inl.sum()),n=len(g),sx=float(A[0,0]),sy=float(A[1,1]),miss=[i for i,x in enumerate(out) if x is None],tot=len(F))
if __name__=='__main__':
    ks=sys.argv[1:] or [k for k in D if os.path.exists(f'master/{k}.png')]
    R=json.load(open('master/faces.json')) if os.path.exists('master/faces.json') else {}
    with P(6) as p:
        for k,r in p.map(one,ks):
            R[k]=r
            if r: print(k,'inl',r['inl'],'sx %.3f sy %.3f'%(r['sx'],r['sy']),'miss',r['miss'],'found',r['tot'],'of',len(r['faces']))
    json.dump(R,open('master/faces.json','w'))
