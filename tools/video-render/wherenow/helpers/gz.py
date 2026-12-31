"""gz.py team x0 y0 x1 y1 out [zoom] : photo beside outlines, in people.jpg pixels, grid every 20"""
import os,cv2,sys,numpy as np,glob
G=float(os.environ.get("G",".6"));t=sys.argv[1];x0,y0,x1,y1=map(int,sys.argv[2:6]);z=float(sys.argv[7]) if len(sys.argv)>7 else 6
p=cv2.imread(t+('/people2.jpg' if glob.glob(t+'/people2.jpg') else '/people.jpg'));u=cv2.imread(t+'/up.png');s=u.shape[1]/p.shape[1]
a=u[int(y0*s):int(y1*s),int(x0*s):int(x1*s)];S=(int((x1-x0)*z),int((y1-y0)*z));a=cv2.resize(a,S,interpolation=3);a=np.clip((a/255.)**G*255,0,255).astype('uint8');b=cv2.resize(p[y0:y1,x0:x1],S,interpolation=0)
for c in(a,b):
    for x in range(x0-x0%20+20,x1,20):cv2.line(c,(int((x-x0)*z),0),(int((x-x0)*z),S[1]),(0,255,255) if x%100==0 else (200,200,0),1);cv2.putText(c,str(x),(int((x-x0)*z)+2,12),0,.42,(0,255,255),1)
    for y in range(y0-y0%20+20,y1,20):cv2.line(c,(0,int((y-y0)*z)),(S[0],int((y-y0)*z)),(200,200,0),1);cv2.putText(c,str(y),(2,int((y-y0)*z)-2),0,.42,(0,255,255),1)
cv2.imwrite(sys.argv[6],np.vstack([a,b]))
