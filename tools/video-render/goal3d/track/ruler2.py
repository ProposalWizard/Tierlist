"""ruler2.py VIDEO OUT cols zoom t1,t2.. : fast (seeks) stills with a 120 px ruler in the video's own pixels"""
import cv2,sys,numpy as np
v,out,cols,Z=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]);c=cv2.VideoCapture(v);fps=c.get(5);o=[]
for t in map(float,sys.argv[5].split(",")):
    c.set(1,round(t*fps));ok,g=c.read();g=cv2.resize(g,None,fx=Z,fy=Z,interpolation=cv2.INTER_AREA if Z<1 else cv2.INTER_CUBIC);st=120 if Z<1 else 60
    for k in range(0,int(g.shape[1]/Z),st):g[:,int(k*Z)]=g[:,int(k*Z)]*.5+90;cv2.putText(g,str(k),(int(k*Z)+2,11),0,.4,(0,255,255),1)
    for k in range(0,int(g.shape[0]/Z),st):g[int(k*Z)]=g[int(k*Z)]*.5+90;cv2.putText(g,str(k),(1,int(k*Z)-2),0,.4,(0,255,255),1)
    cv2.putText(g,f"{t}",(g.shape[1]//2,40),0,1,(0,0,255),2);o.append(g)
while len(o)%cols:o.append(o[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(o[r:r+cols]) for r in range(0,len(o),cols)]),[1,90])
