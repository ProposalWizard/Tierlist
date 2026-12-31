"""Rashford thumbnail round 3 (31 Dec): WRONG POSITION?, one huge front-on face on white. Photos: a.espncdn.com/photo/2026/1228/r1764915 (James Gill, Danehouse/Getty) and 1227/r1764620, in ph/; cut with thumb_cut.py into cut/."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance,ImageOps
F="/home/user/Tierlist/scripts/matchday/assets/Anton.ttf";W,H=1280,720;YEL=(255,214,40);RED=(216,20,32);WH=(255,)*3
def bg(a,b,cx,cy):
    g=Image.radial_gradient("L").resize((2200,1700));m=Image.new("L",(W,H),255);m.paste(g,(cx-1100,cy-850));return Image.composite(Image.new("RGB",(W,H),b),Image.new("RGB",(W,H),a),m)
def man(im,n,k,x,y,grey=False,br=1.12):   # k scale, x,y = where the photo's top-left goes
    c=Image.open(f"cut/{n}.png");c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS);a=c.split()[3];r=c.convert("RGB")
    if grey:r=ImageOps.grayscale(r).convert("RGB")
    r=ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(r).enhance(br)).enhance(1.05)).enhance(1.12);r=r.filter(ImageFilter.UnsharpMask(2,60,2))
    s=Image.new("L",(W,H),0);s.paste(a,(x+14,y+10));im.paste((0,0,0),(0,0),s.filter(ImageFilter.GaussianBlur(18)).point(lambda v:int(v*.6)))
    im.paste(r,(x,y),a)
def tx(im,t,cx,cy,size,fg=WH,box=None,sk=0,w=None):
    f=ImageFont.truetype(F,size);d=ImageDraw.Draw(im);b=d.textbbox((0,0),t,font=f)
    if w:size=int(size*w/(b[2]-b[0]));f=ImageFont.truetype(F,size);b=d.textbbox((0,0),t,font=f)
    tw,th=b[2]-b[0],b[3]-b[1];x,y=cx-tw/2,cy-th/2;p=size*.14
    if box:d.rectangle([x-p,y-p,x+tw+p,y+th+p],fill=box)
    d.text((x-b[0],y-b[1]),t,font=f,fill=fg,stroke_width=sk,stroke_fill=(0,0,0));return x,y,x+tw,y+th
def bb(n):
    print(n,Image.open(f"cut/{n}.png").size,Image.open(f"cut/{n}.png").split()[3].point(lambda v:255*(v>128)).getbbox())
for n in("r1764620","r1764915","r1765051_2","r1764711","nev14"):bb(n)
def head(im,n,fx,fy,fh,X,Y,HH,**k):  # face centre (fx,fy) and height fh in the photo go to X,Y with height HH
    s=HH/fh;man(im,n,s,int(X-fx*s),int(Y-fy*s),**k)
import random
O={}
def w(im,a,b,c1,bx,c2=WH):tx(im,a,965,215,200,c1,w=470);tx(im,b,965,410,200,c2,bx,w=430)
im=bg((235,30,40),(110,0,10),420,330);head(im,"r1764915",602,105,130,400,330,385);w(im,"WRONG","POSITION?",WH,YEL,(20,20,20));O["A"]=im
im=bg((255,255,255),(214,216,222),420,330);head(im,"r1764915",602,105,130,400,330,385);w(im,"WRONG","POSITION?",(16,16,18),RED);O["B"]=im
im=bg((255,255,255),(214,216,222),420,330);head(im,"r1764620",808,118,175,400,310,430);x0,y0,x1,y1=tx(im,"WINGER",965,200,170,(150,152,158),w=430);ImageDraw.Draw(im).line([(x0-25,y0+120),(x1+25,y0+50)],fill=RED,width=22);tx(im,"STRIKER",965,430,190,WH,RED,w=440);O["D"]=im
for k,v in O.items():v.save(f"{k}.png")
R=["0C71pS5FWEE","kpkp_nwJBQU","zDCse55g-xg","HpThVra_ems","9ERkAWff6Kg","_mpe66E_oM0"]
S=Image.new("RGB",(1300,1140),(15,15,15))
def y(v):return Image.open(f"t/{v}.jpg").convert("RGB").crop((0,45,480,315))
cells=[y(R[0]),O["B"],y(R[1]),y("5qsWKCOomaQ"),y(R[2]),O["A"],y(R[3]),O["D"],y(R[4])]
for i,c in enumerate(cells):S.paste(c.resize((420,236)),(i%3*434+6,i//3*248+6))
for i,k in enumerate("ABD"):S.paste(O[k].resize((420,236)),(i*434+6,790))
S.save("feed.jpg",quality=90)
