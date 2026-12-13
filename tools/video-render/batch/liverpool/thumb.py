# Thumbnail in the Man United / Dortmund preview style (no results shown). python3 batch/arsenal/thumb.py out.jpg
import sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../..'));F=R+'/.recordings/fonts/Poppins-ExtraBold.ttf'
W,H=1080,1920
y,x=np.mgrid[0:H,0:W].astype(float);u=np.clip(y/H,0,1)
base=np.stack([60*(1-u)+8*u,4*(1-u),4*(1-u)],-1)
st=(((x+y*.62)//120)%2==0)[...,None]
im=Image.fromarray(np.clip(base+st*np.stack([42*(1-u),6*(1-u),6*(1-u)],-1),0,255).astype('uint8')).convert('RGBA')
d=ImageDraw.Draw(im)
def T(t,yy,s,c):f=ImageFont.truetype(F,s);d.text((W//2,yy),t,font=f,fill=c,anchor='mm')
T('LIVERPOOL',300,170,(255,255,255));T('EVERY',470,200,(255,214,58));T('FINISH',640,200,(255,214,58))
c=Image.open(R+'/.recordings/badges/364.png').convert('RGBA').resize((520,520),Image.LANCZOS);d.ellipse((W//2-300,1090-300,W//2+300,1090+300),fill=(255,255,255,235));d=ImageDraw.Draw(im);im.alpha_composite(c,(W//2-260,830))
T('PREMIER LEAGUE',1490,58,(255,255,255));T('2001 – 2026',1565,66,(255,214,58))
b=Image.open(R+'/tools/video-render/batch/ucl/brand.png').convert('RGBA');b=b.resize((int(b.width*100/b.height),100),Image.LANCZOS);im.alpha_composite(b,((W-b.width)//2,1650))
im.convert('RGB').resize((540,960),Image.LANCZOS).save(sys.argv[1],quality=90)
