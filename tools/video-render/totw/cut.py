# python3 cut.py in.jpg out.png seedx seedy  -> background removed, keeps only the person standing at the seed point
import sys
from PIL import Image
import numpy as np
from rembg import remove, new_session
from scipy import ndimage
src,out,sx,sy=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
im=Image.open(src).convert("RGB")
res=remove(im,session=new_session("isnet-general-use"),alpha_matting=False)
res=np.array(res)
for r in (sys.argv[5].split(';') if len(sys.argv)>5 else []):
    x0,y0,x1,y1=map(int,r.split(',')); res[y0:y1,x0:x1,3]=0
res=Image.fromarray(res)
a=np.array(res)[:,:,3]
lab,n=ndimage.label(a>40)
k=lab[min(sy,a.shape[0]-1),min(sx,a.shape[1]-1)]
if k==0:
    # nearest labelled pixel to the seed
    d=ndimage.distance_transform_edt(lab==0,return_indices=True)[1]; k=lab[d[0][sy,sx],d[1][sy,sx]]
keep=ndimage.binary_dilation(lab==k,iterations=2)
arr=np.array(res); arr[:,:,3]=np.where(keep,arr[:,:,3],0)
o=Image.fromarray(arr); bb=o.getbbox(); o.crop(bb).save(out); print(out,o.crop(bb).size)
