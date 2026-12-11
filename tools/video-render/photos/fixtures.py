# Weekend fixtures photo (Knowitball house look: purple, green accent). Usage: python3 fixtures.py out.jpg
# Badges: ESPN team logos in BAD (git-ignored scratch dir); fonts: .recordings/fonts. Times are UK (GMT).
import sys,os,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))
BAD=os.environ.get('BADGES',R+'/.recordings/badges'); F=R+'/.recordings/fonts/'
BRAND=R+'/tools/video-render/batch/ucl/brand.png'
W,H=1080,1350
PL=('THIS WEEK','PREMIER LEAGUE','12 – 14 DECEMBER 2026',[
 ('SATURDAY 12 DEC',[('15:00','Liverpool',364,'Leeds',357,''),('15:00','Ipswich',373,'Newcastle',361,''),('15:00','Fulham',370,'Brentford',337,''),('17:30','Man City',382,'Chelsea',363,'','H')]),
 ('SUNDAY 13 DEC',[('14:00','Arsenal',359,'Bournemouth',349,''),('14:00','Brighton',331,'Everton',368,''),('14:00','Sunderland',366,'Forest',393,''),('16:30','Coventry',388,'Aston Villa',362,''),('19:00','Palace',384,'Man United',360,'','H')]),
 ('MONDAY 14 DEC',[('20:00','Hull',306,'Spurs',367,'')])])
WORLD=("THIS WEEKEND'S","BIGGEST GAMES",'AROUND THE WORLD · 12 – 13 DECEMBER',[
 ('SATURDAY 12 DEC',[('15:00','Liverpool',364,'Leeds',357,'PREMIER L.'),('16:15','PSG',160,'Paris FC',6851,'LIGUE 1','H'),('17:30','Man City',382,'Chelsea',363,'PREMIER L.','H'),('17:30','Málaga',99,'Barcelona',83,'LA LIGA')]),
 ('SUNDAY 13 DEC',[('11:30','Lazio',112,'Roma',104,'SERIE A'),('14:00','Arsenal',359,'Bournemouth',349,'PREMIER L.'),('16:30','Hoffenheim',7911,'Bayern',132,'BUNDESLIGA'),('19:00','Palace',384,'Man United',360,'PREMIER L.','H'),('19:45','Napoli',114,'AC Milan',103,'SERIE A'),('19:45','Lyon',167,'Marseille',176,'LIGUE 1'),('20:00','Real Madrid',86,'Osasuna',97,'LA LIGA')])])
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
def day(im,y,label,rows,pn,ph):
    dr=ImageDraw.Draw(im);dr.rounded_rectangle((60,y,1020,y+46),radius=23,fill=(31,169,113));dr.text((540,y+23),label,font=font(True,26),fill=(255,255,255),anchor='mm')
    y+=54
    for row in rows:
        t,hn,hi,an,ai,lg=row[:6];hero=len(row)>6;pitch=ph if hero else pn;h=pitch-10;c=y+h//2
        ov=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(ov)
        if hero: od.rounded_rectangle((60,y,1020,y+h),radius=24,fill=(255,214,90,40),outline=(255,214,90,230),width=4)
        else: od.rounded_rectangle((60,y,1020,y+h),radius=20,fill=(255,255,255,26),outline=(255,255,255,60),width=2)
        im.alpha_composite(ov);dr=ImageDraw.Draw(im)
        tw=150 if hero else 140
        dr.rounded_rectangle((72,y+8,72+tw,y+h-8),radius=14,fill=(10,4,28))
        tx=72+tw//2;tf=40 if hero else 28
        if lg:
            dr.text((tx,c-(12 if hero else 9)),t,font=font(True,tf),fill=(255,214,90),anchor='mm');dr.text((tx,c+(24 if hero else 17)),lg,font=font(True,17 if hero else 13),fill=(31,230,140),anchor='mm')
        else: dr.text((tx,c),t,font=font(True,tf+2),fill=(255,214,90),anchor='mm')
        dr.text((640,c),'v',font=font(False,34 if hero else 26),fill=(190,180,235),anchor='mm')
        nf=42 if hero else 33
        f=fit(dr,hn,(215 if hero else 225),nf);dr.text((460 if hero else 496,c),hn,font=f,fill=(255,255,255),anchor='rm')
        f=fit(dr,an,(205 if hero else 225),nf);dr.text((800 if hero else 784,c),an,font=f,fill=(255,255,255),anchor='lm')
        bs=(h-26) if hero else (h-14)
        b=badge(hi,bs);im.alpha_composite(b,((518 if hero else 543)-b.width//2,c-b.height//2))
        b=badge(ai,bs);im.alpha_composite(b,((742 if hero else 737)-b.width//2,c-b.height//2))
        y+=pitch
    return y
kind=sys.argv[2] if len(sys.argv)>2 else 'pl'
T1,T2,T3,DAYS=PL if kind=='pl' else WORLD
im=bg().convert('RGBA');dr=ImageDraw.Draw(im)
dr.text((540,74),T1,font=font(True,78),fill=(245,243,255),anchor='mm')
dr.text((540,152),T2,font=font(True,56 if kind=='pl' else 66),fill=(31,230,140),anchor='mm')
dr.text((540,206),T3,font=font(False,26),fill=(190,180,235),anchor='mm')
top=236;PH=118
allrows=[r for _,rs in DAYS for r in rs];nh=sum(1 for r in allrows if len(r)>6);nn=len(allrows)-nh
avail=(H-96)-top-len(DAYS)*54-(len(DAYS)-1)*6-nh*PH
PN=min(90,avail//nn);y=top
for lab,rows in DAYS: y=day(im,y,lab,rows,PN,PH)+6
br=Image.open(BRAND).convert('RGBA');s=60/br.height;br=br.resize((int(br.width*s),60),Image.LANCZOS)
im.alpha_composite(br,((W-br.width)//2,H-86))
ImageDraw.Draw(im).text((540,H-18),'UK times (GMT). Times can change.',font=font(False,18),fill=(150,140,200),anchor='mm')
im.convert('RGB').save(sys.argv[1] if len(sys.argv)>1 else 'fixtures.jpg',quality=92)
