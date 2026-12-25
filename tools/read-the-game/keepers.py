"""Where do real keepers stand when the shot is hit? The numbers behind the keeper marks in ask.py. python tools/read-the-game/keepers.py"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import numpy as np, model as M
A=[m for m in M.load() if m.m["src"] != "soccertrack"]; GX=34.; R=[]      # professionals only
for m in A:
    if m.m["what"]!="shot" or m.keeper is None or m.m.get("type")=="Penalty": continue
    men,ball=m.at(4.0); b=ball[:2]; k=men[m.keeper]; g=np.array([GX,0.]); d=b-g; D=np.hypot(*d); 
    if D<4 or D>35: continue
    u=d/D; dep=float((k-g)@u); lat=float((k-g)@np.array([-u[1],u[0]])); ang=float(np.degrees(np.arctan2(abs(d[0]),d[1]))); R.append((D,ang,dep,lat,k[1],m.m["src"]=="dfl"))
R=np.array(R); print(len(R))
for lo,hi in ((4,7),(7,9),(9,11),(11,13),(13,16),(16,19),(19,22),(22,26),(26,35)):
    s=R[(R[:,0]>=lo)&(R[:,0]<hi)]; q=lambda c:np.round(np.quantile(s[:,c],[.1,.25,.5,.75,.9]),1); print(f"{lo}-{hi} m n={len(s)} depth {q(2)} side {q(3)} off line {q(4)}")
