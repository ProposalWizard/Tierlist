"""cull.py out.jpg prefix... : one copy of each picture, only 10-14 face, wide, two-row shots; prints and makes a sheet"""
import cv2,sys,glob,numpy as np,subprocess
cv2.setNumThreads(1);D=cv2.FaceDetectorYN.create('yunet.onnx','',(320,320),.6);K={}
for p in sys.argv[2:]:
    for f in sorted(glob.glob(f'hunt/{p}_*.jpg')):
        a=cv2.imread(f);s=1280/a.shape[1];q=cv2.resize(a,None,fx=s,fy=s);D.setInputSize((q.shape[1],q.shape[0]));r=D.detect(q)[1]
        if r is None:continue
        m=np.median(np.sort(r[:,2])[::-1][:11]);o=r[(r[:,2]>m*.6)&(r[:,2]<m*1.6)]
        if not 10<=len(o)<=15 or m>95:continue
        x=o[:,0]+o[:,2]/2;y=o[:,1]+o[:,3]/2
        if np.ptp(x)<q.shape[1]*.38:continue
        hv=cv2.cvtColor(q[int(q.shape[0]*.72):],40);gr=((hv[...,0]>28)&(hv[...,0]<85)&(hv[...,1]>50)).mean()
        if gr<.3 or np.ptp(y)<q.shape[0]*.06:continue
        g=cv2.resize(cv2.cvtColor(a,6),(9,8),interpolation=3);h=tuple((g[:,1:]>g[:,:-1]).ravel())
        k=next((z for z in K if sum(i!=j for i,j in zip(z,h))<9),h)
        if k not in K or a.shape[1]>K[k][1]:K[k]=(f,a.shape[1])
F=[v[0] for v in K.values()];print('\n'.join(f'{f} {w}' for f,w in K.values()))
if F:subprocess.run([sys.executable,'-I','sheet.py',sys.argv[1]]+F[:14])
