"""white.py VIDEO cam.json OUT.json t0 t1 : every small round white blob on the grass in every frame (the white ball is one of them) -> [[t,[[px,py,radius as share of a ball,roundness],..]],..]"""
import sys,json,cv2,numpy as np;sys.path.insert(0,__file__.rsplit("/",1)[0]);from cam import Cam
v,cj,out,t0,t1=sys.argv[1:6];C=Cam(cj);c=cv2.VideoCapture(v);fps=c.get(5);i=round(float(t0)*fps);c.set(1,i);o=[];cv2.setNumThreads(1)
while i<=float(t1)*fps+.01:
    ok,f=c.read()
    if not ok:break
    t=i/fps;h=cv2.cvtColor(f,cv2.COLOR_BGR2HSV);g=f.min(2).astype(np.float32);bg=cv2.medianBlur(f.min(2),31).astype(np.float32);m=((g-bg>45)&(h[...,1]<110)&(h[...,2]>130)).astype(np.uint8);n,l,s,ce=cv2.connectedComponentsWithStats(m,connectivity=8);L=[]
    for k in range(1,n):
        x,y,w,hh,a=s[k];
        if a<8 or a>900 or max(w,hh)>2.6*min(w,hh)+2:continue
        X=C.gr(ce[k],t,.11)
        if not(-36<X[0]<36 and -3<X[2]<108):continue
        pm=np.exp(C.at(t)[2])/np.linalg.norm(X-C.C);r=.11*pm;q=np.sqrt(a/np.pi)/r
        if .4<q<1.7:
            # grass all round it?
            p=6;q0=m[max(0,y-p):y+hh+p,max(0,x-p):x+w+p];iso=1-(q0.sum()-a)/max(1,q0.size-w*hh);L.append([round(float(ce[k][0]),1),round(float(ce[k][1]),1),round(float(q),2),round(float(a/(w*hh)),2),round(float(iso),2)])
    o.append([round(t,4),L]);i+=1
json.dump(o,open(out,"w"));print(len(o),"frames",np.mean([len(q) for _,q in o]).round(1),"blobs each")
