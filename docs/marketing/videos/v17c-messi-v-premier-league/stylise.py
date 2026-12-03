# v17c house style (v17b + the real Ballon d'Or trophy and Kane at Bayern): real photos -> one look ("newsprint halftone cut-out").
# Players/trophy: cut out (rembg isnet), duotone ink->paper, round halftone dots, thick paper outline, ink drop line.
# Maps: duotone (ink, deep red, paper) + fine halftone screen. Badges: kept in colour, paper sticker outline.
# usage: python3 stylise.py ASSET_DIR OUT_DIR   (ASSET_DIR has raw/ and maps/ from the fetch step)
import sys,os,glob,numpy as np
from PIL import Image,ImageFilter,ImageOps,ImageDraw
A,O=sys.argv[1],sys.argv[2]; os.makedirs(O,exist_ok=True)
INK=np.array([14,14,18]); PAPER=np.array([241,234,219]); RED=np.array([214,38,43])
def halftone(gray,cell=7,ang=0.26):
    # gray 0..1 (1=light) -> 0..1 ink coverage mask of round dots on a rotated grid, drawn 3x then reduced (smooth edges)
    h,w=gray.shape; k=3; H,W=h*k,w*k
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/k
    c,s=np.cos(ang),np.sin(ang); u=xx*c+yy*s; v=-xx*s+yy*c
    cu=(np.floor(u/cell)+0.5)*cell; cv=(np.floor(v/cell)+0.5)*cell
    d=np.sqrt((u-cu)**2+(v-cv)**2)
    g=np.array(Image.fromarray((gray*255).astype(np.uint8)).resize((W,H),Image.BILINEAR),np.float32)/255
    r=np.sqrt(np.clip(1-g,0,1))*cell*0.72
    m=(d<r).astype(np.float32)
    return np.array(Image.fromarray((m*255).astype(np.uint8)).resize((w,h),Image.LANCZOS),np.float32)/255
def tone(rgb,contrast=1.35,gamma=0.95):
    g=np.asarray(ImageOps.grayscale(Image.fromarray(rgb)),np.float32)/255
    g=np.clip((g-0.5)*contrast+0.5,0,1)**gamma; return g
def player(src,crop,name,H=1100,cell=6.5,accent=None,lift=True,erase=None):
    im=Image.open(src).convert("RGB")
    if crop: im=im.crop(crop)
    from rembg import remove,new_session
    global SES
    try: SES
    except NameError: SES=new_session("isnet-general-use")
    cut=remove(im,session=SES)                 # RGBA
    a=np.asarray(cut)[...,3]; ys,xs=np.where(a>20); cut=cut.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    sc=H/cut.height; cut=cut.resize((int(cut.width*sc),H),Image.LANCZOS)
    rgb=np.asarray(cut)[...,:3]; al=np.asarray(cut)[...,3].astype(np.float32)/255
    # hard edge, and drop specks that are not part of the main body
    al=np.clip((al-0.45)/0.1,0,1); from scipy import ndimage
    lab,n=ndimage.label(al>0.5)
    if n>1:
        sizes=ndimage.sum(al>0.5,lab,range(1,n+1)); keep=np.isin(lab,1+np.where(sizes>=sizes.max()*0.08)[0]); al=al*keep
    if erase: x0,y0,x1,y1=erase; al[y0:y1,x0:x1]=0   # a stray bit of the background the cut-out kept
    # lift faces: local contrast first (unsharp), then a lighter tone curve
    rgbi=Image.fromarray(rgb).filter(ImageFilter.UnsharpMask(radius=18,percent=60,threshold=2))
    lum=np.asarray(ImageOps.grayscale(rgbi),np.float32)/255; lo,hi=np.percentile(lum[al>0.5],[3,97]) if (al>0.5).any() else (0,1)
    g=np.clip((lum-lo)/max(hi-lo,1e-3),0,1)**(0.75 if lift else 1.0); g=np.array(Image.fromarray((g*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)),np.float32)/255
    dots=halftone(g,cell)
    # solid ink in the darkest areas so faces keep their shape
    solid=np.clip((0.1-g)/0.08,0,1); m=np.maximum(dots,solid)[...,None]
    base=PAPER.astype(np.float32)
    if accent is not None:  # the kit's own colours kept as flat spot colours under the dots where the photo is saturated
        hsv=np.asarray(Image.fromarray(rgb).convert("HSV"),np.float32)/255; sat=np.clip((hsv[...,1]-0.35)/0.3,0,1)*np.clip((hsv[...,2]-0.2)/0.3,0,1)
        sat=np.array(Image.fromarray((sat*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)),np.float32)/255
        h2=hsv.copy(); h2[...,1]=np.clip(h2[...,1]*1.3,0,1); h2[...,2]=np.clip(0.55+h2[...,2]*0.45,0,1)
        spot=np.asarray(Image.fromarray((h2*255).astype(np.uint8),"HSV").convert("RGB").filter(ImageFilter.GaussianBlur(1.5)),np.float32)
        base=PAPER*(1-sat[...,None]*0.9)+spot*sat[...,None]*0.9
    col=base*(1-m)+INK*m
    pad=40; W2,H2=cut.width+2*pad,H+2*pad
    out=np.zeros((H2,W2,4),np.float32)
    A0=np.zeros((H2,W2),np.float32); A0[pad:pad+H,pad:pad+cut.width]=al
    al_img=Image.fromarray((A0*255).astype(np.uint8))
    outline=np.asarray(al_img.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255
    shadow=np.asarray(al_img.filter(ImageFilter.MaxFilter(25)).transform(al_img.size,Image.AFFINE,(1,0,-10,0,1,-12)).filter(ImageFilter.GaussianBlur(1)),np.float32)/255
    # layers: ink shadow (offset), paper outline, the halftoned body
    out[...,:3]=INK; out[...,3]=shadow
    o=outline[...,None]; out[...,:3]=out[...,:3]*(1-o)+PAPER*o; out[...,3]=np.maximum(out[...,3],outline)
    body=np.zeros((H2,W2,3),np.float32); body[pad:pad+H,pad:pad+cut.width]=col; b=A0[...,None]
    out[...,:3]=out[...,:3]*(1-b)+body*b
    out[...,3]*=255
    Image.fromarray(np.clip(out,0,255).astype(np.uint8),"RGBA").save(f"{O}/{name}.png"); print(name,W2,H2,flush=True)
def mapimg(src,name,cell=4.2,hue=RED):
    im=Image.open(src).convert("RGB").resize((1400,1400),Image.LANCZOS)
    a=np.asarray(im,np.float32)/255
    z=int(name.rsplit("z",1)[1])
    lum=(a[...,0]+a[...,1])/2-a[...,2]*0.7 if z<=7 else a.mean(2)   # continents: land light, sea dark
    lo,hi=np.percentile(lum,[2,98]); g=np.clip((lum-lo)/max(hi-lo,1e-3),0,1)**(0.9 if z<=7 else 0.7)
    dots=halftone(g,cell,0.5)
    # three-colour map: paper highlights, red mid-tones, ink shadows, then a dot screen on top
    mid=np.clip(1-np.abs(g-0.5)*2.2,0,1)[...,None]
    base=PAPER*(g[...,None])+INK*(1-g[...,None]); base=base*(1-mid*0.55)+hue*mid*0.55
    col=base*(1-dots[...,None]*0.55)+INK*dots[...,None]*0.55
    Image.fromarray(np.clip(col,0,255).astype(np.uint8)).save(f"{O}/{name}.jpg",quality=88); print(name,flush=True)
def badge(src,name,S=420):
    im=Image.open(src).convert("RGBA"); im=im.resize((int(S*im.width/max(im.size)),int(S*im.height/max(im.size))),Image.LANCZOS)
    pad=34; c=Image.new("RGBA",(im.width+2*pad,im.height+2*pad)); c.paste(im,(pad,pad),im)
    a=c.split()[3]; ol=a.filter(ImageFilter.MaxFilter(23)).filter(ImageFilter.GaussianBlur(1))
    sh=ol.transform(ol.size,Image.AFFINE,(1,0,-8,0,1,-10))
    out=Image.new("RGBA",c.size,(0,0,0,0)); out.paste(Image.new("RGBA",c.size,tuple(INK)+(255,)),(0,0),sh)
    out.paste(Image.new("RGBA",c.size,tuple(PAPER)+(255,)),(0,0),ol); out.alpha_composite(c); out.save(f"{O}/{name}.png"); print(name,flush=True)
def trophy(src,name,H=900,cell=5.5):
    # the real Ballon d'Or (Commons photo): cut out, kept GOLD (it is the one colour that must read as the trophy),
    # shadows turned into ink halftone dots so it sits in the same newsprint look as the player cut-outs
    from rembg import remove,new_session
    from scipy import ndimage
    im=Image.open(src).convert("RGB"); cut=remove(im,session=new_session("isnet-general-use"))
    a=np.asarray(cut)[...,3]; ys,xs=np.where(a>20); cut=cut.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    sc=H/cut.height; cut=cut.resize((int(cut.width*sc),H),Image.LANCZOS)
    rgb=np.asarray(cut)[...,:3].astype(np.float32); al=np.asarray(cut)[...,3].astype(np.float32)/255
    al=np.clip((al-0.45)/0.1,0,1); lab,n=ndimage.label(al>0.5)
    if n>1:
        sizes=ndimage.sum(al>0.5,lab,range(1,n+1)); al=al*np.isin(lab,1+np.argmax(sizes))
    al=ndimage.binary_fill_holes(al>0.5).astype(np.float32)
    lum=rgb.mean(2)/255; lo,hi=np.percentile(lum[al>0.5],[3,97]); g=np.clip((lum-lo)/max(hi-lo,1e-3),0,1)
    GOLDL=np.array([255,236,160],np.float32); GOLDD=np.array([176,120,22],np.float32)
    base=GOLDD+(GOLDL-GOLDD)*(g[...,None]**0.8)
    # the pyrite base stays silver-grey (lower part, low saturation in the photo)
    hsv=np.asarray(Image.fromarray(rgb.astype(np.uint8)).convert("HSV"),np.float32)/255
    yy=np.clip((np.arange(H)[:,None]/H-0.60)/0.06,0,1); grey=np.clip((0.35-hsv[...,1])/0.2,0,1)*yy
    grey=np.asarray(Image.fromarray((grey*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4)),np.float32)/255
    base=base*(1-grey[...,None])+(PAPER*0.35+np.array([150,150,160])*0.65)*(0.5+0.6*g[...,None])*grey[...,None]
    dots=halftone(np.clip(g*1.6,0,1),cell)*0.85
    col=base*(1-dots[...,None])+INK*dots[...,None]
    pad=40; W2,H2=cut.width+2*pad,H+2*pad; out=np.zeros((H2,W2,4),np.float32)
    A0=np.zeros((H2,W2),np.float32); A0[pad:pad+H,pad:pad+cut.width]=al; ai=Image.fromarray((A0*255).astype(np.uint8))
    ol=np.asarray(ai.filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255
    sh=np.asarray(ai.filter(ImageFilter.MaxFilter(21)).transform(ai.size,Image.AFFINE,(1,0,-10,0,1,-12)).filter(ImageFilter.GaussianBlur(1)),np.float32)/255
    out[...,:3]=INK; out[...,3]=sh; o=ol[...,None]; out[...,:3]=out[...,:3]*(1-o)+PAPER*o; out[...,3]=np.maximum(out[...,3],ol)
    body=np.zeros((H2,W2,3),np.float32); body[pad:pad+H,pad:pad+cut.width]=col; b=A0[...,None]; out[...,:3]=out[...,:3]*(1-b)+body*b
    out[...,3]*=255; Image.fromarray(np.clip(out,0,255).astype(np.uint8),"RGBA").save(f"{O}/{name}.png"); print(name,W2,H2,flush=True)
R=A+"/raw/"
if "trophy" in sys.argv[3:]:
    trophy(R+"photo-trophy.jpg","t-ballondor")
if "kanebayern" in sys.argv[3:]:
    player(R+"photo-kane-bayern.jpg",None,"p-kane-bayern",accent=1)
if "players" in sys.argv[3:] or len(sys.argv)==3:
    player(R+"photo-messi.jpg",(640,400,995,1225),"p-messi",cell=6,accent=1,erase=(0,505,80,585))
    if os.environ.get("ONLY")=="messi": sys.exit(0)
    player(R+"photo-owen.jpg",None,"p-owen")
    player(R+"photo-ronaldo.jpg",None,"p-ronaldo",accent=1)
    player(R+"photo-rodri.jpg",None,"p-rodri",accent=1)
    player(R+"photo-kane.jpg",None,"p-kane",accent=1)
if "maps" in sys.argv[3:] or len(sys.argv)==3:
    for f in sorted(glob.glob(A+"/maps/map-*.jpg")): mapimg(f,"s-"+os.path.basename(f)[4:-4])
if "badges" in sys.argv[3:] or len(sys.argv)==3:
    for f in sorted(glob.glob(R+"badge-*.png")): badge(f,"b-"+os.path.basename(f)[6:-4])
