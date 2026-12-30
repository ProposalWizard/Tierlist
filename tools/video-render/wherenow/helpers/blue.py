"""blue.py in out hue vmax : lifts a too dark blue shirt (sleeves too) to the real blue, folds kept"""
import cv2,numpy as np,sys
a=cv2.imread(sys.argv[1]);H,VM=int(sys.argv[3]),float(sys.argv[4]);h=cv2.cvtColor(a,cv2.COLOR_BGR2HSV).astype(np.float32)
bl=a[...,0].astype(int)-a[...,2];m=((h[...,0]>98)&(h[...,0]<135)&(h[...,1]>60)&(bl>3)&(h[...,2]<200))
m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5)));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),1.2)
m[:int(sys.argv[5]) if len(sys.argv)>5 else 0]=0
low=cv2.GaussianBlur(h[...,2]*m,(0,0),25)/np.maximum(cv2.GaussianBlur(m,(0,0),25),.02)
v=h[...,2]/np.maximum(low,12);t=VM*np.clip(low/90,.35,1.3)**.3;V=np.clip(t*np.clip(v,.45,1.5),0,235)
o=h.copy();o[...,2]=V*m+h[...,2]*(1-m);o[...,0]=H*m+h[...,0]*(1-m);o[...,1]=np.maximum(h[...,1],205)*m+h[...,1]*(1-m)
r=cv2.cvtColor(np.clip(o,0,255).astype(np.uint8),cv2.COLOR_HSV2BGR);r=(r*m[...,None]+a*(1-m[...,None])).astype(np.uint8);cv2.imwrite(sys.argv[2],r)
