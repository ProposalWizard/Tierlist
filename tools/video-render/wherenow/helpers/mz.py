"""mz.py team x0 y0 x1 y1 out : photo beside the outlines, people.jpg pixels, with a ruler"""
import cv2,sys,json,numpy as np
t=sys.argv[1];x0,y0,x1,y1=map(int,sys.argv[2:6]);up=cv2.imread(t+'/up.png');H,W=up.shape[:2];s=W/1500;S=np.s_[int(y0*s):int(y1*s),int(x0*s):int(x1*s)];c=up[S];v=(c*.6).astype(np.uint8);n=len(json.load(open(t+'/auto.json')))
for i in range(n):
    m=cv2.imread(f'{t}/mask/{i}_all.png',0)[S]>0;col=np.array(cv2.cvtColor(np.uint8([[[i*180//n,230,255]]]),54)[0,0],float);v[m]=(c[m]*.55+col*.35).clip(0,255).astype(np.uint8)
f=950/max(y1-y0,x1-x0);o=[]
for a in(c,v):
    a=cv2.resize(a,(int((x1-x0)*f),int((y1-y0)*f)),interpolation=3)
    for g in range((x0+19)//20*20,x1,20):cv2.line(a,(int((g-x0)*f),0),(int((g-x0)*f),8 if g%100 else a.shape[0]),(255,255,255),1);cv2.putText(a,str(g),(int((g-x0)*f)+2,20),0,.38,(0,255,255),1)
    for g in range((y0+19)//20*20,y1,20):cv2.line(a,(0,int((g-y0)*f)),(8 if g%100 else a.shape[1],int((g-y0)*f)),(255,255,255),1);cv2.putText(a,str(g),(10,int((g-y0)*f)+4),0,.38,(0,255,255),1)
    o.append(a)
cv2.imwrite(sys.argv[6],np.hstack(o))
