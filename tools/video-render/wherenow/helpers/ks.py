"""ks.py out.jpg key... : contact sheet of kit pictures k/<key>_*.jpg"""
import cv2,sys,glob,numpy as np
R=[]
for t in sys.argv[2:]:
    for f in sorted(glob.glob(f'k/{t}_*.jpg')):
        a=cv2.imread(f);s=200/max(a.shape[:2]);a=cv2.resize(a,None,fx=s,fy=s,interpolation=3);c=np.full((222,202,3),40,np.uint8);c[:a.shape[0],:a.shape[1]]=a;cv2.putText(c,f[2:-4],(4,217),0,.5,(255,255,255),1);R.append(c)
R+=[np.zeros((222,202,3),np.uint8)]*(-len(R)%9);cv2.imwrite(sys.argv[1],np.vstack([np.hstack(R[i:i+9]) for i in range(0,len(R),9)]))
