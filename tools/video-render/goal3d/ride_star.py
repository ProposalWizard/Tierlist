"""ride_star.py : recorded strides under Mainoo from his first pass to just before the ball comes back (he is the picture all the way, and gliding boots show). Run once after move_mainoo.py.
His route, his turns, his arm up for the ball (9.8-10.1 s), the first touches and the shot stay his own."""
import json,os,sys,numpy as np,stride;H=os.path.dirname(os.path.abspath(__file__));src=sys.argv[1] if len(sys.argv)>1 else H+"/move_mainoo.json"
M=json.load(open(src));c=M["mai"][0];assert c["dt"]==.04,"already done";N=c["names"];I={n:i for i,n in enumerate(N)};t0=c["t0"]+c["dt"]*np.arange(len(c["j"]));o=np.array(c["j"]);h0=np.array(c["hips"]);A,Z=.9,12.2
stride.ride(c,json.load(open(H+"/clips_mai.json")),A,Z,[],0.)
t=c["t0"]+c["dt"]*np.arange(len(c["j"]));j=np.array(c["j"]);ss=stride.ss;u=ss(9.45,9.75,t)*(1-ss(10.2,10.55,t))
for s,e,w in(("rs","re","rw"),):
    for k in(e,w):own=np.stack([np.interp(t,t0,(o[:,I[k]]-o[:,I[s]])[:,a]) for a in range(3)],1);j[:,I[k]]=j[:,I[k]]*(1-u)[:,None]+(j[:,I[s]]+own)*u[:,None]
c["j"]=j.round(3).tolist();h=np.array(c["hips"]);d=np.stack([h[:,a]-np.interp(t,t0,h0[:,a]) for a in range(3)],1);print("moved off his own route by at most",np.linalg.norm(d[:,[0,2]],axis=1).max().round(2),"m; after",Z,abs(d[t>Z]).max().round(3))
for an in("la","ra"):
    q=j[:,I[an]];v=np.linalg.norm(np.gradient(q[:,[0,2]],.02,axis=0),axis=1);g=(t>A+.3)&(t<Z-.3)&(q[:,1]<q[(t>A)&(t<Z),1].min()+.03);print(an,"standing foot slides",np.median(v[g]).round(2),"m/s, 9 in 10 under",np.percentile(v[g],90).round(2))
json.dump(M,open(H+"/move_mainoo.json","w"),separators=(",",":"))
