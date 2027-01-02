# cover for THE DROP: python3 cover.py <seed>
import sys;sys.argv=[sys.argv[0],sys.argv[1],'--keep'];import draw as Q,numpy as np,cv2,random,math
from PIL import Image,ImageDraw,ImageFilter
V2=Q.V2;w=Q.world();c=Q.C.END-1400-Q.TOP;im=Image.fromarray(w[c:c+1920][...,::-1]).convert('RGBA');b=im.filter(ImageFilter.GaussianBlur(5));im=Image.blend(im,b,.8);d=ImageDraw.Draw(im)
d.rectangle([0,1470,1080,1920],fill=(12,4,8,255) if not V2 else (6,10,40,255));[d.polygon([(x,1440),(x+45,1440),(x-5,1490),(x-50,1490)],fill=(255,206,40,255)) for x in range(-100,1200,90)];d.text((540,1590),'CHAMPIONS LEAGUE' if V2 else 'CHAMPIONSHIP',font=Q.AN(120 if V2 else 150),fill=(255,214,96,255) if V2 else (255,80,80,255),anchor='mm')
rg=random.Random(4)
def put(n,x,y,s,a,streak=None):
    if streak:
        o=Image.new('RGBA',im.size);q=ImageDraw.Draw(o)
        for k in range(26,0,-1): u=k/26;r=s*.46*(1-u*.75);q.ellipse([x+streak*u*150-r,y-u*420-r,x+streak*u*150+r,y-u*420+r],fill=(*((70,150,255) if V2 else (255,46,60)),int(150*(1-u))))
        im.alpha_composite(o.filter(ImageFilter.GaussianBlur(6)))
    e=Q.badge(n,s).rotate(a,resample=Image.BICUBIC,expand=True);sh=Image.new('RGBA',im.size);sh.paste((0,0,0,170),(int(x-e.width/2+8),int(y-e.height/2+18)),e.getchannel('A'));im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)));im.alpha_composite(e,(int(x-e.width/2),int(y-e.height/2)))
for n,x,y,s,a in(('ARSENAL',170,770,120,-14),('LIVERPOOL',905,790,126,10),('NEWCASTLE',560,725,116,6),('EVERTON',330,850,112,-8),('MAN CITY',760,860,114,12),('VILLA',960,960,104,-9)) if V2 else (('ARSENAL' if not 'ARSENAL' in(Q.CM.get(Q.ORD[0]),Q.CM.get(Q.ORD[1])) else 'PALACE',170,770,120,-14),('LIVERPOOL',905,790,126,10),('CHELSEA',560,735,116,6),('SPURS',330,905,120,-8),('MAN CITY',760,925,118,12),('LEEDS',955,1010,104,-9),('VILLA',120,1010,104,8)): put(n,x,y,s,a)
(put('SPURS',205,1190,240,-10,1),put('CHELSEA',880,1190,240,10,-1),put('MAN UNITED',540,1290,300,5,.3)) if V2 else (put('PALACE' if not 'ARSENAL' in(Q.CM.get(Q.ORD[0]),Q.CM.get(Q.ORD[1])) else 'ARSENAL',330,1180,270,-10,1),put('MAN UNITED',730,1290,310,8,-1))
def t(y,s,f,fill,bg=None):
    p=Q.txt(s,f,fill,bg,pad=(36,2),stroke=0 if bg else 8);c_,m=p;h,wd=m.shape[:2];o=np.dstack([np.where(m>0,c_/np.maximum(m,1e-3),0)[...,::-1],m*255]).clip(0,255).astype(np.uint8);o=Image.fromarray(o,'RGBA');im.alpha_composite(o,(540-wd//2,int(y-h/2)))
(t(385,'ONE UCL SPOT LEFT',Q.AN(140),(255,255,255,255)),t(560,'WHO GETS IT?',Q.AN(140),(16,18,34,255),(255,212,70,255))) if V2 else (t(385,'FIRST TO THE BOTTOM',Q.AN(122),(255,255,255,255)),t(550,'GOES DOWN',Q.AN(150),(255,255,255,255),(214,24,40,255)))
sys.path.insert(0,Q.REPO+'/docs/marketing/statics');import kit2;kit2.brand_big(im,cx=540,y=1740,icon=64,size=36)
im.convert('RGB').save(Q.WK+'/cover.jpg',quality=95)
