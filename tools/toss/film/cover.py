# python3 cover.py <frame.jpg> <out.jpg> "LINE ONE" "LINE TWO" [zoom cx cy]
import sys,os;A=sys.argv[1:];D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D+'/../../../docs/marketing/last-to-win/drop');sys.argv=['draw.py','262'];import draw as Q,numpy as np
from PIL import Image,ImageEnhance
im=Image.open(A[0]).convert('RGB').resize((1080,1920));z,cx,cy=(float(q) for q in A[4:7]) if len(A)>4 else (1.35,540,820);w,h=1080/z,1920/z;x=min(max(0,cx-w/2),1080-w);y=min(max(330,cy-h/2),1920-h);im=im.crop((int(x),int(y),int(x+w),int(y+h))).resize((1080,1920),Image.LANCZOS);im=ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.12)).enhance(1.1).convert('RGBA')
def t(y,s,f,fill,bg=None):
    c_,m=Q.txt(s,f,fill,bg,pad=(36,6),stroke=0 if bg else 10);h,w=m.shape[:2];o=np.dstack([np.where(m>0,c_/np.maximum(m,1e-3),0)[...,::-1],m*255]).clip(0,255).astype(np.uint8);im.alpha_composite(Image.fromarray(o,'RGBA'),(540-w//2,int(y-h/2)))
fit=lambda s,m:next(q for q in range(m,40,-2) if Q.AN(q).getlength(s)<900)
t(400,A[2],Q.AN(fit(A[2],190)),(255,255,255,255));t(610,A[3],Q.AN(fit(A[3],130)),(16,18,34,255),(255,206,58,255))
sys.path.insert(0,Q.REPO+'/docs/marketing/statics');import kit2;kit2.brand_big(im,cx=540,y=1570,icon=60,size=34);im.convert('RGB').save(A[1],quality=95)
