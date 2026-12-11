# Weekend fixtures photo (Knowitball house look: purple, green accent). Usage: python3 fixtures.py out.jpg
# Badges: ESPN team logos in BAD (git-ignored scratch dir); fonts: .recordings/fonts. Times are UK (GMT).
import sys,os,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))
BAD=os.environ.get('BADGES',R+'/.recordings/badges'); F=R+'/.recordings/fonts/'
BRAND=R+'/tools/video-render/batch/ucl/brand.png'
W,H=1080,1350
SAT=[('15:00','Liverpool',364,'Leeds',357),('15:00','Ipswich',373,'Newcastle',361),('15:00','Fulham',370,'Brentford',337),('17:30','Man City',382,'Chelsea',363)]
SUN=[('14:00','Arsenal',359,'Bournemouth',349),('14:00','Brighton',331,'Everton',368),('14:00','Sunderland',366,'Forest',393),('16:30','Coventry',388,'Aston Villa',362),('19:00','Palace',384,'Man United',360)]
def font(b,s):return ImageFont.truetype(F+('Poppins-ExtraBold.ttf' if b else 'Poppins-Bold.ttf'),s)
def bg():
    y,x=np.mgrid[0:H,0:W].astype(float);d=np.hypot((x-W/2)/W,(y-H*.38)/H)
    c=np.array([[36,14,76],[10,4,28]],float);t=np.clip(d*1.5,0,1)[...,None]
    im=Image.fromarray((c[0]*(1-t)+c[1]*t).astype('uint8'));dr=ImageDraw.Draw(im);rnd=random.Random(5)
    for _ in range(90):
        a=rnd.randint(30,110);x0=rnd.randint(0,W);y0=rnd.randint(0,H);r=rnd.choice([1,1,2,3]);dr.ellipse((x0-r,y0-r,x0+r,y0+r),fill=(a+90,a+70,a+160))
    return im
def badge(i,size):
    b=Image.open(f'{BAD}/{i}.png').convert('RGBA');b=b.resize((size,size),Image.LANCZOS)
    a=np.array(b);m=a[...,3]>40;br=a[...,:3][m].mean() if m.any() else 255
    out=Image.new('RGBA',(size+30,size+30),(0,0,0,0))
    if br<125:
        h=Image.new('RGBA',out.size,(0,0,0,0));ImageDraw.Draw(h).ellipse((8,8,size+22,size+22),fill=(255,255,255,80));out=Image.alpha_composite(out,h.filter(ImageFilter.GaussianBlur(12)))
    out.alpha_composite(b,(15,15));return out
def fit(dr,t,mx,s,b=True):
    while dr.textlength(t,font=font(b,s))>mx and s>18:s-=1
    return font(b,s)
def day(im,dr,y,label,rows):
    dr.rounded_rectangle((60,y,1020,y+54),radius=27,fill=(31,169,113));dr.text((540,y+27),label,font=font(True,30),fill=(255,255,255),anchor='mm')
    y+=66
    for t,hn,hi,an,ai in rows:
        ov=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(ov);od.rounded_rectangle((60,y,1020,y+80),radius=22,fill=(255,255,255,26),outline=(255,255,255,60),width=2);im.alpha_composite(ov)
        dr=ImageDraw.Draw(im)
        dr.rounded_rectangle((76,y+14,206,y+66),radius=16,fill=(10,4,28));dr.text((141,y+40),t,font=font(True,30),fill=(255,214,90),anchor='mm')
        dr.text((628,y+40),'v',font=font(False,28),fill=(190,180,235),anchor='mm')
        f=fit(dr,hn,235,34);dr.text((486,y+40),hn,font=f,fill=(255,255,255),anchor='rm')
        f=fit(dr,an,235,34);dr.text((770,y+40),an,font=f,fill=(255,255,255),anchor='lm')
        b=badge(hi,70);im.alpha_composite(b,(530-b.width//2+3,y+40-b.height//2))
        b=badge(ai,70);im.alpha_composite(b,(725-b.width//2-3,y+40-b.height//2))
        dr=ImageDraw.Draw(im);y+=90
    return y
im=bg().convert('RGBA');dr=ImageDraw.Draw(im)
dr.text((540,92),'THIS WEEKEND',font=font(True,92),fill=(245,243,255),anchor='mm')
dr.text((540,182),'PREMIER LEAGUE',font=font(True,64),fill=(31,230,140),anchor='mm')
dr.text((540,240),'12 – 13 DECEMBER 2026',font=font(False,30),fill=(190,180,235),anchor='mm')
y=day(im,dr,272,'SATURDAY 12 DEC',SAT);y=day(im,dr,y+4,'SUNDAY 13 DEC',SUN)
br=Image.open(BRAND).convert('RGBA');s=60/br.height;br=br.resize((int(br.width*s),60),Image.LANCZOS)
im.alpha_composite(br,((W-br.width)//2,H-88))
ImageDraw.Draw(im).text((540,H-20),'UK times (GMT). Times can change.',font=font(False,18),fill=(150,140,200),anchor='mm')
im.convert('RGB').save(sys.argv[1] if len(sys.argv)>1 else 'fixtures.jpg',quality=92)
