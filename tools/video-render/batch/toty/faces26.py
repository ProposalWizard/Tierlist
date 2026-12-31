"""faces26.py : (in .recordings/toty26) official cutouts cut/*.webp + mia/m.png -> cut26/<key>.png and meta.json with the face box"""
import cv2,json,glob,os,numpy as np
from PIL import Image
os.makedirs('cut26',exist_ok=True);M={}
for p in sorted(glob.glob('cut/*.webp'))+['mia/m.png']:
    k='lionelmessi' if p[:3]=='mia' else os.path.basename(p)[:-5];a=Image.open(p).convert('RGBA');a=a.crop(a.getbbox())
    b=Image.new('RGBA',a.size,'white');b.alpha_composite(a);g=np.array(b.convert('RGB'))[...,::-1].copy();q=600/max(g.shape[:2]);g=cv2.resize(g,None,fx=q,fy=q);y=cv2.FaceDetectorYN.create('../wn/yunet.onnx','',(g.shape[1],g.shape[0]),.6);f=y.detect(g)[1];best=None
    if f is not None:x,y0,w,h=[float(v)/q for v in max(f,key=lambda r:r[2]*r[3])[:4]];s=.95*h;best=[int(v) for v in(x+w/2-s/2,y0+.08*h,s,s)]
    if best is None:print('NO FACE',k);continue
    x,y,w,hh=best;a=a.crop((0,0,a.width,min(a.height,int(y+hh*4.2))));a.save(f'cut26/{k}.png');M[k]=dict(fx=x,fy=y,fw=w,fh=hh,W=a.width,H=a.height,top=0)
json.dump(M,open('cut26/meta.json','w'));print(len(M),{k:(v['fw'],v['fy']) for k,v in M.items()})
