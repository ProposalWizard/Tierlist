# Board thumbnail: purple look, ring with the 20 Premier League badges, no result shown. python3 thumb.py out.jpg
import sys,os,math,random,numpy as np
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../..'));F=R+'/.recordings/fonts/Poppins-ExtraBold.ttf'
W,H=1080,1920;CX,CY,RR=540,1060,440
y,x=np.mgrid[0:H,0:W].astype(float);r=np.clip(np.sqrt(((x-CX)/820)**2+((y-CY+80)/1150)**2),0,1)[...,None]**1.2
im=Image.fromarray(np.clip(np.array([85,20,125])*(1-r)+np.array([10,2,22])*r,0,255).astype('uint8')).convert('RGBA');d=ImageDraw.Draw(im)
def T(t,yy,s,c):d.text((W//2,yy),t,font=ImageFont.truetype(F,s),fill=c,anchor='mm')
T('THE LAST TO STAY',230,96,(255,255,255));T('GETS RELEGATED',350,110,(255,70,120))
d.arc([CX-RR,CY-RR,CX+RR,CY+RR],40,330,fill=(255,255,255),width=14)
ids=[359,349,364,357,384,337,306,331,368,361,393,373,382,367,362,363,370,366,360,388];rng=random.Random(4);pts=[]
while len(pts)<20:
    px,py=rng.uniform(-340,340),rng.uniform(-340,340)
    if math.hypot(px,py)<345 and all(math.hypot(px-a,py-b)>118 for a,b in pts):pts.append((px,py))
for i,(px,py) in zip(ids,pts):
    b=Image.open(f'{R}/.recordings/v58/badges/{i}.png').convert('RGBA');b=b.crop(b.getchannel('A').getbbox());s=112/max(b.size);b=b.resize((round(b.width*s),round(b.height*s)),Image.LANCZOS)
    im.alpha_composite(b,(int(CX+px-b.width/2),int(CY+py-b.height/2)))
T('20 CLUBS. ONE RING.',1640,64,(255,255,255))
br=Image.open(R+'/tools/video-render/batch/ucl/brand.png').convert('RGBA');br=br.resize((int(br.width*100/br.height),100),Image.LANCZOS);im.alpha_composite(br,((W-br.width)//2,1720))
im.convert('RGB').resize((540,960),Image.LANCZOS).save(sys.argv[1],quality=90)
