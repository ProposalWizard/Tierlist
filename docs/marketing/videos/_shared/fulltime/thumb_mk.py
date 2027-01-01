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
O={}
im=bg((235,30,40),(110,0,10),420,330);head(im,"r1764915",602,105,130,400,300,430);tx(im,"WRONG",965,215,200,w=470);tx(im,"POSITION?",965,405,200,(20,20,20),YEL,w=430);O["A"]=im
im=bg((255,255,255),(214,216,222),420,330);head(im,"r1764915",602,105,130,400,300,430);tx(im,"WRONG",965,215,200,(16,16,18),w=470);tx(im,"POSITION?",965,405,200,WH,RED,w=430);O["B"]=im
im=bg((70,150,75),(14,60,28),700,330);head(im,"nev14",380,400,520,250,300,430,grey=True);head(im,"r1764620",808,118,120,650,300,400);tx(im,"GET",1060,150,190,w=230);tx(im,"HIM",1060,340,190,w=230);tx(im,"OUT",1060,520,190,WH,RED,w=215);O["C"]=im
im=bg((255,255,255),(214,216,222),420,330);head(im,"r1764620",808,118,120,400,290,400);x0,y0,x1,y1=tx(im,"WINGER",985,200,170,(150,152,158),w=400);ImageDraw.Draw(im).line([(x0-25,y0+105),(x1+25,y0+45)],fill=RED,width=20);tx(im,"STRIKER",985,425,190,WH,RED,w=440);O["D"]=im
for k,v in O.items():v.save(f"{k}.png")
S=Image.new("RGB",(1300,740+190),(24,24,26))
for i,(k,v) in enumerate(O.items()):S.paste(v.resize((640,360)),(i%2*650,i//2*370));S.paste(v.resize((246,138)),(i*260+10,765))
S.save("opts.jpg",quality=90)
