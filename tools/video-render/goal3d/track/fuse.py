"""fuse.py DIR : finds the time step between two angles from where the men stand -> prints it"""
import json,sys,numpy as np
D=sys.argv[1];H=json.load(open(D+"/l_hi.json"));V=[k for f in sys.argv[2:] for k in json.load(open(D+"/"+f))]
def pts(L):
    o=[]
    for k in L:
        for t,p in zip(k["t"],k["p"]):
            if k["col"] in("red","sky","grn") and abs(p[0])<33:o.append((t,p[0],p[1],"red sky grn".split().index(k["col"])))
    return np.array(o)
h,v=pts(H),pts(V);tr=[(np.array(k["t"]),np.array(k["p"]),k["col"]) for k in H if abs(np.mean([p[0] for p in k["p"]]))<33]
def cost(d,full=False):
    e=[]
    for t,x,z,c in v:
        b=9.
        for T,P,cc in tr:
            if T[0]<=t-d<=T[-1] and "red sky grn".split().index(cc)==c if cc in("red","sky","grn") else False:
                i=np.searchsorted(T,t-d);i=min(max(i,1),len(T)-1)
                if T[i]-T[i-1]<.6:b=min(b,np.hypot(np.interp(t-d,T,P[:,0])-x,np.interp(t-d,T,P[:,1])-z))
        if b<4:e.append((b,x,z,t))
    e=np.array(e);return (np.median(e[:,0]),len(e)) if not full else e
for d in np.arange(1.9,3.3,.1):print(round(d,2),np.round(cost(d),2))
b=min(np.arange(2.0,3.2,.02),key=lambda d:cost(d)[0]);print("best",b,cost(b))
