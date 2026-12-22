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
def tw(t,s):return ImageFont.truetype(F,s).getlength(t)
def name_block(n,maxw=940):
    # one line at 170 if it fits, else shrink to 120; if still too wide, two lines (split at the space nearest the middle) shrunk to fit
    for sz in(170,150,130,120):
        if tw(n,sz)<=maxw:return [(n,300,sz)]
    w=n.split(' ')
    if len(w)>1:
        best=min(range(1,len(w)),key=lambda i:abs(len(' '.join(w[:i]))-len(' '.join(w[i:]))));a,b=' '.join(w[:best]),' '.join(w[best:])
        sz=112
        while sz>60 and max(tw(a,sz),tw(b,sz))>maxw:sz-=4
        return [(a,160,sz),(b,285,sz)]
    sz=120
    while sz>50 and tw(n,sz)>maxw:sz-=4
    return [(n,300,sz)]
for t,yy,sz in name_block(C['name']):T(t,yy,sz,(255,255,255))
T('EVERY',500,200,(255,214,58));T('FINISH',670,200,(255,214,58))
cp=f"{R}/.recordings/badges/{C['espn']}.png"
if not os.path.exists(cp):cp=f"{H0}/../badges/{sys.argv[1]}.png"
c=Image.open(cp).convert('RGBA')
# cut away empty / white padding so every badge fills the same box, then scale to fit (no white circle: Mikey, 22 Dec 2026)
a=np.array(c);px=a[...,3]>40
if px.mean()>.97:px=~((a[...,:3]>245).all(axis=2))   # opaque picture: treat plain white as padding
ys_,xs_=np.where(px);c=c.crop((xs_.min(),ys_.min(),xs_.max()+1,ys_.max()+1))
BOX=600;k=min(BOX/c.width,BOX/c.height);c=c.resize((max(1,round(c.width*k)),max(1,round(c.height*k))),Image.LANCZOS)
lum=(np.array(c.convert('L'))[np.array(c)[...,3]>40]).mean()
if lum<95 or sys.argv[1] in ('tottenham',):   # dark badge on a dark picture (Tottenham): soft light glow behind it so it can be seen
    from PIL import ImageFilter
    big=Image.new('L',im.size,0);big.paste(c.split()[3].point(lambda v:255 if v>40 else 0),(W//2-c.width//2,1130-c.height//2))
    g=big.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(18)).point(lambda v:min(255,int(v*1.4)))
    gl=Image.new('RGBA',im.size,(255,255,255,0));gl.putalpha(g.point(lambda v:int(v*.92)));im.alpha_composite(gl)
sh=Image.new('RGBA',im.size,(0,0,0,0));sh.paste((0,0,0,110),(W//2-c.width//2+8,1130-c.height//2+14),c.split()[3]);im.alpha_composite(sh.filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(14)))
im.alpha_composite(c,(W//2-c.width//2,1130-c.height//2))
d=ImageDraw.Draw(im)
ys=sorted(int(k) for k in C['positions']);T(C['league'].upper(),1500,58,(255,255,255));T(f'{ys[0]} – {ys[-1]}',1575,66,(255,214,58))
bl=Image.open(R+'/tools/video-render/batch/ucl/brand.png').convert('RGBA');bl=bl.resize((int(bl.width*100/bl.height),100),Image.LANCZOS);im.alpha_composite(bl,((W-bl.width)//2,1650))
im.convert('RGB').resize((540,960),Image.LANCZOS).save(sys.argv[2],quality=90)
