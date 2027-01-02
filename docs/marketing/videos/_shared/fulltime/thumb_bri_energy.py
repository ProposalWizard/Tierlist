"""Brighton v United, Harry 2 Jan 2027: Pochettino big, Bruno faded behind with the red kit still showing, an energy bar gone from empty to overcharged. Run in a folder with cut/p802.png, p170.png (Bruno tired), p815.png (Bruno roaring)."""
import os
K=os.path.dirname(os.path.abspath(__file__))+'/'
s=open(K+'thumb_mainoo.py').read();exec(s[:s.index('RD=(222')])
from PIL import ImageChops,ImageFilter
GR=(28,190,84)
def fade(im,n,k,x,y,a,y0,y1,crop=None,sat=1.0):     # colour kept: the red kit is what says Man United
    c=Image.open(f"cut/{n}.png");c=c.crop(crop) if crop else c;c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS)
    g=ImageEnhance.Brightness(ImageEnhance.Color(c.convert("RGB")).enhance(sat)).enhance(1.08);r=Image.new("L",(1,c.height));[r.putpixel((0,j),int(255*min(1,max(0,(y1-(j+y))/(y1-y0))))) for j in range(c.height)]
    im.paste(g,(int(x),int(y)),ImageChops.multiply(c.split()[3].point(lambda v:int(v*a)),r.resize(c.size)))
def bolt(d,cx,cy,h,col,q):d.polygon([v for p in((.12,-.5),(-.34,.08),(-.03,.08),(-.12,.5),(.34,-.1),(.03,-.1)) for v in q(cx+p[0]*h,cy+p[1]*h)],fill=col)
def battery(im,x,y,w,h,f,col,glow=False):
    S=4;o=Image.new("RGBA",(im.width*S,im.height*S),(0,0,0,0));d=ImageDraw.Draw(o);q=lambda *v:[i*S for i in v]
    if glow:
        g=Image.new("L",im.size,0);ImageDraw.Draw(g).rounded_rectangle([x-8,y-8,x+w+8,y+h+8],radius=18,fill=190);im.paste(Image.new("RGB",im.size,(90,240,140)),(0,0),g.filter(ImageFilter.GaussianBlur(17)))
    d.rounded_rectangle(q(x+w-2,y+h*.28,x+w+h*.16,y+h*.72),radius=5*S,fill=INK+(255,));d.rounded_rectangle(q(x,y,x+w,y+h),radius=int(h*.2*S),fill=INK+(255,));b=h*.1;d.rounded_rectangle(q(x+b,y+b,x+w-b,y+h-b),radius=int(h*.12*S),fill=(250,250,250,255))
    i=b*1.9;d.rounded_rectangle(q(x+i,y+i,x+i+(w-2*i)*f,y+h-i),radius=int(h*.07*S),fill=col+(255,))
    if glow:bolt(d,x+w/2,y+h/2,h*1.5,INK+(255,),q);bolt(d,x+w/2,y+h/2,h*1.28,(255,214,36,255),q)
    o=o.resize(im.size,Image.LANCZOS);im.paste(o.convert("RGB"),(0,0),o.split()[3])
def arrow(im,x,y,w,h):d=ImageDraw.Draw(im);d.rectangle([x,y-h*.16,x+w*.55,y+h*.16],fill=INK);d.polygon([x+w*.5,y-h/2,x+w,y,x+w*.5,y+h/2],fill=INK)
fit=lambda w,mw,m:min(m,int(200*mw/ImageDraw.Draw(Image.new("RGB",(9,9))).textlength(w,font=ImageFont.truetype(F,200))))
def words(im,a,b,cx,y,wa,wb,ma=120,mb=200):
    sa,sb=fit(a,wa,ma),fit(b,wb,mb);tx(im,a,cx,y,sa,INK);tx(im,b,cx,int(y+sa*.5+sb*.74),sb,WH,RED)
def pair(im,cx,y):battery(im,cx-200,y,160,80,.14,(222,26,38));arrow(im,cx-20,y+40,42,46);battery(im,cx+36,y,165,80,1,GR,True)
def one(front,back,out,a="THEY COULDN'T",b="RUN?"):
    im=bg((255,255,255),(214,216,222),420,330)
    if back=="tired":fade(im,"p170",1.56,418,84,.66,470,680,(440,0,740,729))
    if back=="roar":fade(im,"p815",1.45,430,88,.62,470,690,(450,0,900,729))
    if back=="poch":fade(im,"p802",1.02,-40,70,.5,470,690,sat=.8)
    if front=="poch":k=455/310;man(im,"p802",k,int(268-735*k),int(62-85*k))
    if front=="roar":k=2.55;man(im,"p815",k,int(300-560*k),int(40-14*k))
    words(im,a,b,1030,150,410,330);pair(im,1030,455);im.save(out,quality=93);return im
if __name__=="__main__":
    V=[one("poch","tired","be0.jpg"),one("poch","roar","be1.jpg"),one("roar","poch","be2.jpg")]
    S=Image.new("RGB",(1300,920),(24,24,26))
    for i,v in enumerate(V):S.paste(v.resize((640,360)),(i%2*650,i//2*370));S.paste(v.resize((300,169)),(i*320,750))
    S.save("bes.jpg",quality=92)
