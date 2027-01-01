"""link.py OUT.json VIDEO,det.json,cam.json,offset .. : (one or more angles; master time = clip time + offset) people found by det.py -> where each stood on the grass, joined into one path per man. Also OUT.jpg: frames with the path numbers on them, to put names to numbers."""
import sys,json,cv2,numpy as np;sys.path.insert(0,__file__.rsplit("/",1)[0]);from cam import Cam;from scipy.optimize import linear_sum_assignment as H
out=sys.argv[1];SRC=[a.split(",") for a in sys.argv[2:]];KN=["red","sky","yel","grn"];F=[]
for si,(v,dj,cj,of) in enumerate(SRC):
  C=Cam(cj);of=float(of)
  for t,R in json.load(open(dj)):
    if not C.t[0]-.02<=t<=C.t[-1]+.02:continue
    L=[]
    for x0,y0,x1,y1,s,*col in R:
        g=C.gr(((x0+x1)/2,y1-.03*(y1-y0)),t,.03);hp=abs(C.px([g[0],1.75,g[2]],t)-C.px([g[0],0,g[2]],t))[1]
        if s<.3 or not(-33.6<g[0]<33.3 and -1.5<g[2]<105) or not .45<(y1-y0)/hp<1.45:continue
        k=int(np.argmax(col));k=k if col[k]>.15 else -1;L.append([g[0],g[2],k,(x0+x1)/2,y0,y1,s,si])
    L.sort(key=lambda a:-a[6]);K=[]
    for a in L:
        if all(np.hypot(a[0]-b[0],a[1]-b[1])>.55 or (a[2]!=b[2] and min(a[2],b[2])>=0) for b in K):K.append(a)
    F.append((t+of,K))
F.sort(key=lambda f:f[0])
TR=[];
for t,L in F:
    A=[k for k in TR if t-k["t"][-1]<.9]
    if A and L:
        M=np.full((len(A),len(L)),99.)
        for i,k in enumerate(A):
            P=np.array(k["p"]);T=np.array(k["t"]);m=T>T[-1]-.7;dt=t-T[-1];vv=np.array([np.polyfit(T[m],P[m,j],1)[0] for j in(0,1)]) if m.sum()>2 and np.ptp(T[m])>.25 else np.zeros(2);n=np.hypot(*vv);vv*=min(1,9/max(n,1e-6));q=P[-1]+vv*dt;c=max(set(k["c"]),key=k["c"].count)
            for j,a in enumerate(L):d=np.hypot(a[0]-q[0],(a[1]-q[1]));M[i,j]=d+(3 if a[2]>=0 and c>=0 and a[2]!=c else 0)
        for i,j in zip(*H(M)):
            if M[i,j]<1.1+2.5*(t-A[i]["t"][-1]):k=A[i];a=L[j];k["t"].append(t);k["p"].append(a[:2]);k["c"].append(a[2]);k["b"].append(a[3:6]+[a[7]]);a.append(1)
    for a in L:
        if len(a)<9:TR.append(dict(t=[t],p=[a[:2]],c=[a[2]],b=[a[3:6]+[a[7]]]))
TR=[k for k in TR if len(k["t"])>=5];TR.sort(key=lambda k:k["t"][0])
for n,k in enumerate(TR):c=max(set(k["c"]),key=k["c"].count);k["id"]=n;k["col"]=KN[c] if c>=0 else "?";print(n,k["col"],f"{k['t'][0]:.2f}-{k['t'][-1]:.2f}",len(k["t"]),"from",np.round(k["p"][0],1),"to",np.round(k["p"][-1],1))
json.dump([dict(id=k["id"],col=k["col"],t=k["t"],p=np.round(k["p"],2).tolist(),b=k["b"]) for k in TR],open(out,"w"))
# pictures: the path numbers on stills of each angle
for si,(v,dj,cj,of) in enumerate(SRC):
    of=float(of);T=sorted({tt for k in TR for tt,b in zip(k["t"],k["b"]) if b[3]==si});c=cv2.VideoCapture(v);fps=c.get(5);S=[]
    for t in [T[i] for i in np.linspace(0,len(T)-1,8).astype(int)]:
        c.set(1,round((t-of)*fps));_,f=c.read()
        for k in TR:
            for tt,b in zip(k["t"],k["b"]):
                if b[3]==si and abs(tt-t)<.002:cv2.putText(f,str(k["id"]),(int(b[0])-12,int(b[1])-6),0,1.,(0,0,0),6);cv2.putText(f,str(k["id"]),(int(b[0])-12,int(b[1])-6),0,1.,dict(red=(120,120,255),sky=(255,230,120),yel=(0,255,255),grn=(0,255,0)).get(k["col"],(255,255,255)),2)
        cv2.putText(f,f"{t:.2f}",(20,1050),0,1.6,(255,255,255),4);S.append(f[150:1070])
    for h in(0,4):cv2.imwrite(out[:-5]+f"_{si}{h//4}.jpg",np.vstack([np.hstack([cv2.resize(q,(1300,613)) for q in S[h+r:h+r+2]]) for r in(0,2)]),[1,85])
