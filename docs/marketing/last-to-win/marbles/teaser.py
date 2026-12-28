# a feed picture that gets people ready for the race: python3 teaser.py "7PM TONIGHT"
import sys,os;D=os.path.dirname(os.path.abspath(__file__));WHEN=sys.argv[1];sys.path.insert(0,D+'/../drop');sys.argv=['draw.py','262'];import draw as Q,numpy as np
from PIL import Image,ImageEnhance
W=D+'/../../../../.recordings/last-to-win/marbles';im=Image.open(W+'/cover_raw.jpg').convert('RGB').crop((0,300,1080,1650));im=ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.12)).enhance(1.08).convert('RGBA')
def t(y,s,f,fill,bg=None,st=9):
    c_,m=Q.txt(s,f,fill,bg,pad=(36,4),stroke=0 if bg else st);h,w=m.shape[:2];o=np.dstack([np.where(m>0,c_/np.maximum(m,1e-3),0)[...,::-1],m*255]).clip(0,255).astype(np.uint8);im.alpha_composite(Image.fromarray(o,'RGBA'),(540-w//2,int(y-h/2)))
t(140,"WHO'S WINNING THIS?",Q.AN(122),(255,255,255,255));t(312,'PREMIER LEAGUE MARBLE RACE',Q.AN(74),(16,18,34,255),(255,206,58,255));t(1262,WHEN,Q.AN(88),(255,255,255,255),(214,24,40,255))
sys.path.insert(0,Q.REPO+'/docs/marketing/statics');import kit2;kit2.brand_big(im,cx=152,y=1290,icon=42,size=25);im.convert('RGB').save(W+'/marble race teaser.jpg',quality=95)
