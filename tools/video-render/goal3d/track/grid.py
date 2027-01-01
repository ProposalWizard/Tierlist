import cv2,sys,numpy as np
v,out,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]);T=[float(x) for x in sys.argv[4].split(",")]
c=cv2.VideoCapture(v);fps=c.get(5);F={};i=0
while True:
    ok,f=c.read()
    if not ok:break
    for t in T:
        if i==round(t*fps):F[t]=f.copy()
    i+=1
o=[]
for t in T:
    g=F[t];g=g[140:720] if g.shape[0]==720 else g;g=cv2.resize(g,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC)
    for k in range(0,720,60):
        cv2.line(g,(int(k*1.6),0),(int(k*1.6),928),(255,255,255) if k%120==0 else (190,190,190),1);cv2.putText(g,str(k),(int(k*1.6)+2,10),0,.4,(0,255,255),1)
        y=(k-140)*1.6
        if y>0:cv2.line(g,(0,int(y)),(1152,int(y)),(190,190,190),1);cv2.putText(g,str(k),(2,int(y)-2),0,.4,(0,255,255),1)
    cv2.putText(g,f"{t}",(500,30),0,.9,(0,0,255),2);o.append(g)
while len(o)%cols:o.append(o[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(o[r:r+cols]) for r in range(0,len(o),cols)]))
