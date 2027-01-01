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
SAT,A=1.0,.72
def words(a,b,n,price=38):
    by=128;im=bg((255,255,255),(214,216,222),420,330);k=330/347;faint2(im,"p717",k,int(655-540*k),int(by-8*k),A,410,560);k2=470/234;man(im,"p74",k2,int(285-664*k2),int(55-42*k2))
    e=[(655+(px-655)*330/340,by+(py-90)*330/340) for px,py in((630,280),(706,284))];X(im,e,17,8);tag_(im,"BARRY",662,42,46);tx(im,"£27M",676,472,price,INK,YEL)
    f=lambda t,w,m:min(m,int(200*w/ImageDraw.Draw(im).textlength(t,font=ImageFont.truetype(F,200))))
    sa,sb=f(a,420,190),f(b,370,230);y=330-(sa*.45+sb*.72)/2-10;tx(im,a,1038,int(y),sa,INK);tx(im,b,1038,int(y+sa*.45+sb*.72),sb,WH,RED);im.save(f"lw{n}.jpg",quality=93);return im
L=[("HE COST","£0?"),("SWEET","REVENGE?"),("TOP SCORER","FOR FREE?"),("THEY CHOSE","BARRY?"),("11 GOALS","FOR £0?"),("EVERTON'S","MISTAKE?")]
S=Image.new("RGB",(1290,1330),(24,24,26))
for n,(a,b) in enumerate(L):
    v=words(a,b,n+1);x,y=n%2*650,n//2*440;S.paste(v.resize((640,360)),(x,y));d=ImageDraw.Draw(S);d.ellipse([x+8,y+308,x+52,y+352],fill=(255,214,60));d.text((x+30,y+330),str(n+1),font=ImageFont.truetype(F,32),fill=(16,16,18),anchor="mm")
P=Image.new("RGB",(960,370),(24,24,26))
for n in range(6):P.paste(Image.open(f"lw{n+1}.jpg").resize((310,174)),(n%3*322,n//3*186))
S=S.crop((0,0,1290,1240));S.save("lws.jpg",quality=92);P.save("lwp.jpg",quality=92)
