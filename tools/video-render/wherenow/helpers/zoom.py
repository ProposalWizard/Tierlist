"""zoom.py x0,y0,x1,y1 ... : squares of final.png in 1500 px units -> ../v.jpg"""
import cv2,numpy as np,sys
a=cv2.imread('final.png');k=a.shape[1]/1500;S=[]
for q in sys.argv[1:]:
    x0,y0,x1,y1=[max(0,int(float(v)*k)) for v in q.split(',')];c=a[y0:y1,x0:x1];s=600/max(c.shape[:2]);c=cv2.resize(c,None,fx=s,fy=s,interpolation=3 if s<1 else 2);z=np.zeros((600,600,3),np.uint8);z[:c.shape[0],:c.shape[1]]=c;S.append(z)
n=3 if len(S)>2 else len(S);S+=[S[0]*0]*(-len(S)%n);cv2.imwrite('../v.jpg',np.vstack([np.hstack(S[i:i+n]) for i in range(0,len(S),n)]))
