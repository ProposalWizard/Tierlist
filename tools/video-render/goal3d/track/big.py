import cv2,sys,numpy as np
v,out,cols,half,keys=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]),sys.argv[6]
T=[float(x) for x in sys.argv[5].split(",")];K=np.array([[float(q) for q in k.split(",")] for k in keys.split(";")]);Z=560
c=cv2.VideoCapture(v);fps=c.get(5);F={};i=0
while True:
    ok,f=c.read()
    if not ok:break
    for t in T:
        if i==round(t*fps):F[t]=f.copy()
    i+=1
o=[]
for t in T:
    x,y=[np.interp(t,K[:,0],K[:,j]) for j in(1,2)];s=Z/(2*half);g=cv2.warpAffine(F[t],np.array([[s,0,Z/2-x*s],[0,s,Z/2-y*s]]),(Z,Z),flags=cv2.INTER_LANCZOS4)
    for k in range(0,Z,40):
        q=90 if k%200 else 200
        g[k,:]=g[k,:]*.75+q*.25;g[:,k]=g[:,k]*.75+q*.25
        if k%80==0:cv2.putText(g,str(k),(k+1,10),0,.36,(0,255,255),1);cv2.putText(g,str(k),(1,k+10),0,.36,(0,255,255),1)
    cv2.putText(g,f"{t:.2f}",(480,30),0,.7,(0,0,255),2);o.append(g)
while len(o)%cols:o.append(o[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(o[r:r+cols]) for r in range(0,len(o),cols)]))
