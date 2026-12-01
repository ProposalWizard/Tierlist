import sys,math,numpy as np,os
sys.path.insert(0,"/home/user/Tierlist/tools/mocap3d")
from cmu import Skeleton, Motion
from PIL import Image, ImageDraw, ImageFilter
C="/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/cmu/"
sk=Skeleton(C+"11.asf"); mo=Motion(sk,C+"11_01.amc")
skip={"lfingers","lthumb","rfingers","rthumb","lhand","rhand"}
names=[n for n in mo.P if n not in skip and n!="root"]
W,H=1080,1920; OUT="sticks"; os.makedirs(OUT,exist_ok=True)
t0,t1=1.6,4.3; nf=int((t1-t0)*30)
def start(n,f):
    p=sk.bones[n].parent
    return mo.root[f] if (p is None or p=="root") else mo.P[p][f]
cen=None
for i in range(nf+20):
    f=min(mo.n-1,int((t0+i/30)*120))
    ang=math.radians(-60+ i*0.35)   # slow orbit
    ca,sa=math.cos(ang),math.sin(ang)
    def proj(p,c):
        x,y,z=p[0]-c[0],p[1],p[2]-c[2]
        xr=x*ca+z*sa; zr=-x*sa+z*ca
        s=720/(1+zr*0.06)
        return (W/2+xr*s, H*0.80-y*s+ zr*18)
    r=mo.root[f]
    cen=r if cen is None else cen*0.6+r*0.4
    im=Image.new("RGB",(W,H),(9,12,24)); d=ImageDraw.Draw(im)
    # floor grid
    for g in range(-6,7):
        a=proj((cen[0]+g*0.5,0,cen[2]-3),cen); b=proj((cen[0]+g*0.5,0,cen[2]+3),cen); d.line([a,b],fill=(40,58,100),width=2)
        a=proj((cen[0]-3,0,cen[2]+g*0.5),cen); b=proj((cen[0]+3,0,cen[2]+g*0.5),cen); d.line([a,b],fill=(40,58,100),width=2)
    glow=Image.new("RGB",(W,H),(0,0,0)); gd=ImageDraw.Draw(glow)
    # trail of the kicking foot
    tr=[proj(mo.P["rtoes"][min(mo.n-1,int((t0+(i-k)/30)*120))],cen) for k in range(9) if i-k>=0]
    for k in range(len(tr)-1): gd.line([tr[k],tr[k+1]],fill=(240,140,40),width=max(2,14-k))
    for n in names:
        a=proj(start(n,f),cen); b=proj(mo.P[n][f],cen); d.line([a,b],fill=(230,236,255),width=7)
    for n in names:
        x,y=proj(mo.P[n][f],cen)
        gd.ellipse([x-13,y-13,x+13,y+13],fill=(40,220,255)); d.ellipse([x-7,y-7,x+7,y+7],fill=(170,245,255))
    glow=glow.filter(ImageFilter.GaussianBlur(9))
    im=Image.blend(im,Image.composite(glow,im,glow.convert("L").point(lambda v:255 if v>8 else 0)),0.0)
    from PIL import ImageChops
    im=ImageChops.add(im,glow)
    for n in names:
        x,y=proj(mo.P[n][f],cen); ImageDraw.Draw(im).ellipse([x-6,y-6,x+6,y+6],fill=(200,250,255))
    im.save(f"{OUT}/f{i:04d}.jpg",quality=90)
print("frames",nf+20)
