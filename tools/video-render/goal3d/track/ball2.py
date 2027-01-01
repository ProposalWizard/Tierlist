"""ball2.py SUN_DIR BACK_VIDEO TV_VIDEO OFFSET : follows the yellow ball in both angles -> SUN_DIR/ball2d.json {b:[[t,px,py]],t:[[t,px,py]]}. Guided by a few marks read off the ruler sheets."""
import sys,json,cv2,numpy as np;sys.path.insert(0,__file__.rsplit("/",1)[0]);from cam import Cam
D,vb,vt,off=sys.argv[1:5];off=float(off);CB,CT=Cam(D+"/back.json"),Cam(D+"/tv.json")
M=json.load(open(D+"/ballmarks.json"));g=np.array([[t,*CB.gr(((X-858.67*c)*2.236,(Y-483*r)*2.236),t,.115)] for t,X,Y,c,r in M]);o={}
def blobs(f,p,rad,mn):
    x0,y0=max(0,int(p[0]-rad)),max(0,int(p[1]-rad));q=f[y0:int(p[1]+rad),x0:int(p[0]+rad)]
    if q.size<30:return []
    h=cv2.cvtColor(q,cv2.COLOR_BGR2HSV);m=((h[...,0]>=22)&(h[...,0]<=34)&(h[...,1]>110)&(h[...,2]>165)).astype(np.uint8);n,_,s,c=cv2.connectedComponentsWithStats(m,connectivity=8);return [(c[i][0]+x0,c[i][1]+y0,s[i,4],s[i,2],s[i,3]) for i in range(1,n) if s[i,4]>=mn]
for tag,v,C,of in(("b",vb,CB,0.),("t",vt,CT,off)):
    c=cv2.VideoCapture(v);fps=c.get(5);i0=max(0,round((22.0-of)*fps));c.set(1,i0);i=i0-1;L=[]
    while True:
        ok,f=c.read();i+=1;t=i/fps+of
        if not ok or t>33.9 or t-of>C.t[-1]:break
        X=[np.interp(t,g[:,0],g[:,k]) for k in(1,2,3)];p=C.px(X,t-of);pm=np.exp(C.at(t-of)[2])/np.linalg.norm(np.array(X)-C.C);r=.115*pm;B=blobs(f,p,max(14,(1.5 if tag=="b" else 2.6)*pm),max(3,1.0*r*r));B=[b for b in B if b[3]<6*r+6 and b[4]<4.5*r+6]
        if B:
            q=min(B,key=lambda b:np.hypot(b[0]-p[0],b[1]-p[1])+2*abs(np.sqrt(b[2]/np.pi)-r));L.append([round(t,4),round(float(q[0]),1),round(float(q[1]),1),round(float(np.sqrt(q[2]/np.pi)/r),2)])
    o[tag]=L;print(tag,"found",len(L),"of",i-i0)
json.dump(o,open(D+"/ball2d.json","w"))
# where the two lines of sight meet
from scipy.interpolate import interp1d
T=np.array(o["t"]);r=[]
for t,x,y,_ in o["b"]:
    d1=CB.C-CB.gr((x,y),t);d1/=-np.linalg.norm(d1);a=CB.gr((x,y),t,.115)
    k=np.argmin(abs(T[:,0]-t))
    if abs(T[k,0]-t)<.05:
        j=np.argsort(abs(T[:,0]-t))[:2];j=np.sort(j);q=np.array([np.interp(t,T[j,0],T[j,c]) for c in(1,2)]);e=CT.C-CT.gr(q,t-off);e/=-np.linalg.norm(e);w=CB.C-CT.C;b=d1@e;den=1-b*b;s=(b*(e@w)-(d1@w))/den;u=((e@w)-b*(d1@w))/den;P1,P2=CB.C+s*d1,CT.C+u*e;r.append([t,*((P1+P2)/2).round(2),round(float(np.linalg.norm(P1-P2)),2),*a[[0,2]].round(2)])
json.dump(r,open(D+"/ball3d.json","w"))
for q in r[::8]:print([round(float(z),2) for z in q])
