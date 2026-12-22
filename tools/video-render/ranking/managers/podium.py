from PIL import Image,ImageDraw,ImageFilter
import numpy as np
A='/home/user/Tierlist/docs/marketing/videos/r01-ballon-ranking-assets/'
p=Image.open(A+'podium_cut.png').convert('RGBA');a=np.array(p);a[:937,:]=0
b=np.array(p)
S=2;T=Image.new('L',(1153,2489),0);ImageDraw.Draw(T).polygon([(107,811),(672,811),(720,938),(53,938)],fill=255)
g=np.zeros_like(a);yy=np.linspace(0,1,127)[:,None];xx=np.linspace(-1,1,1153)[None]
v=(0.62+0.55*yy)*(1-0.35*np.abs(xx+0.32))
g[811:938,:,0]=np.clip(112*v+0,0,255);g[811:938,:,1]=np.clip(72*v,0,255);g[811:938,:,2]=np.clip(30*v,0,255);g[...,3]=np.array(T)
o=Image.fromarray(g);o.alpha_composite(Image.fromarray(a));d=ImageDraw.Draw(o);d.line([(107,811),(672,811)],fill=(205,150,60,255),width=4);d.line([(107,811),(53,938)],fill=(230,175,80,255),width=4);d.line([(672,811),(720,938)],fill=(230,175,80,255),width=4)
t=Image.open('/home/user/Tierlist/tools/video-render/batch/trophies/pl.png').convert('RGBA');t=t.crop(t.getbbox());k=880/t.height;t=t.resize((int(t.width*k),880),Image.LANCZOS)
sh=Image.new('RGBA',o.size,(0,0,0,0));ImageDraw.Draw(sh).ellipse([215,835,570,920],fill=(0,0,0,200));o.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))
o.alpha_composite(t,(393-t.width//2,8));o.save('podium_pl.png')
