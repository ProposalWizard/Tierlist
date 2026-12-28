"""pair.py team out names... : before | edit | real shirt, for every name"""
import cv2,sys,numpy as np
t,o=sys.argv[1:3];R=[]
for k in sys.argv[3:]:
    r=[cv2.resize(cv2.imread(f),(w,560),interpolation=3) for f,w in((f'{t}/in/{k}.png',427),(f'{t}/edit/{k}.png',427),(f'{t}/in/kit_{k}.png',400))];cv2.putText(r[0],k,(8,40),0,1.1,(0,255,255),3);R.append(np.hstack(r))
R+=[R[0]*0]*(len(R)%2);cv2.imwrite(o,np.vstack([np.hstack(R[i:i+2]) for i in range(0,len(R),2)]))
