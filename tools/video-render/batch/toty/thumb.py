"""thumb.py <pos> : house thumbnail (blue stripes, white outline) for a vote. python3 thumb.py st"""
import json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
R='/home/user/Tierlist/';C=R+'.recordings/toty26/';M=json.load(open(C+'cut26/meta.json'));W,H=1080,1920;F=lambda s:ImageFont.truetype(R+'.recordings/fonts/Poppins-ExtraBold.ttf',s)
# word, men: key, centre x, top y, face size (back row first)
T={'st':('STRIKER',[('ousmanedembele',250,640,150),('lionelmessi',830,668,172),('kylianmbappe',215,900,185),('erlinghaaland',865,900,185),('harrykane',540,800,215)]),
   'st-nominees':(('TEAM OF THE YEAR','YOUR 2026','STRIKER?'),[('raphinha',250,640,150),('lionelmessi',830,668,172),('erlinghaaland',215,900,185),('kylianmbappe',865,900,185),('harrykane',540,800,215)])}
word,men=T[sys.argv[1]]
if isinstance(word,str):word=('TEAM OF THE YEAR','PICK YOUR',word)
y,x=np.mgrid[0:H,0:W].astype(float);u=y/H;st=(((x+y*.62)//120)%2==0)[...,None];im=Image.fromarray(np.clip(np.stack([6+0*u,34*(1-u)+10,130*(1-u)+38],-1)+st*np.stack([4*(1-u),16*(1-u),46*(1-u)],-1),0,255).astype('uint8')).convert('RGBA')
g=Image.new('RGBA',(W,H));ImageDraw.Draw(g).ellipse((60,720,1020,1700),fill=(70,130,255,120));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(130)))
for k,cx,top,fs in men:
    f=M[k];a=Image.open(C+('mia/m.png' if k=='lionelmessi' else f'cut/{k}.webp')).convert('RGBA');a=a.crop(a.getbbox());s=fs/f['fh'];a=a.resize((int(a.width*s),int(a.height*s)),Image.LANCZOS)
    L=Image.new('RGBA',(W,H));L.paste(a,(int(cx-(f['fx']+f['fw']/2)*s),top));z=np.array(L);z[1745:]=0;L=Image.fromarray(z)
    e=L.getchannel('A').filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1));im.paste((255,255,255,255),(0,0),e);im.alpha_composite(L)
fade=np.zeros((H,W,4),np.uint8);fade[...,:3]=(6,14,46);fade[...,3]=(np.clip((np.arange(H)-1430)/255,0,1)*255).astype(np.uint8)[:,None];im.alpha_composite(Image.fromarray(fade))
d=ImageDraw.Draw(im)
def tx(t,yy,z,c):
    while d.textlength(t,font=F(z))>980:z-=2
    d.text((W//2+4,yy+7),t,font=F(z),fill=(0,0,0,130),anchor='mm');d.text((W//2,yy),t,font=F(z),fill=c,anchor='mm')
tx(word[0],165,124,(255,255,255));tx(word[1],312,158,(255,214,58));tx(word[2],462,158,(255,214,58))
b=Image.open(R+'tools/video-render/batch/ucl/brand.png').convert('RGBA');b=b.crop(b.getbbox());b=b.resize((int(b.width*78/b.height),78),Image.LANCZOS);im.alpha_composite(b,((W-b.width)//2,1802));im.convert('RGB').save(f'out/b-toty-{sys.argv[1]}.jpg',quality=94)
