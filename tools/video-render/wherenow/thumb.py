"""Thumbnail in the board's house look (striped background, white + yellow title, one picture, no answers). python3 thumb.py out.jpg  (run in the work folder)"""
import cv2,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
R='/home/user/Tierlist/';F=lambda s:ImageFont.truetype(R+'.recordings/fonts/Poppins-ExtraBold.ttf',s);W,H=1080,1920
y,x=np.mgrid[0:H,0:W].astype(float);u=y/H;st=(((x+y*.62)//120)%2==0)[...,None]
im=Image.fromarray(np.clip(np.stack([6+0*u,34*(1-u)+10,130*(1-u)+38],-1)+st*np.stack([4*(1-u),16*(1-u),46*(1-u)],-1),0,255).astype('uint8')).convert('RGBA')
# five men cut out of the photo, Kante half in his new kit
up=cv2.imread('up.png');new=cv2.imread('full/fen_real.png');rd=lambda k:cv2.imread(f'mask/{k}_all.png',0)
M=np.maximum.reduce([rd(k) for k in('ret','mun','fen','rma','che')]);h,w=M.shape
use=cv2.imread('ref/fen_use.png',0);cx=int(281*4);fen=np.maximum(rd('fen'),use)
pen=np.zeros((h,w),np.uint8);cv2.fillPoly(pen,[(np.array([(61.5,408),(148.5,405),(148.5,410),(144.5,412),(145,478),(149.5,484),(151,501),(146,502),(143.5,496),(108,517),(70,501),(66,505),(67.5,413),(61.5,413)])*4).astype(int)],255);M=np.maximum(M,pen);M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((15,15)))
img=up.copy();half=np.zeros((h,w),bool);half[:,cx:int(352*4)]=1;half&=(rd('fen')>0)|(use>0);img[half]=new[half]
M=np.maximum(M,np.where(half,use,0));M=cv2.erode(M,np.ones((3,3)));M=cv2.GaussianBlur(M,(0,0),1.2)
x0,x1,y0,y1=52,494,98,560;c=np.dstack([img[...,::-1],M])[y0*4:y1*4,x0*4:x1*4];s=1080/((x1-x0)*4)
q=np.array([(822,775),(925,775),(925,868),(900,846),(880,830),(858,818),(835,812)],float);q=np.stack([q[:,0]/s,(q[:,1]-(1745-int(c.shape[0]*s)))/s],1).astype(int);k=np.full(c.shape[:2],255,np.uint8);cv2.fillPoly(k,[q],0);c[...,3]=np.minimum(c[...,3],cv2.GaussianBlur(k,(0,0),1.5))   # the keeper's glove behind James
P=Image.fromarray(c).resize((1080,int(c.shape[0]*s)),Image.LANCZOS);Y0=1745-P.height;Z=lambda a,b:(int((a-x0)*4*s),int((b-y0)*4*s)+Y0)
g=Image.new('RGBA',(W,H));ImageDraw.Draw(g).ellipse((60,Y0+60,1020,Y0+1060),fill=(70,130,255,120));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(130)))
sh=Image.new('RGBA',(W,H));ImageDraw.Draw(sh).ellipse((40,1660,1040,1775),fill=(0,0,0,150));im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26)))
al=Image.new('L',(W,H));al.paste(P.getchannel('A'),(0,Y0));e=al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1));im.paste((255,255,255,255),(0,0),e);im.alpha_composite(P,(0,Y0))
# split line on Kante, only over his body
ln=Image.new('L',(W,H));a,b=Z(281,203),Z(281,436);ImageDraw.Draw(ln).line((a[0],a[1]+int(66*4*s),b[0],b[1]),fill=255,width=9);im.paste((255,255,255,255),(0,0),ln)
d=ImageDraw.Draw(im)
for px,py,r in((143,325,60),(219,216,52),(332,213,52),(397,290,60)):
    X,Y=Z(px,py);d.ellipse((X-r-7,Y-r-7,X+r+7,Y+r+7),fill='#111111');d.ellipse((X-r,Y-r,X+r,Y+r),fill='#ffd63a');d.text((X,Y+3),'?',font=F(int(r*1.55)),fill='#111111',anchor='mm')
def T(t,yy,z,c):d.text((W//2+4,yy+7),t,font=F(z),fill=(0,0,0,130),anchor='mm');d.text((W//2,yy),t,font=F(z),fill=c,anchor='mm')
T('CHELSEA 2021',165,124,(255,255,255));T('WHERE ARE',312,158,(255,214,58));T('THEY NOW?',462,158,(255,214,58))
b=Image.open(R+'tools/video-render/batch/ucl/brand.png').convert('RGBA');b=b.crop(b.getbbox());b=b.resize((int(b.width*78/b.height),78),Image.LANCZOS);im.alpha_composite(b,((W-b.width)//2,1802))
im.convert('RGB').save(sys.argv[1],quality=94)
