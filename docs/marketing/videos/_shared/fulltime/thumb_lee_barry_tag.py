"""Leeds v Everton, Harry's version (1 Jan 2027): Barry behind with some Everton blue, crosses over his eyes, a Pro Clubs-style name tag, a small price. Run beside mklb.py (= thumb_lee_barry.py) and mklb3.py (= thumb_lee_barry_x.py)."""
import sys;sys.argv=["x"]
s=open('mklb3.py').read();exec(s[:s.index('E=[tuple')])
from PIL import ImageChops
def faint2(im,n,k,x,y,a,y0,y1,sat=.75):
    c=Image.open(f"cut/{n}.png");c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS);g=ImageEnhance.Brightness(ImageEnhance.Color(c.convert("RGB")).enhance(SAT)).enhance(1.12)
    m=c.split()[3].point(lambda v:int(v*a));r=Image.new("L",(1,c.height));[r.putpixel((0,j),int(255*min(1,max(0,(y1-(j+y))/(y1-y0))))) for j in range(c.height)]
    im.paste(g,(x,y),ImageChops.multiply(m,r.resize(c.size)))
def tag_(im,t,cx,y,s):   # the name over a player in Pro Clubs: dark bar, blue edge, arrow under it
    S=4;f=ImageFont.truetype(F,s*S);d0=ImageDraw.Draw(im);w=d0.textlength(t,font=f)/S;h=s*1.25;W_=w+s*1.1;o=Image.new("RGBA",(im.width*S,im.height*S),(0,0,0,0));d=ImageDraw.Draw(o);q=lambda *v:[i*S for i in v];x0=cx-W_/2
    d.rounded_rectangle(q(x0,y,x0+W_,y+h),radius=7*S,fill=(14,20,38,240));d.rounded_rectangle(q(x0,y,x0+12,y+h),radius=5*S,fill=(20,80,220,255));d.polygon(q(cx-15,y+h+5,cx+15,y+h+5,cx,y+h+23),fill=(20,80,220,255));d.text(((cx+5)*S,(y+h/2)*S),t,font=f,fill=(255,255,255,255),anchor="mm")
    o=o.resize(im.size,Image.LANCZOS);im.paste(o.convert("RGB"),(0,0),o.split()[3])
V=[]
for SAT,a in((.8,.55),(1.0,.72)):
    by=128;v=lb(470,285,55,330,655,by,a,1038,420,370);k0,k=340/347,330/347
    e=[(655+(px-655)*k/k0,by+(py-90)*k/k0) for px,py in((630,280),(706,284))];X(v,e,17,8);tag_(v,"BARRY",662,42,46);tx(v,"£27M",678,478,54,INK,YEL);V.append(v)
S=Image.new("RGB",(1300,560),(24,24,26))
for i,v in enumerate(V):v.save(f"lee-barry-tag{i}.jpg",quality=93);S.paste(v.resize((640,360)),(i*650,0));S.paste(v.resize((300,169)),(i*650,375))
S.save("lbs4.jpg",quality=92)
