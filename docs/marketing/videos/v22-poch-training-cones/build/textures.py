# Makes the pitch, ad-board and shirt-back textures (PIL). Run with system python3.
import os,json
from PIL import Image,ImageDraw,ImageFont
D=os.path.dirname(os.path.abspath(__file__)); T=D+"/tex"; os.makedirs(T,exist_ok=True)
A=D+"/assets/"
# Pitch: 120 x 80 m area, 30 px/m
S=30; W,H=120*S,80*S
im=Image.new("RGB",(W,H),(58,160,62)); d=ImageDraw.Draw(im)
for i in range(0,120,6):
    if (i//6)%2==0: d.rectangle([i*S,0,(i+6)*S,H],fill=(66,174,70))
def P(x,y): return (int((x+60)*S),int((40-y)*S))
lw=4; c=(246,246,240)
def line(a,b): d.line([P(*a),P(*b)],fill=c,width=lw)
def rect(x0,y0,x1,y1):
    line((x0,y0),(x1,y0));line((x1,y0),(x1,y1));line((x1,y1),(x0,y1));line((x0,y1),(x0,y0))
rect(-52.5,-34,52.5,34); line((0,-34),(0,34))
def circ(x,y,r,a0=0,a1=360):
    x0,y0=P(x-r,y+r);x1,y1=P(x+r,y-r); d.arc([x0,y0,x1,y1],a0,a1,fill=c,width=lw)
circ(0,0,9.15); d.ellipse([*P(-0.3,0.3),*P(0.3,-0.3)],fill=c)
for s in (-1,1):
    X=52.5*s
    rect(min(X,X-16.5*s),-20.16,max(X,X-16.5*s),20.16)
    rect(min(X,X-5.5*s),-9.16,max(X,X-5.5*s),9.16)
    px=X-11*s; d.ellipse([*P(px-0.25,0.25),*P(px+0.25,-0.25)],fill=c)
    # D arc
    import math
    pts=[]
    for k in range(0,181):
        a=math.radians(-90+k); xx=px+9.15*math.cos(a)*(-s); yy=9.15*math.sin(a)
        if abs(xx)<=52.5-16.5+0.01 or (s>0 and xx<36) or (s<0 and xx>-36): pts.append(P(xx,yy))
    if len(pts)>1: d.line(pts,fill=c,width=lw)
im.save(T+"/pitch.png")
# (no ad boards at the training ground)
if False:
    f=ImageFont.truetype(A+"Anton.ttf",88)
    ad=Image.new("RGB",(2048,128),(200,16,32)); d=ImageDraw.Draw(ad)
    txt="KNOWITBALL  •  FOOTBALL GAMES  •  KNOWITBALL.CO.UK  •  "
    d.text((10,8),txt,font=f,fill=(255,255,255)); ad.save(T+"/ads.png")
# Shirt backs: name + number, transparent
F=ImageFont.truetype(A+"Anton.ttf",300); FN=ImageFont.truetype(A+"Anton.ttf",86)
PL=json.load(open(D+"/players.json"))
for p in PL:
    im=Image.new("RGBA",(512,600),(0,0,0,0)); d=ImageDraw.Draw(im)
    col=(255,255,255,255) if p.get("kit","home")!="gk" else (20,20,20,255)
    n=p["name"].upper()
    if n and p.get("kit")=="coach":   # coach: name only, across the shoulders, no number
        FC=ImageFont.truetype(A+"Anton.ttf",96); w=d.textlength(n,font=FC); d.text(((512-w)/2,40),n,font=FC,fill=col)
        from PIL import ImageOps
        ImageOps.mirror(im).save(T+f"/back_{p['id']}.png"); continue
    if n:
        w=d.textlength(n,font=FN); d.text(((512-w)/2,10),n,font=FN,fill=col)
    num=str(p["num"]); w=d.textlength(num,font=F); d.text(((512-w)/2,110),num,font=F,fill=col)
    from PIL import ImageOps
    ImageOps.mirror(im).save(T+f"/back_{p['id']}.png")
print("textures ok")
