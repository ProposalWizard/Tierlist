import sys;sys.path.insert(0,'.')
K='/home/user/Tierlist/docs/marketing/videos/_shared/fulltime/thumb_mk.py'
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance,ImageOps
exec(open(K).read().split("for n in(")[0]);INK=(16,16,18)
def faint(im,n,k,x,y,a=.30):
    c=Image.open(f"cut/{n}.png");c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS);g=ImageOps.grayscale(c.convert("RGB")).convert("RGB");g=ImageEnhance.Brightness(g).enhance(1.15);im.paste(g,(x,y),c.split()[3].point(lambda v:int(v*a)))
def face(n,cx,cy,r,D,ring):   # a round picture
    c=Image.open(f"cut/{n}.png");b=Image.new("RGB",c.size,(205,208,214));b.paste(c.convert("RGB"),(0,0),c.split()[3]);b=ImageEnhance.Brightness(b.crop((cx-r,cy-r,cx+r,cy+r)).resize((D,D),Image.LANCZOS)).enhance(1.12);m=Image.new("L",(D*4,D*4),0);ImageDraw.Draw(m).ellipse([0,0,D*4-1,D*4-1],fill=255);m=m.resize((D,D));o=Image.new("RGBA",(D+16,D+16));ImageDraw.Draw(o).ellipse([0,0,D+15,D+15],fill=ring);o.paste(b,(8,8),m);return o
def pill(im,t,cx,cy,s,fg,bgc):tx(im,t,cx,cy,s,fg,bgc)
def mai(im,H,cx,top):k=H/(246-26);man(im,"united0",k,int(cx-551*k),int(top-26*k))

RD=(222,26,38)
def cross(im,x,y,w,h):   # a hand-drawn red cross over a rejected position
    S=3;o=Image.new("RGBA",(im.width*S,im.height*S),(0,0,0,0));d=ImageDraw.Draw(o)
    for c,t in((WH,20),(RD,12)):
        for p,q in(((x-w,y+h),(x+w,y-h)),):
            d.line([p[0]*S,p[1]*S,q[0]*S,q[1]*S],fill=c,width=t*S)
            for e in(p,q):d.ellipse([e[0]*S-t*S/2,e[1]*S-t*S/2,e[0]*S+t*S/2,e[1]*S+t*S/2],fill=c)
    o=o.resize(im.size,Image.LANCZOS);im.paste(o.convert("RGB"),(0,0),o.split()[3])
def row(im,y,xs,mode):   # CDM and CAM crossed out, CM in the middle
    for t,x in(("CDM",xs[0]),("CAM",xs[2])):pill(im,t,x,y,80,(95,98,106),WH);cross(im,x,y,84,40)
    pill(im,"CM",xs[1],y,118 if mode else 104,INK,YEL)

V=[]
# head centre x, hair top, chin in the photo; head height and place on the thumbnail
for n,hx,top,chin,hh,X,Y,a,cfg in(("po11",650,40,300,320,630,110,.42,(600,(104,300,496),1)),("po11",650,40,300,320,630,110,.42,(560,(104,300,496),0))):
    im=bg((255,255,255),(214,216,222),420,330);k=hh/(chin-top);faint(im,n,k,int(X-hx*k),int(Y-top*k),a);mai(im,430,270,30);row(im,*cfg)
    tx(im,"PROBLEM",1010,215,10,INK,w=430);tx(im,"SOLVED?",1010,405,10,WH,RED,w=400);V.append(im)
S=Image.new("RGB",(1300,740),(24,24,26))
for i,v in enumerate(V):v.save(f"mr{i}.jpg",quality=93);S.paste(v.resize((640,360)),(i%2*650,i//2*370));S.paste(v.resize((200,112)),(650+i*210,400))
S.save("mrs.jpg",quality=92)
