# cut.py <rawimage> <out_prefix> <fromHex> <toHex> : rembg cutout, crop, recolour main shirt colour -> from-kit and to-kit
import sys,numpy as np,cv2,colorsys
from PIL import Image
from rembg import remove,new_session
def hexrgb(h):h=h.lstrip('#');return tuple(int(h[i:i+2],16) for i in(0,2,4))
def cutout(src):
    im=Image.open(src).convert('RGB');out=remove(im,session=new_session('u2net'))
    a=np.array(out);al=a[...,3];ys,xs=np.where(al>40)
    return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
def head_bottom(a):
    bg=np.full(a.shape[:2]+(3,),255,np.uint8);al=a[...,3:4]/255.0;rgb=(a[...,:3]*al+bg*(1-al)).astype(np.uint8)
    g=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY);fs=CASC.detectMultiScale(g,1.1,4,minSize=(max(40,a.shape[1]//12),)*2)
    if len(fs)==0:
        H,W=a.shape[:2];return (0,int(H*.3),0,W)
    x,y,w,h=max(fs,key=lambda f:f[2]*f[3]);return (0,int(y+h*1.1),max(0,int(x-.3*w)),min(a.shape[1],int(x+1.3*w)))
def guard(mk,a):
    y0,y1,x0,x1=head_bottom(a);mk[:y1,x0:x1]=0;mk[:int(y1*.6)]=0;return mk
def recolour(a,target,mode='hue'):
    if mode=='white':return recolour_white(a,target)
    if mode=='red':pass
    if mode=='both':return recolour_white(recolour(a,target,'hue'),target)
    rgb=a[...,:3].astype(np.float32)/255;al=a[...,3]
    hsv=cv2.cvtColor((rgb*255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32)
    H,W=al.shape;hb=head_bottom(a)[1];torso=(slice(min(hb,int(H*.7)),int(H*.95)),slice(int(W*.3),int(W*.7)))
    m=(al[torso]>200)&(hsv[torso][...,1]>60)&(hsv[torso][...,2]>60)
    if m.sum()<200:  # white/grey/black kit: pick by lightness instead -> shift via luminance only
        return a
    hs=hsv[torso][...,0][m];hm=np.median(hs)
    if mode=='red':hm=0
    d=np.minimum(np.abs(hsv[...,0]-hm),180-np.abs(hsv[...,0]-hm))
    sm=np.median(hsv[torso][...,1][m])
    mk=((d<10)&(hsv[...,1]>max(60,sm*.6))&(hsv[...,2]>45)&(al>0)).astype(np.uint8);mk=guard(mk,a)
    mk=cv2.morphologyEx(mk,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n_,lab_,st_,_=cv2.connectedComponentsWithStats(mk)
    keep=np.zeros_like(mk)
    for i_ in range(1,n_):
        if st_[i_,4]>=0.02*mk.sum():keep[lab_==i_]=1
    mask=keep.astype(np.float32)
    mask=cv2.GaussianBlur(mask,(0,0),1.2)
    tr,tg,tb=[v/255 for v in hexrgb(target)];th,ts,tv=colorsys.rgb_to_hsv(tr,tg,tb)
    lum=hsv[...,2]/255.0;base=np.clip(lum/ max(np.percentile(lum[mask>.5],90),.2),0,1.1)
    ns=np.full_like(lum,ts*255);nh=np.full_like(lum,th*180);nv=np.clip(base*tv*255,0,255)
    new=np.stack([nh,ns,nv],-1).astype(np.uint8);new=cv2.cvtColor(new,cv2.COLOR_HSV2RGB).astype(np.float32)
    out=a.copy().astype(np.float32);mm=mask[...,None]
    out[...,:3]=out[...,:3]*(1-mm)+new*mm
    return out.clip(0,255).astype(np.uint8)
def recolour_white(a,target):
    rgb=a[...,:3];al=a[...,3];hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV).astype(np.float32)
    H,W=al.shape
    m=((hsv[...,1]<55)&(hsv[...,2]>80)&(al>200)).astype(np.uint8)
    # keep only the shirt zone: below the chin line (~38% down) and above the waist
    m=guard(m,a)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((31,31),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m);
    if n>1:
        k=1+np.argmax(st[1:,4]);m=(lab==k).astype(np.uint8)
    mask=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5)
    tr,tg,tb=[v/255 for v in hexrgb(target)];tgt=np.array([tr,tg,tb])*255
    lum=hsv[...,2]/255.0;f=np.clip(lum*1.05,0,1)[...,None]
    new=tgt*f
    out=a.copy().astype(np.float32);mm=mask[...,None];out[...,:3]=out[...,:3]*(1-mm)+new*mm
    return out.clip(0,255).astype(np.uint8)
if __name__=='__main__':
    src,pre,fc,tc=sys.argv[1:5]
    a=cutout(src);Image.fromarray(a).save(pre+'_cut.png')
    Image.fromarray(recolour(a,fc)).save(pre+'_A.png');Image.fromarray(recolour(a,tc)).save(pre+'_B.png')
