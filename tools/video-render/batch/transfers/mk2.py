# Higgsfield-edited photos -> cut-outs with face box. A = original photo (old club kit), B = Higgsfield kit edit
import os,sys,json,numpy as np,cv2
from PIL import Image
from rembg import remove,new_session
from players import PL
S=new_session('u2net')
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
def cut(src):
    im=Image.open(src).convert('RGB')
    if max(im.size)>1400:im.thumbnail((1400,1400))
    a=np.array(remove(im,session=S));ys,xs=np.where(a[...,3]>40);return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
def face(a):
    bg=np.full(a.shape[:2]+(3,),255,np.uint8);al=a[...,3:4]/255.0;rgb=(a[...,:3]*al+bg*(1-al)).astype(np.uint8)
    g=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY);fs=CASC.detectMultiScale(g,1.08,4,minSize=(max(40,a.shape[1]//14),)*2)
    if len(fs)==0:return None
    return [int(v) for v in max(fs,key=lambda f:f[2]*f[3])]
meta={}
srcs={}
for k in PL:
    srcs[k+'_A']=('hf/endrick_unused' if k=='endrick' else f'hf/{k}.jpg')
    srcs[k+'_B']=f'hfout/{k}.png'
srcs['endrick_A']='hfout/endrickA.png'
for key,src in srcs.items():
    if len(sys.argv)>1 and key.split('_')[0] not in sys.argv[1:]:continue
    a=cut(src);f=face(a)
    if f is None:print('NO FACE',key);f=[a.shape[1]//2-60,int(a.shape[0]*.08),120,120]
    x,y,w,h=f;bot=min(a.shape[0],int(y+h*6.2));a=a[:bot]
    Image.fromarray(a).save(f'out/{key}.png');meta[key]=dict(fx=x,fy=y,fw=w,fh=h,W=a.shape[1],H=a.shape[0]);print(key,f,a.shape,flush=True)
old=json.load(open('out/meta.json')) if os.path.exists('out/meta.json') else {}
old.update(meta);json.dump(old,open('out/meta.json','w'))
