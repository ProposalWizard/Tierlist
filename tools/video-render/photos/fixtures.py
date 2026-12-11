# Fixtures photos, two looks: 'pl' (Premier League colours) and 'world' (globe look). Usage: python3 fixtures.py out.jpg
# Badges: ESPN team logos in BAD (git-ignored scratch dir); fonts: .recordings/fonts. Times are UK (GMT).
import sys,os,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))
BAD=os.environ.get('BADGES',R+'/.recordings/badges'); F=R+'/.recordings/fonts/'
BRAND=R+'/tools/video-render/batch/ucl/brand.png'
W,H=1080,1350
PL=('','PREMIER LEAGUE','12 – 14 DECEMBER 2026',[
 ('SATURDAY 12 DEC',[('15:00','Liverpool',364,'Leeds',357,''),('15:00','Ipswich',373,'Newcastle',361,''),('15:00','Fulham',370,'Brentford',337,''),('17:30','Man City',382,'Chelsea',363,'','H')]),
 ('SUNDAY 13 DEC',[('14:00','Arsenal',359,'Bournemouth',349,''),('14:00','Brighton',331,'Everton',368,''),('14:00','Sunderland',366,'Forest',393,''),('16:30','Coventry',388,'Aston Villa',362,''),('19:00','Palace',384,'Man United',360,'','H')]),
 ('MONDAY 14 DEC',[('20:00','Hull',306,'Spurs',367,'')])])
WORLD=("","BIGGEST GAMES",'AROUND THE WORLD · 12 – 13 DECEMBER',[
 ('SATURDAY 12 DEC',[('15:00','Liverpool',364,'Leeds',357,'PREM'),('16:15','PSG',160,'Paris FC',6851,'LIGUE 1','H'),('17:30','Man City',382,'Chelsea',363,'PREM','H'),('17:30','Málaga',99,'Barcelona',83,'LA LIGA')]),
 ('SUNDAY 13 DEC',[('11:30','Lazio',112,'Roma',104,'SERIE A'),('14:00','Arsenal',359,'Bournemouth',349,'PREM'),('16:30','Hoffenheim',7911,'Bayern',132,'BUNDESLIGA'),('19:00','Palace',384,'Man United',360,'PREM','H'),('19:45','Napoli',114,'AC Milan',103,'SERIE A'),('19:45','Lyon',167,'Marseille',176,'LIGUE 1'),('20:00','Real Madrid',86,'Osasuna',97,'LA LIGA')])])
PL2=('','PREMIER LEAGUE','19 – 21 DECEMBER 2026',[
 ('SATURDAY 19 DEC',[('12:30','Brentford',337,'Newcastle',361,''),('15:00','Bournemouth',349,'Coventry',388,''),('15:00','Leeds',357,'Fulham',370,''),('15:00','Man City',382,'Hull',306,''),('15:00','Forest',393,'Everton',368,''),('17:30','Liverpool',364,'Spurs',367,'','H')]),
 ('SUNDAY 20 DEC',[('14:00','Brighton',331,'Ipswich',373,''),('14:00','Sunderland',366,'Palace',384,''),('16:30','Arsenal',359,'Man United',360,'','H')]),
 ('MONDAY 21 DEC',[('20:00','Chelsea',363,'Aston Villa',362,'')])])
WORLD2=("","BIGGEST GAMES",'AROUND THE WORLD · 19 – 20 DECEMBER',[
 ('SATURDAY 19 DEC',[('14:30','RB Leipzig',11420,'Dortmund',124,'BUNDESLIGA'),('17:30','Liverpool',364,'Spurs',367,'PREM','H'),('19:45','Roma',104,'Juventus',111,'SERIE A','H'),('20:00','Barcelona',83,'Real Sociedad',89,'LA LIGA')]),
 ('SUNDAY 20 DEC',[('11:30','Fiorentina',109,'Bologna',107,'SERIE A'),('15:15','Celta',85,'Atlético',1068,'LA LIGA'),('16:30','Arsenal',359,'Man United',360,'PREM','H'),('17:00','AC Milan',103,'Como',2572,'SERIE A'),('19:45','Atalanta',105,'Napoli',114,'SERIE A'),('18:30','Schalke',133,'Gladbach',268,'BUNDESLIGA'),('20:00','Deportivo',90,'Real Madrid',86,'LA LIGA')])])
def font(b,s):return ImageFont.truetype(F+('Poppins-ExtraBold.ttf' if b else 'Poppins-Bold.ttf'),s)
TH={
 'pl':dict(top=(61,25,91),bot=(30,0,34),acc=(0,255,133),acc2=(233,0,82),hdr=(0,255,133),hdrtx=(40,0,60),row=(255,255,255,30),rowline=(255,255,255,70),pill=(255,255,255),pilltx=(56,0,60),tag=(233,0,82),hero=(0,255,133,235),herofill=(0,255,133,34),sub=(210,190,235),tit=(255,255,255)),
 'world':dict(top=(8,46,86),bot=(3,12,30),acc=(255,201,60),acc2=(62,224,255),hdr=(255,201,60),hdrtx=(10,25,50),row=(255,255,255,22),rowline=(120,200,255,80),pill=(6,16,38),pilltx=(255,201,60),tag=(62,224,255),hero=(255,201,60,240),herofill=(255,201,60,36),sub=(160,215,245),tit=(255,255,255))}
def bg(k):
    t=TH[k];y,x=np.mgrid[0:H,0:W].astype(float);d=np.hypot((x-W/2)/W,(y-H*.35)/H)
    c=np.array([t['top'],t['bot']],float);u=np.clip(d*1.5,0,1)[...,None]
    im=Image.fromarray((c[0]*(1-u)+c[1]*u).astype('uint8')).convert('RGBA')
    ov=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(ov)
    if k=='pl':
        for pts,col in [([(0,380),(W,60),(W,200),(0,560)],(0,255,133,34)),([(0,1100),(W,780),(W,900),(0,1230)],(233,0,82,40)),([(0,1250),(W,1000),(W,1060),(0,1320)],(0,255,133,26))]: od.polygon(pts,fill=col)
    else:
        cx,cy,R=540,760,980;lc=(120,200,255,34)
        for a in range(0,180,18):
            w=abs(R*np.cos(np.radians(a)));od.ellipse((cx-w,cy-R,cx+w,cy+R),outline=lc,width=2)
        for lat in range(-72,90,18):
            yy=cy+R*np.sin(np.radians(lat));w=R*np.cos(np.radians(lat));od.ellipse((cx-w,yy-w*.16,cx+w,yy+w*.16),outline=lc,width=2)
    im=Image.alpha_composite(im,ov);dr=ImageDraw.Draw(im);rnd=random.Random(5)
    for _ in range(70):
        a=rnd.randint(40,120);x0=rnd.randint(0,W);y0=rnd.randint(0,H);r=rnd.choice([1,1,2,3]);dr.ellipse((x0-r,y0-r,x0+r,y0+r),fill=(a+90,a+90,a+150,200))
    return im
def badge(i,size):
    b=Image.open(f'{BAD}/{i}.png').convert('RGBA');b=b.resize((size,size),Image.LANCZOS)
    a=np.array(b);m=a[...,3]>40;br=a[...,:3][m].mean() if m.any() else 255
    out=Image.new('RGBA',(size+30,size+30),(0,0,0,0))
    if br<125:
        h=Image.new('RGBA',out.size,(0,0,0,0));ImageDraw.Draw(h).ellipse((8,8,size+22,size+22),fill=(255,255,255,90));out=Image.alpha_composite(out,h.filter(ImageFilter.GaussianBlur(12)))
    out.alpha_composite(b,(15,15));return out
def fit(dr,t,mx,s,b=True):
    while dr.textlength(t,font=font(b,s))>mx and s>18:s-=1
    return font(b,s)
LG={'PREM':(61,25,91),'LA LIGA':(200,30,50),'SERIE A':(20,90,200),'BUNDESLIGA':(210,20,30),'LIGUE 1':(20,50,140)}
def day(im,t,y,label,rows,pn,ph):
    dr=ImageDraw.Draw(im);dr.rounded_rectangle((60,y,1020,y+46),radius=23,fill=t['hdr']);dr.text((540,y+23),label,font=font(True,26),fill=t['hdrtx'],anchor='mm')
    y+=54
    for row in rows:
        tm,hn,hi,an,ai,lg=row[:6];hero=len(row)>6;pitch=ph if hero else pn;h=pitch-10;c=y+h//2
        ov=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(ov)
        if hero: od.rounded_rectangle((60,y,1020,y+h),radius=22,fill=t['herofill'],outline=t['hero'],width=4)
        else: od.rounded_rectangle((60,y,1020,y+h),radius=20,fill=t['row'],outline=t['rowline'],width=2)
        im.alpha_composite(ov);dr=ImageDraw.Draw(im)
        if LAY=='mid':   # time in the middle, fully mirrored
            pw=128;px=540-pw//2;cx=540;hn_end=378;an_st=702;hb=424;ab=656;mx=290;nf=38 if hero else 35
        elif LAY=='shift':  # time left, whole row content centred on the page
            pw=110;px=72+58;cx=px+pw//2;vx=540+58;hn_end=400+58;an_st=680+58;hb=446+58;ab=634+58;mx=208;nf=35 if hero else 31
        else:
            pw=110;px=72;cx=127;vx=540;hn_end=400;an_st=680;hb=446;ab=634;mx=208;nf=35 if hero else 31
        dr.rounded_rectangle((px,y+7,px+pw,y+h-7),radius=13,fill=t['pill'])
        tf=(28 if hero else 25) if LAY!='mid' else (32 if hero else 29)
        if lg:
            dr.text((cx,c-(9 if hero else 8)),tm,font=font(True,tf),fill=t['pilltx'],anchor='mm');dr.text((cx,c+(19 if hero else 16)),lg,font=font(True,12),fill=t['tag'] if t is TH['world'] else t['acc2'],anchor='mm')
        else: dr.text((cx,c),tm,font=font(True,tf+2),fill=t['pilltx'],anchor='mm')
        if LAY!='mid': dr.text((vx,c),'v',font=font(False,30 if hero else 26),fill=t['sub'],anchor='mm')
        f=fit(dr,hn,mx,nf);dr.text((hn_end,c),hn,font=f,fill=(255,255,255),anchor='rm')
        f=fit(dr,an,mx,nf);dr.text((an_st,c),an,font=f,fill=(255,255,255),anchor='lm')
        bs=h-(18 if hero else 14)
        b=badge(hi,bs);im.alpha_composite(b,(hb-b.width//2,c-b.height//2))
        b=badge(ai,bs);im.alpha_composite(b,(ab-b.width//2,c-b.height//2))
        y+=pitch
    return y
kind=sys.argv[2] if len(sys.argv)>2 else 'pl'
LAY=sys.argv[3] if len(sys.argv)>3 else 'mid'
t=TH[kind];T1,T2,T3,DAYS=(PL2 if kind=='pl' else WORLD2) if os.environ.get('WEEK')=='2' else (PL if kind=='pl' else WORLD)
im=bg(kind);dr=ImageDraw.Draw(im)
dr.text((540,92),T2,font=font(True,96 if kind=='pl' else 100),fill=t['acc'],anchor='mm')
dr.text((540,172),T3,font=font(False,28),fill=t['sub'],anchor='mm')
top=212;PH=86
allrows=[r for _,rs in DAYS for r in rs];nh=sum(1 for r in allrows if len(r)>6);nn=len(allrows)-nh
avail=(H-96)-top-len(DAYS)*54-(len(DAYS)-1)*6-nh*PH
PN=min(90,avail//nn);y=top
for lab,rows in DAYS: y=day(im,t,y,lab,rows,PN,PH)+6
br=Image.open(BRAND).convert('RGBA');sc=60/br.height;br=br.resize((int(br.width*sc),60),Image.LANCZOS)
im.alpha_composite(br,((W-br.width)//2,H-84))
im.convert('RGB').save(sys.argv[1] if len(sys.argv)>1 else 'fixtures.jpg',quality=92)
