"""Leeds v Everton: Calvert-Lewin big, Barry faint and grey behind (Harry, 1 Jan 2027). Run in a folder with cut/p74.png, cut/p717.png and lee.jpg."""
import sys
K='/home/user/Tierlist/docs/marketing/videos/_shared/fulltime/'
s=open(K+'thumb_mainoo.py').read();exec(s[:s.index('RD=(222')])
def faint2(im,n,k,x,y,a,y0,y1):   # faint, and gone by y1: no shirt advert under the words
    c=Image.open(f"cut/{n}.png");c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS);g=ImageOps.grayscale(c.convert("RGB")).convert("RGB");g=ImageEnhance.Brightness(g).enhance(1.15)
    m=c.split()[3].point(lambda v:int(v*a));r=Image.new("L",(1,c.height));[r.putpixel((0,j),int(255*min(1,max(0,(y1-(j+y))/(y1-y0))))) for j in range(c.height)];from PIL import ImageChops
    im.paste(g,(x,y),ImageChops.multiply(m,r.resize(c.size)))
def lb(hh,x,top,bh,bx,by,a,tcx,w1,w2,y1=215):
    im=bg((255,255,255),(214,216,222),420,330);k=bh/347;faint2(im,"p717",k,int(bx-540*k),int(by-8*k),a,410,560)
    k=hh/234;man(im,"p74",k,int(x-664*k),int(top-42*k))
    f=lambda t,w,m:min(m,int(200*w/ImageDraw.Draw(im).textlength(t,font=ImageFont.truetype(F,200))))
    sa,sb=f("HE COST",w1,215),f("£0?",w2,250);tx(im,"HE COST",tcx,y1,sa,INK);tx(im,"£0?",tcx,y1+sa*.45+sb*.72,sb,WH,RED);return im
v=lb(470,285,55,340,655,90,.45,1038,420,370);v.save("lee-barry.jpg",quality=93)
o=Image.open("lee.jpg");S=Image.new("RGB",(1300,560),(24,24,26));S.paste(o.resize((640,360)),(0,0));S.paste(v.resize((640,360)),(650,0));S.paste(o.resize((300,169)),(0,375));S.paste(v.resize((300,169)),(650,375));S.save("lbs.jpg",quality=92)
