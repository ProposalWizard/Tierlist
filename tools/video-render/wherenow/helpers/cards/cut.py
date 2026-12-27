"""sharpen 4x and cut out: yp/cut/<name>.png"""
import cv2,sys,os,subprocess,numpy as np
from rembg import remove,new_session
import onnxruntime as ort
o=ort.SessionOptions();o.intra_op_num_threads=3
E=ort.InferenceSession('mu17/m/esr.onnx',o,providers=['CPUExecutionProvider']);n=E.get_inputs()[0].name;S=new_session('isnet-general-use');os.makedirs('yp/cut',exist_ok=True)
def up(im,al=None):                       # to about 1300 px: 2 passes not needed, one 4x pass in tiles
    im=im.astype(np.float32)/255;H,W=im.shape[:2];P=16;Z=96;p=np.pad(im,((P,P+Z),(P,P+Z),(0,0)),'reflect');out=np.zeros((H*4+400,W*4+400,3),np.float32)
    for y in range(0,H,Z):
        for x in range(0,W,Z):
            if al is not None and al[max(0,y-6):y+Z+6,max(0,x-6):x+Z+6].max()<8:continue
            r=E.run(None,{n:p[y:y+128,x:x+128].transpose(2,0,1)[None]})[0][0].transpose(1,2,0);out[y*4:y*4+Z*4,x*4:x*4+Z*4]=r[P*4:(P+Z)*4,P*4:(P+Z)*4]
    out=np.clip(out[:H*4,:W*4],0,1);lz=np.clip(cv2.resize(im,(W*4,H*4),interpolation=4),0,1);return ((out*.75+lz*.25)*255).astype(np.uint8)
import json
O=json.load(open('yp/pick.json'));KEYS=['kopa19','plyp25','plyp24','kopa18','plyp20','kopa19','plyp21','kopa21','plyp23','kopa22','plyp22','kopa23','plyp25','kopa24','plyp24','bar22','mun22','tot26','bay20','psg22','che23','bar20','int21','mil22','b0424','atm21','bvb19','lil21','pots19','pots20','pots21','pots22','pots23'];need=[1]
while need:
    need=[q for q in dict.fromkeys(q for k in KEYS for x in json.load(open('yp/pick.json')).get(k,[]) for q in x[2:]) if not os.path.exists('yp/cut/'+os.path.basename(q)[:-4]+'.png')]
    if not need:break
    f=need[0]
    q='yp/cut/'+os.path.basename(f)[:-4]+'.png'
    if os.path.exists(q):continue
    a=cv2.imread(f,-1)
    if a.shape[2]==4:al=a[...,3];rgb=(a[...,:3]*(al[...,None]/255.)+128*(1-al[...,None]/255.)).astype(np.uint8)
    else:rgb=a;al=np.array(remove(a[...,::-1].copy(),session=S,only_mask=True))
    if rgb.shape[1]>=450:big=rgb;A=al
    elif rgb.shape[1]>=300:big=cv2.resize(rgb,None,fx=4,fy=4,interpolation=4);big=cv2.addWeighted(big,1.6,cv2.GaussianBlur(big,(0,0),2.7),-.6,0);A=cv2.resize(al,(big.shape[1],big.shape[0]),interpolation=3)
    else:big=up(rgb[...,::-1],al)[...,::-1];A=cv2.resize(al,(big.shape[1],big.shape[0]),interpolation=3)
    cv2.imwrite('t_.png',np.dstack([big,A]));os.replace('t_.png',q);print(q,flush=True)
print('ALLDONE')
