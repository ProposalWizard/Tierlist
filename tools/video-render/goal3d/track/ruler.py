"""ruler.py VIDEO OUT cols t1,t2,... [x0,y0,x1,y1 zoom]: stills with a pixel ruler in the video's own pixels"""
import cv2,sys,numpy as np
v,out,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]);T=[float(x) for x in sys.argv[4].split(",")];B=[int(x) for x in sys.argv[5].split(",")] if len(sys.argv)>5 else None;Z=float(sys.argv[6]) if len(sys.argv)>6 else 1.5
c=cv2.VideoCapture(v);fps=c.get(5);F={};i=0
while True:
    ok,f=c.read()
    if not ok:break
    for t in T:
        if i==round(t*fps):F[t]=f.copy()
    i+=1
o=[]
for t in T:
    g=F[t];h,w=g.shape[:2];x0,y0,x1,y1=B or (0,0,w,h);g=cv2.resize(g[y0:y1,x0:x1],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC)
    st=60 if Z<2.2 else 20
    for k in range((x0+st-1)//st*st,x1,st):X=int((k-x0)*Z);g[:,X]=(g[:,X]*.55+110).clip(0,255);cv2.putText(g,str(k),(X+2,11),0,.42,(0,255,255),1)
    for k in range((y0+st-1)//st*st,y1,st):Y=int((k-y0)*Z);g[Y]=(g[Y]*.55+110).clip(0,255);cv2.putText(g,str(k),(1,Y-2),0,.42,(0,255,255),1)
    cv2.putText(g,f"{t}",(g.shape[1]//2,40),0,1.1,(0,0,255),2);o.append(g)
while len(o)%cols:o.append(o[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(o[r:r+cols]) for r in range(0,len(o),cols)]),[1,88])
