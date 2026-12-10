import sys,os,numpy as np
from PIL import Image
from cut import cutout,recolour
from players import PL
only=sys.argv[1:] or list(PL)
for k in only:
    raw,fn,ln,fc,tc,ha,hb,mode,bc=PL[k];src=f'raw/{raw}.jpg'
    if not os.path.exists(src):src=f'raw/{raw}.png'
    a=cutout(src)
    if a.shape[1]>1400:
        sc=1400/a.shape[1];a=np.array(Image.fromarray(a).resize((1400,int(a.shape[0]*sc))))
    H=a.shape[0];a=a[:int(H*bc)]
    # trim empty rows/cols
    ys,xs=np.where(a[...,3]>40);a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    A=recolour(a,ha) if ha else a
    B=recolour(a,hb,mode)
    Image.fromarray(A).save(f'out/{k}_A.png');Image.fromarray(B).save(f'out/{k}_B.png');print(k,a.shape,flush=True)
