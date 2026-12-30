"""fg.py team out scale x0,y0,x1,y1 ... : close-ups of final.png with a 10 px grid (people.jpg pixels), side by side"""
import cv2,sys,numpy as np
a=cv2.imread(sys.argv[1]+'/final.png');k=a.shape[1]/1500;s=float(sys.argv[3]);R=[]
for q in sys.argv[4:]:
    x0,y0,x1,y1=map(int,q.split(','));c=cv2.resize(a[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],(int((x1-x0)*s),int((y1-y0)*s)),interpolation=3);c=np.clip(255*(c/255.)**.75,0,255).astype(np.uint8)
    for g in range((x0//10+1)*10,x1,10):p=int((g-x0)*s);cv2.line(c,(p,0),(p,c.shape[0]),(0,255,255) if g%50==0 else (150,150,150),1);(g%20==0) and cv2.putText(c,str(g),(p+2,12),0,.4,(0,255,255),1)
    for g in range((y0//10+1)*10,y1,10):p=int((g-y0)*s);cv2.line(c,(0,p),(c.shape[1],p),(0,255,255) if g%50==0 else (150,150,150),1);(g%20==0) and cv2.putText(c,str(g),(2,p-2),0,.4,(0,255,255),1)
    R.append(c)
h=max(c.shape[0] for c in R);cv2.imwrite(sys.argv[2],np.hstack([cv2.copyMakeBorder(c,0,h-c.shape[0],0,6,0) for c in R]))
