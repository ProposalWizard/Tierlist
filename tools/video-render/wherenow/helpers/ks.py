import cv2,sys,glob,numpy as np
S=[]
for k in sys.argv[2:]:
    r=[]
    for f in sorted(glob.glob(f'k/{k}_*.jpg'))[:7]:
        a=cv2.imread(f);s=min(214/a.shape[1],230/a.shape[0]);a=cv2.resize(a,None,fx=s,fy=s,interpolation=3);c=np.zeros((230,214,3),np.uint8);c[:a.shape[0],:a.shape[1]]=a;cv2.putText(c,f[2:-4],(4,224),0,.6,(0,255,255),2);r.append(c)
    while len(r)<7:r.append(np.zeros((230,214,3),np.uint8))
    S.append(np.hstack(r))
cv2.imwrite(sys.argv[1],np.vstack(S))
