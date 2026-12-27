# cover.py <episode> : the cover. A picture made for it (cover() in the episode), two short lines, the small logo. One look for the whole series. First: blender -b -P run.py -- <episode> cover=1
import sys,os,json,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(HERE+'/../..');W=os.environ.get('SHORTS3D',REPO+'/.recordings/shorts3d');E=json.load(open(f'{HERE}/episodes/{sys.argv[1]}.json'));WD=W+'/'+E['code'];sys.path.insert(0,REPO+'/docs/marketing/statics')
F=next(p for p in (REPO+'/.recordings/fonts/Poppins-ExtraBold.ttf',REPO+'/.recordings/fonts/Poppins-Black.ttf',REPO+'/.recordings/fonts/Poppins-Bold.ttf') if os.path.exists(p));im=Image.open(WD+'/cover_raw.jpg').convert('RGB');L1,L2=E['cover'];X=1080
def fit(t,w,m): 
    s=m
    while ImageFont.truetype(F,s).getlength(t)>w: s-=2
    return ImageFont.truetype(F,s),s
top=E.get('covery',318);f1,s1=fit(L1,900,168);f2,s2=fit(L2,840,168);ov=Image.new('RGBA',im.size);d=ImageDraw.Draw(ov);sh=Image.new('L',im.size);q=ImageDraw.Draw(sh);y1=top+s1*.5;q.text((X/2,y1+8),L1,150,font=f1,anchor='mm');w2=f2.getlength(L2);y2=y1+s1*.52+s2*.62+14;b=(X/2-w2/2-38,y2-s2*.58,X/2+w2/2+38,y2+s2*.58);q.rounded_rectangle((b[0],b[1]+10,b[2],b[3]+10),26,fill=120);im.paste(Image.new('RGB',im.size,(0,0,0)),(0,0),sh.filter(ImageFilter.GaussianBlur(14)))
d.text((X/2,y1),L1,(255,255,255,255),font=f1,anchor='mm');d.rounded_rectangle(b,26,fill=E.get('accent','#ffe14a'));d.text((X/2,y2+2),L2,E.get('accink','#0b1c33'),font=f2,anchor='mm')
for tx,cx_,cy_,sz_,co_ in E.get('covertags',[]): ft=ImageFont.truetype(F,sz_);w_=ft.getlength(tx)/2+24;d.rounded_rectangle((cx_-w_,cy_-sz_*.72,cx_+w_,cy_+sz_*.72),18,fill=co_);d.text((cx_,cy_+1),tx,'#0b142c',font=ft,anchor='mm')
import kit2;kit2.brand_big(ov,cx=X//2,y=1562,icon=54,size=31);im.paste(ov,(0,0),ov);o=f"{WD}/023 - {E['title'].replace('?','').replace(':','')} - COVER.jpg";im.save(o,quality=95);print(o,'title',round(y1-s1/2),'to',round(b[3]))
