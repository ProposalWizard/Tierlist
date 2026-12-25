"""Portraits that stop short: move the cut-out down so the shoulders meet the tile's bottom edge."""
import glob,numpy as np
from PIL import Image
for f in glob.glob('/home/user/Tierlist/.recordings/plscorers/w5/face/*.png'):
    a=Image.open(f);al=np.array(a)[...,3];r=np.where((al>200).sum(1)>90)[0].max();g=a.height-1-r
    if g>3:
        top=np.where((al>120).any(1))[0].min();z=min(1.18,(a.height-top*.5)/(r-top+1) if r>top else 1);b=a.crop((0,0,a.width,r-1));b=b.resize((int(b.width*z),int(b.height*z)),Image.LANCZOS);o=Image.new('RGBA',a.size);o.paste(b,((a.width-b.width)//2,a.height-b.height));o.save(f);print(f.split('/')[-1],g)
