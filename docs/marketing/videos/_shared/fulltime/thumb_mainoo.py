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

def row(im,y,xs,D,ps):
    for n,c,t,x,ring in(("tiel",(762,158,128),"TIELEMANS",xs[0],WH),("sant",(678,86,86),"SANTOS",xs[2],WH)):
        o=face(n,c[0],c[1],c[2],D,ring);sh=Image.new("L",(W,H),0);ImageDraw.Draw(sh).ellipse([x-o.width//2,y-o.height//2+6,x+o.width//2,y+o.height//2+8],fill=170);im.paste((0,0,0),(0,0),sh.filter(ImageFilter.GaussianBlur(10)).point(lambda v:int(v*.7)));im.paste(o,(x-o.width//2,y-o.height//2),o);pill(im,t,x,y+D//2+16,ps,WH,INK)
    pill(im,"CM",xs[1],y+8,104,INK,YEL)
V=[]
for a,px in((.32,-205),(.4,-205)):
    im=bg((255,255,255),(214,216,222),420,330);faint(im,"poch91",1.28,px,40,a);mai(im,430,270,30);row(im,550,(112,290,468),168,38)
    tx(im,"PROBLEM",1000,215,10,INK,w=440);tx(im,"SOLVED?",1000,405,10,WH,RED,w=410);V.append(im)
S=Image.new("RGB",(1300,560),(24,24,26))
for i,v in enumerate(V):v.save(f"mq{'AB'[i]}.jpg",quality=93);S.paste(v.resize((640,360)),(i%2*650,0));S.paste(v.resize((320,180)),(i*330,370))
S.save("mqs.jpg",quality=92)
