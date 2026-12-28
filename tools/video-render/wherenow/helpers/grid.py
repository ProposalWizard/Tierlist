"""grid.py team out x0 y0 x1 y1 [scale] : a bright close-up of up.png with a 20 px grid in people.jpg pixels, for sockpoly"""
import cv2,sys,numpy as np
t,o=sys.argv[1:3];x0,y0,x1,y1=map(int,sys.argv[3:7]);s=float(sys.argv[7]) if len(sys.argv)>7 else 5;u=cv2.imread(t+'/up.png');k=u.shape[1]/1500
c=cv2.resize(u[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],(int((x1-x0)*s),int((y1-y0)*s)),interpolation=3);c=np.clip(c.astype(int)*1.35+15,0,255).astype(np.uint8)
for g in range((x0//20+1)*20,x1,20):p=int((g-x0)*s);cv2.line(c,(p,0),(p,c.shape[0]),(255,255,255),1);cv2.putText(c,str(g),(p+2,12),0,.42,(0,255,255),1)
for g in range((y0//20+1)*20,y1,20):p=int((g-y0)*s);cv2.line(c,(0,p),(c.shape[1],p),(255,255,255),1);cv2.putText(c,str(g),(2,p-2),0,.42,(0,255,255),1)
cv2.imwrite(o,c)
