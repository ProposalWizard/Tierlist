# Thumbnails: transfer rumours (11) and the two Champions League wins videos. python3 thumbs_new.py outdir  -> t-transfers.jpg, t-clwinsA.jpg, t-clwinsB.jpg (1080x1920, git-ignored out/)
import sys,os,json
from PIL import Image,ImageDraw,ImageFont
import numpy as np
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../../..');F=R+'/.recordings/fonts/Poppins-ExtraBold.ttf'
CR=H+'/transfers/v3/crests/';OUT=H+'/transfers/v3/out/';W,Hh=1080,1920
def base():
    y=np.linspace(0,1,Hh)[:,None,None];top=np.array([38,26,120]);bot=np.array([86,70,170])
    return Image.fromarray((top*(1-y)+bot*y).repeat(W,1).astype('uint8')).convert('RGBA')
def T(d,t,yy,s,c,x=W//2,a='mm'):
    f=ImageFont.truetype(F,s);d.text((x+4,yy+5),t,font=f,fill=(0,0,0,110),anchor=a);d.text((x,yy),t,font=f,fill=c,anchor=a)
def logo(im):
    bl=Image.open(H+'/ucl/brand.png').convert('RGBA');bl=bl.resize((int(bl.width*100/bl.height),100),Image.LANCZOS);im.alpha_composite(bl,((W-bl.width)//2,1710))
def crest(c,s):return Image.open(CR+c+'.png').convert('RGBA').resize((s,s),Image.LANCZOS)
def transfers(p):
    im=base();d=ImageDraw.Draw(im);T(d,'TRANSFER',220,175,(255,255,255));T(d,'RUMOURS',400,175,(255,214,58))
    pl=['simakan','nusa','quansah','richarlison'];w=470
    for i,k in enumerate(pl):
        c=Image.open(OUT+f'n_{k}_A.png').convert('RGBA');c.thumbnail((w,560),Image.LANCZOS)
        im.alpha_composite(c,(40+i*(W-80-w)//3,1040-c.height+(0 if i%2==0 else 40)))
    for i,c in enumerate(['manunited','arsenal','chelsea','everton']):
        im.alpha_composite(crest(c,150),(40+i*(W-80-150)//3,1110))
    d=ImageDraw.Draw(im);T(d,'WHO MOVES NEXT?',1380,92,(255,255,255));T(d,'11 PLAYERS  ·  PROBABILITY',1500,56,(255,214,58))
    logo(im);im.convert('RGB').save(p,quality=92)
def cl(p,title,sub,rows):
    im=base();d=ImageDraw.Draw(im);fs=170 if len(title[0])<9 else 118;T(d,title[0],250,fs,(255,255,255));T(d,title[1],420 if fs==170 else 390,fs,(255,214,58));T(d,sub,560,54,(255,255,255))
    n=len(rows);pitch=190 if n==5 else 165;y0=700
    for i,(c,tot,col) in enumerate(rows):
        y=y0+i*pitch;wd=int(250+(tot/rows[0][1])*430);rr=d.rounded_rectangle((90,y,90+wd,y+pitch-24),radius=36,fill=col)
        T(d,str(tot),y+(pitch-24)//2,92,(255,255,255),x=130,a='lm');cs=pitch-24;d.ellipse((90+wd-cs+10,y,90+wd+10,y+cs),fill=(255,255,255));im.alpha_composite(crest(c,cs-16),(90+wd-cs+18,y+8))
    # crown on the leader
    d=ImageDraw.Draw(im);cx=90+int(250+430)-30;d.polygon([(cx-50,y0+8),(cx-50,y0-50),(cx-25,y0-20),(cx,y0-70),(cx+25,y0-20),(cx+50,y0-50),(cx+50,y0+8)],fill=(255,214,58),outline=(22,17,10))
    logo(im);im.convert('RGB').save(p,quality=92)
if __name__=='__main__':
    o=sys.argv[1];os.makedirs(o,exist_ok=True);transfers(o+'/t-transfers.jpg')
    cl(o+'/t-clwinsA.jpg',('MOST CL','WINS'),'ALL-TIME  ·  1955 – 2026',[('realmadrid',321,(192,160,64)),('bayern',255,(211,17,44)),('barcelona',223,(165,0,68)),('manunited',165,(218,41,28)),('liverpool',161,(160,28,43))])
    cl(o+'/t-clwinsB.jpg',('MOST CL WINS','ENGLISH CLUBS'),'ALL-TIME  ·  1955 – 2026',[('manunited',165,(218,41,28)),('liverpool',161,(160,28,43)),('arsenal',129,(239,1,7)),('chelsea',109,(3,70,148)),('manchestercity',85,(91,163,214)),('tottenham',34,(58,74,140))])
