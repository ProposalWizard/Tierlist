"""ks.py out.jpg key... : contact sheet of k/<key>_*.jpg"""
import glob,cv2,numpy as np,sys
P=[]
for p in sys.argv[2:]:
    for f in sorted(glob.glob(f'k/{p}_*.jpg'))[:16]:
        a=cv2.imread(f);s=min(220/a.shape[1],220/a.shape[0]);a=cv2.resize(a,None,fx=s,fy=s,interpolation=3);c=np.zeros((240,225,3),np.uint8);c[:a.shape[0],:a.shape[1]]=a;cv2.putText(c,f[2:-4],(3,236),0,.45,(0,255,255),1);P.append(c)
while len(P)%10:P.append(np.zeros((240,225,3),np.uint8))
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(P[i:i+10]) for i in range(0,len(P),10)]))
