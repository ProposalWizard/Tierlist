import json,cv2,numpy as np,sys
d=json.load(open(sys.argv[1]));J=d["names"];I={n:i for i,n in enumerate(J)};A=np.array(d["j"]);H=np.array(d["hips"])
B=[("hc","neck"),("neck","head"),("rs","ls"),("rs","re"),("re","rw"),("ls","le"),("le","lw"),("rh","lh"),("rh","rk"),("rk","ra"),("ra","rt"),("lh","lk"),("lk","la"),("la","lt")]
T=[3.96,4.08,4.2,4.28,4.36,4.4,4.44,4.48,4.52,4.56,4.6,4.66,4.7,4.76,4.82,4.88,4.96,5.08]
y=np.radians(23.3);c=np.radians(40);V=[("side",np.array([np.sin(y),0,-np.cos(y)])),("behind",np.array([np.cos(c),0,np.sin(c)])),("front",np.array([-np.cos(c),0,-np.sin(c)])*1)]
S=230;g=np.full((S*2,len(T)*130,3),30,np.uint8)
for r,(n,a) in enumerate(V[:2]):
    for k,t in enumerate(T):
        i=round((t-d["t0"])/d["dt"]);q=np.vstack([A[i],H[i]]);f=lambda m:q[-1] if m=="hc" else q[I[m]]
        P=lambda x:(int(k*130+65+(x-H[i])@a*105),int(r*S+S-15-x[1]*105))
        cv2.line(g,(k*130,r*S+S-15),(k*130+129,r*S+S-15),(60,120,60),1)
        for m,o in B:cv2.line(g,P(f(m)),P(f(o)),(80,80,255) if m[0]=="r" and m!="rs" or o=="re" else (255,200,60) if m[0]=="l" else (255,255,255),2,cv2.LINE_AA)
        cv2.circle(g,P(f("head")),9,(255,255,255),1,cv2.LINE_AA);cv2.putText(g,f"{t:.2f}",(k*130+4,r*S+14),0,.4,(200,200,200),1)
cv2.imwrite(sys.argv[2],g)
