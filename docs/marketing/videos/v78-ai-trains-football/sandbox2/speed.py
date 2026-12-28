import sys,time,numpy as np
from pitch import *
for st,n in (('1v1',256),('bar',256),('3v3',256),('dark',256),('5v5',128),('11v11',64)):
    p=Pitch(st,n,1,.3); r=np.random.default_rng(0); t=time.time(); g=0;ev={}
    for i in range(300):
        p.observe(); sh=(n,p.P); e,d,o,f=p.step(r.integers(0,9,sh),r.choice(5,sh,p=[.7,.08,.08,.07,.07]),r.integers(0,24,sh),r.integers(0,8,sh))
        for k in ('goal','passed','shot','won','bar','saved'): ev[k]=ev.get(k,0)+e[k].sum()
    dt=time.time()-t; assert np.isfinite(p.observe()).all() and np.isfinite(p.pos).all()
    print(st,f'{300*n/dt:.0f} env steps/s, {300*n*p.P/dt:.0f} players/s', {k:int(v) for k,v in ev.items()}, 'max obs',round(float(np.abs(p.observe()).max()),1))
