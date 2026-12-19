# Top-5 giants trophies thumbnail. python3 top5_thumb.py out.jpg
import sys,os
from PIL import Image,ImageDraw,ImageFont
import numpy as np
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../../../..');F=R+'/.recordings/fonts/Poppins-ExtraBold.ttf'
W,Hh=1080,1920
y=np.linspace(0,1,Hh)[:,None,None];top=np.array([38,26,120]);bot=np.array([86,70,170])
im=Image.fromarray((top*(1-y)+bot*y).repeat(W,1).astype('uint8')).convert('RGBA');d=ImageDraw.Draw(im)
def T(t,yy,s,c):d.text((W//2,yy),t,font=ImageFont.truetype(F,s),fill=c,anchor='mm')
T('MOST',250,230,(255,255,255));T('TROPHIES',470,150,(255,214,58));T('5 GIANTS',620,150,(255,214,58))
# trophies row: FA Cup, League Cup, Champions League
for i,k in enumerate(['bundesliga','cl','laliga']):
    t=Image.open(f'{H}/tdir5/{k}.png').convert('RGBA');t.thumbnail((300,520),Image.LANCZOS);im.alpha_composite(t,(180+i*300-t.width//2+60,760+(520-t.height)//2))
# six crests
for i,c in enumerate(['manunited','realmadrid','bayern','milan','psg']):
    b=Image.open(f'{H}/../transfers/v3/crests/{c}.png').convert('RGBA').resize((160,160),Image.LANCZOS);im.alpha_composite(b,((W-5*170+10)//2+i*170,1400))
bl=Image.open(R+'/tools/video-render/batch/ucl/brand.png').convert('RGBA');bl=bl.resize((int(bl.width*100/bl.height),100),Image.LANCZOS);im.alpha_composite(bl,((W-bl.width)//2,1680))
im.convert('RGB').resize((540,960),Image.LANCZOS).save(sys.argv[1],quality=90)
