"""shv.py out.jpg file... : quick look sheet"""
import cv2,sys,numpy as np
T=[]
for f in sys.argv[2:]:
    a=cv2.imread(f'hunt/{f}.jpg')
    if a is None:continue
    b=cv2.resize(a,(600,int(a.shape[0]*600/a.shape[1])),interpolation=3)[:420];c=np.zeros((430,606,3),np.uint8);c[:b.shape[0],:600]=b;cv2.putText(c,f'{f} {a.shape[1]}',(6,424),0,.7,(0,255,255),2);T.append(c)
while len(T)%3:T.append(np.zeros((430,606,3),np.uint8))
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(T[i:i+3]) for i in range(0,len(T),3)]),[1,82])
