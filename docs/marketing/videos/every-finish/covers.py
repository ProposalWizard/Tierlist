# Covers for Real Madrid every finish + Mbappé every season, in the Liverpool/Arsenal cover style (purple for Real Madrid week).
import numpy as np
from PIL import Image,ImageDraw,ImageFont
F='/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf';W,H=1080,1920;HERE='/tmp/claude-0/s/650697823598/vr/tools/video-render/batch'
def base():
    y,x=np.mgrid[0:H,0:W].astype(float);u=np.clip(y/H,0,1)
    b=np.stack([58*(1-u)+10*u,36*(1-u)+6*u,144*(1-u)+30*u],-1); st=(((x+y*.62)//120)%2==0)[...,None]
    return Image.fromarray(np.clip(b+st*np.stack([22*(1-u),18*(1-u),40*(1-u)],-1),0,255).astype('uint8')).convert('RGBA')
def make(out,l1,l2,l3,pic,face,s1,s2):
    im=base();d=ImageDraw.Draw(im)
    def T(t,yy,s,c):
        f=ImageFont.truetype(F,s)
        while d.textlength(t,font=f)>W-120: s-=4;f=ImageFont.truetype(F,s)
        d.text((W//2,yy),t,font=f,fill=c,anchor='mm')
    T(l1,300,170,(255,255,255));T(l2,470,200,(255,214,58));T(l3,640,200,(255,214,58))
    d.ellipse((W//2-300,1090-300,W//2+300,1090+300),fill=(255,255,255,240))
    c=Image.open(pic).convert('RGBA')
    if face:
        c=c.resize((580,580),Image.LANCZOS);m=Image.new('L',(580,580),0);ImageDraw.Draw(m).ellipse((0,0,579,579),fill=255);c.putalpha(Image.composite(c.getchannel('A'),m,m) if c.mode=='RGBA' else m)
        im.alpha_composite(c,(W//2-290,1090-290))
    else:
        c=c.crop(c.getchannel('A').getbbox());c.thumbnail((460,460),Image.LANCZOS);im.alpha_composite(c,(W//2-c.width//2,1090-c.height//2))
    d=ImageDraw.Draw(im);T(s1,1490,58,(255,255,255));T(s2,1565,66,(255,214,58))
    b=Image.open(HERE+'/ucl/brand.png').convert('RGBA');b=b.resize((int(b.width*100/b.height),100),Image.LANCZOS);im.alpha_composite(b,((W-b.width)//2,1650))
    im.convert('RGB').save(out,quality=93);print(out)
make('/home/user/Tierlist/.recordings/v58-real-madrid-every-finish/cover.jpg','REAL MADRID','EVERY','FINISH',HERE+'/realmadrid/espn.png',False,'LA LIGA','2001 – 2026')
make('/home/user/Tierlist/.recordings/v59-mbappe-every-season/cover.jpg','MBAPPÉ','EVERY','SEASON','/home/user/Tierlist/.recordings/last-to-win/assets/faces/kylian-mbappe.png',True,'LEAGUE GOALS','2015 – NOW')
