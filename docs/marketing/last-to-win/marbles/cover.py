# the marble race cover: python3 cover.py (first: scene.py -- <seed> photo=c, copied to cover_raw.jpg)
import sys,os;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D+'/../drop');DOWN='down' in sys.argv;sys.argv=['draw.py','262'];import draw as Q,numpy as np
from PIL import Image,ImageEnhance
W=D+'/../../../../.recordings/last-to-win/marbles';im=Image.open(W+('/frames_27/cover_raw.jpg' if DOWN else '/cover_raw.jpg')).convert('RGB');im=ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.12)).enhance(1.08).convert('RGBA')
def t(y,s,f,fill,bg=None,st=9):
    c_,m=Q.txt(s,f,fill,bg,pad=(36,4),stroke=0 if bg else st);h,w=m.shape[:2];o=np.dstack([np.where(m>0,c_/np.maximum(m,1e-3),0)[...,::-1],m*255]).clip(0,255).astype(np.uint8);im.alpha_composite(Image.fromarray(o,'RGBA'),(540-w//2,int(y-h/2)))
t(385,'MARBLE RACE',Q.AN(176),(255,255,255,255));t(590,'WHO GETS RELEGATED?' if DOWN else 'WHO WINS THE LEAGUE?',Q.AN(98),(255,255,255,255) if DOWN else (16,18,34,255),(214,24,40,255) if DOWN else (255,206,58,255));t(1600,'FIRST ONE TO FINISH GETS RELEGATED' if DOWN else 'IT GOES TO A PHOTO FINISH',Q.AN(56 if DOWN else 64),(16,18,34,255) if DOWN else (255,255,255,255),(255,206,58,255) if DOWN else (214,24,40,255))
sys.path.insert(0,Q.REPO+'/docs/marketing/statics');import kit2;kit2.brand_big(im,cx=540,y=1710,icon=60,size=34);im.convert('RGB').save(W+('/cover_down.jpg' if DOWN else '/cover_v2.jpg'),quality=95)
