# Harry-style Champions League blue background: deep blue, faint starball watermark, stars. python3 ucl/make_bg.py
import math,random,os
from PIL import Image,ImageDraw,ImageFilter
W,H=1080,1920
bg=Image.new('RGBA',(W,H));px=bg.load()
for y in range(H):
    for x in range(W):
        d=min(1,math.hypot(x-W/2,y-900)/1250)
        px[x,y]=(int(10+20*(1-d)),int(22+30*(1-d)),int(110+80*(1-d)),255)
ov=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(ov)
def star(cx,cy,R,rot=-90,inner=.4):
    return [(cx+(R if i%2==0 else R*inner)*math.cos(math.radians(rot+i*36)),cy+(R if i%2==0 else R*inner)*math.sin(math.radians(rot+i*36))) for i in range(10)]
cx,cy,R=540,940,520
d.ellipse((cx-R,cy-R,cx+R,cy+R),fill=(120,150,255,22),outline=(150,175,255,40),width=6)
d.polygon(star(cx,cy,230,-90,.42),fill=(140,165,255,34))
for i in range(5):
    a=math.radians(-90+72*i+36);d.polygon(star(cx+360*math.cos(a),cy+360*math.sin(a),150,-90+72*i+216,.42),fill=(140,165,255,28))
random.seed(11)
for i in range(46):
    x,y=random.randint(10,W-10),random.randint(10,H-10)
    if y<380 or (140<y<1560 and 90<x<990 and random.random()<.7): continue
    d.polygon(star(x,y,random.choice([6,8,10,12,16]),-90,.45),fill=(255,255,255,random.randint(110,230)))
for (x,y,s,r) in [(60,600,52,-18),(1010,560,56,12),(1010,1640,60,-8),(90,1500,48,16),(1000,800,34,0),(60,860,30,0)]:
    d.polygon(star(x,y,s,-90+r,.45),fill=(190,196,215,150))
Image.alpha_composite(bg,ov.filter(ImageFilter.GaussianBlur(.6))).convert('RGB').save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bg.png'))
