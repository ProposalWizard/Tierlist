"""leg.py team out x0 y0 x1 y1 scale : photo above, coloured outlines below, 50 px grid"""
import cv2,sys,numpy as np
t,o=sys.argv[1:3];x0,y0,x1,y1=map(int,sys.argv[3:7]);s=float(sys.argv[7]);R=[]
for f in(t+'/up.png',t+'/'+(sys.argv[8] if len(sys.argv)>8 else 'people.jpg')):
    u=cv2.imread(f);k=u.shape[1]/1500;c=cv2.resize(u[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],(int((x1-x0)*s),int((y1-y0)*s)),interpolation=3)
    if 'up' in f:c=np.clip(255*(c/255.)**.65,0,255).astype(np.uint8)
    for g in range((x0//50+1)*50,x1,50):p=int((g-x0)*s);cv2.line(c,(p,0),(p,c.shape[0]),(0,255,255),1);cv2.putText(c,str(g),(p+2,12),0,.45,(0,255,255),1)
    for g in range((y0//50+1)*50,y1,50):p=int((g-y0)*s);cv2.line(c,(0,p),(c.shape[1],p),(0,255,255),1);cv2.putText(c,str(g),(2,p-3),0,.45,(0,255,255),1)
    R.append(c)
cv2.imwrite(o,np.vstack(R))
