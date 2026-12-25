# trim a white border Higgsfield sometimes adds, fit back to the crop, report the mean difference outside the player
import sys, numpy as np
from PIL import Image
n=sys.argv[1]; R='/home/user/Tierlist/.recordings/v75-liverpool-2019-where-now'
a=Image.open(f'{R}/hfcrops/{n}.jpg').convert('RGB'); b=Image.open(f'{R}/hf/{n}.png').convert('RGB')
B=np.asarray(b).astype(int); nw=(B.min(2)<235)
rows=np.where(nw.mean(1)>0.5)[0]; cols=np.where(nw.mean(0)>0.5)[0]
bb=(cols.min(),rows.min(),cols.max()+1,rows.max()+1)
if bb!=(0,0,b.width,b.height): b=b.crop(bb); print(n,'trimmed',bb)
b=b.resize(a.size,Image.LANCZOS); b.save(f'{R}/hf/{n}_fit.png')
d=np.abs(np.asarray(a).astype(int)-np.asarray(b).astype(int)).mean(2)
print(n,'median diff',np.median(d).round(1),'edge rows diff',np.median(d[:60]).round(1))
