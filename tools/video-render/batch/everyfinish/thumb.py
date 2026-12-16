# Every-finish thumbnail for any club (Liverpool style, club colour from "hue" in clubs/<name>.json). python3 thumb.py <club> out.jpg
import sys,os,json,colorsys,numpy as np
from PIL import Image,ImageDraw,ImageFont
H0=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H0+'/../../../..');F=R+'/.recordings/fonts/Poppins-ExtraBold.ttf'
C=json.load(open(f'{H0}/clubs/{sys.argv[1]}.json'));W,H=1080,1920
r,g,b=[v*255 for v in colorsys.hsv_to_rgb(C['hue']/360,.95,.24)];r2,g2,b2=[v*255 for v in colorsys.hsv_to_rgb(C['hue']/360,.95,.035)]
y,x=np.mgrid[0:H,0:W].astype(float);u=np.clip(y/H,0,1)[...,None]
base=np.array([r,g,b])*(1-u)+np.array([r2,g2,b2])*u
st=(((x+y*.62)//120)%2==0)[...,None]
im=Image.fromarray(np.clip(base+st*(np.array([r,g,b])*.7*(1-u)),0,255).astype('uint8')).convert('RGBA')
d=ImageDraw.Draw(im)
def T(t,yy,s,c):f=ImageFont.truetype(F,s);d.text((W//2,yy),t,font=f,fill=c,anchor='mm')
T(C['name'],300,170 if len(C['name'])<=9 else 140,(255,255,255));T('EVERY',470,200,(255,214,58));T('FINISH',640,200,(255,214,58))
cp=f"{R}/.recordings/badges/{C['espn']}.png"
if not os.path.exists(cp):cp=f"{H0}/../badges/{sys.argv[1]}.png"
c=Image.open(cp).convert('RGBA');c.thumbnail((520,520),Image.LANCZOS)
d.ellipse((W//2-300,1090-300,W//2+300,1090+300),fill=(255,255,255,235));d=ImageDraw.Draw(im);im.alpha_composite(c,(W//2-c.width//2,1090-c.height//2))
ys=sorted(int(k) for k in C['positions']);T(C['league'].upper(),1490,58,(255,255,255));T(f'{ys[0]} – {ys[-1]}',1565,66,(255,214,58))
bl=Image.open(R+'/tools/video-render/batch/ucl/brand.png').convert('RGBA');bl=bl.resize((int(bl.width*100/bl.height),100),Image.LANCZOS);im.alpha_composite(bl,((W-bl.width)//2,1650))
im.convert('RGB').resize((540,960),Image.LANCZOS).save(sys.argv[2],quality=90)
