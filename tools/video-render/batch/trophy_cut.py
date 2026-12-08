# python3 trophy_cut.py key url [key url ...] : download a generated trophy on white, flood-fill the white away, crop, save trophies/{key}.png
import sys,subprocess,numpy as np
from PIL import Image
from scipy import ndimage
def cut(src,dst):
    im=Image.open(src).convert('RGBA');a=np.array(im).astype(np.int16);rgb=a[...,:3]
    near=(rgb.min(axis=2)>236)
    lab,n=ndimage.label(near)
    edge=set(lab[0,:])|set(lab[-1,:])|set(lab[:,0])|set(lab[:,-1]);edge.discard(0)
    bg=np.isin(lab,list(edge))
    # soften: pixels next to the removed background fade a little
    d=ndimage.binary_dilation(bg,iterations=1)&~bg
    alpha=np.where(bg,0,255).astype(np.uint8);alpha[d]=150
    a[...,3]=alpha;out=Image.fromarray(a.astype(np.uint8),'RGBA')
    bb=out.getbbox();out=out.crop(bb) if bb else out
    pad=int(max(out.size)*.02);c=Image.new('RGBA',(out.width+2*pad,out.height+2*pad),(0,0,0,0));c.paste(out,(pad,pad));c.save(dst);return c.size
if __name__=='__main__':
    a=sys.argv[1:]
    for k,u in zip(a[::2],a[1::2]):
        raw=f'trophies/raw_{k}.png';subprocess.run(['curl','-sf','-m','60','-o',raw,u],check=True);print(k,cut(raw,f'trophies/{k}.png'))
