import cv2,sys,numpy as np
S=[]
for f in sys.argv[1:]:
    a=cv2.imread(f);print(f,a.shape);a=cv2.resize(a,(1500,int(a.shape[0]*1500/a.shape[1])),interpolation=3)
    for y in range(0,a.shape[0],100):cv2.putText(a,str(y),(2,y+12),0,.5,(0,255,255),1)
    for x in range(0,1500,100):cv2.putText(a,str(x),(x,a.shape[0]-4),0,.5,(0,255,255),1)
    S.append(a)
cv2.imwrite('v.jpg',np.vstack(S))
