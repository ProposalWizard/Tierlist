#!/usr/bin/env python3
"""
THE PICTURES OF THE TWO OPENINGS YOU WIN (card B2, components/star/loading/TrophyMotion.tsx): cuts the painted masters
in scripts/loading-stills/openings/ into the layers the page moves, about 125-135 KB for each opening.

    python3 scripts/loading-stills/intro-openings.py        (needs numpy, opencv, Pillow)

  lift  the stadium; the arms, cup and ribbons; the head and shirt; and a sheet saying which cloth takes the club's colour
  roar  the stadium; the arm and ball; the head and shirt; the same kind of sheet
  both  the front row, out of focus
  *-card.webp  the finished picture, small, for Settings and the "you unlocked it" message
The masters are our own Higgsfield pictures (28 Dec 2026, in the style of intro-icon.webp): nobody real, no words, no badges.
"""
import cv2, numpy as np, os
from pathlib import Path
from PIL import Image
HERE=Path(__file__).resolve().parent; G=str(HERE/'openings')+'/'; OUT=str(HERE.parents[1]/'public/star/loading')+'/'
def load(n): return np.array(Image.open(G+n+'.webp').convert('RGBA')).astype(np.float32)
def clean(a,lo=24,hi=235):   # throw away the faint halo the cut-out carries, keep soft hair
    al=a[...,3]; a[...,3]=np.clip((al-lo)/(hi-lo),0,1)*255; return a
def save(a,n,size,q,aq=80):
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); 
    # bleed-safe resize (premultiplied)
    f=np.array(im).astype(np.float32); f[...,:3]*=f[...,3:]/255; ch=[cv2.resize(f[...,i],(size,size),interpolation=cv2.INTER_AREA) for i in range(4)]
    f=np.stack(ch,-1); al=np.maximum(f[...,3:],1e-3); f[...,:3]=np.where(f[...,3:]>0.5,f[...,:3]/al*255,0)
    im=Image.fromarray(np.clip(f,0,255).astype(np.uint8),'RGBA'); im.save(OUT+n+'.webp','WEBP',quality=q,method=6,alpha_quality=aq); return im
def poly_y(pts,N):  # y of a curve for every x, NaN outside
    x=np.arange(N); p=np.array(pts); return np.interp(x,p[:,0],p[:,1],left=np.nan,right=np.nan)
N=2048; yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
# ---- LIFT ----
c=clean(load('lift-man-and-cup'))
L=[(580+x/3,1100+y/3) for x,y in [(140,600),(180,550),(215,490),(300,420),(400,370),(500,350),(600,362),(670,400),(705,450),(720,470)]]
R=[(1160+x/3,1100+y/3) for x,y in [(140,520),(165,490),(215,440),(290,405),(360,396),(450,415),(540,460),(620,530),(675,600),(700,620)]]
edge=np.full(N,960.0)          # over the head: everything under y 940 is the body
l=poly_y(L,N); r=poly_y(R,N); edge[:830]=np.nan; edge=np.where(~np.isnan(l),l,edge); edge[1190:]=np.nan; edge=np.where(~np.isnan(r),r,edge)
edge[np.isnan(edge)]=1330
body_w=np.clip((yy-edge[None,:]+1.5)/3,0,1)
head=(xx>826)&(xx<1196)&(yy>900); body_w=np.where((xx>826)&(xx<1196),(yy>900).astype(np.float32),body_w)
body=c.copy(); body[...,3]*=body_w
arms=c.copy(); 
# the arm goes on a little under the sleeve, so no gap ever shows as it slides: its last rows, carried down
arms[...,3]*=1-np.clip((yy-edge[None,:]-0)/2,0,1)*(1-((xx>826)&(xx<1196)))
arms[...,3]*=1-(((xx>826)&(xx<1196))&(yy>900))
for x0,x1,cur in ((600,826,l),(1196,1400,r)):
    for x in range(x0,x1):
        e=edge[x]; 
        if e>1300: continue
        e=int(e)-6; src=c[e-60:e,x]; 
        if src[-1,3]<40: continue
        for k in range(80): arms[e+k,x]=src[-1-(k%60 if (k//60)%2==0 else 59-k%60)]
save(arms,'intro-lift-cup',1080,78,70); save(body,'intro-lift-man',1080,76,70)
def white(a,ylo,satmax=.36,vmin=.30):
    h=cv2.cvtColor(np.clip(a[...,:3],0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32); s=h[...,1]/255; v=h[...,2]/255
    m=np.clip((satmax+.08-s)/.08,0,1)*np.clip((v-vmin)/.08,0,1)*(a[...,3]/255)*(yy>ylo)
    return m
def smooth(m,close=9,open_=5,blur=3):
    b=(m>.5).astype(np.uint8); b=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((open_,open_),np.uint8)); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,np.ones((close,close),np.uint8))
    return cv2.GaussianBlur(np.maximum(b.astype(np.float32),0),(0,0),blur)
def hsv(a):
    h=cv2.cvtColor(np.clip(a[...,:3],0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32); return h[...,0]*2,h[...,1]/255,h[...,2]/255
soft=lambda m,b=1.6: cv2.GaussianBlur(m.astype(np.float32),(0,0),b)
def rim(a):  # the sun's edge keeps some of its own gold under a dark shirt
    h,s_,v=hsv(a); return 1-.55*cv2.GaussianBlur((np.clip((s_-.45)/.2,0,1)*np.clip((v-.75)/.2,0,1)).astype(np.float32),(0,0),2)
neck=poly_y([(868,1452),(880,1452),(900,1450),(930,1462),(1024,1470),(1100,1460),(1125,1448),(1150,1445),(1190,1440)],N)
top=np.where(np.isnan(l),np.where(np.isnan(r),np.where(np.isnan(neck),1250,neck),r),l)
h,s_,v=hsv(body); band=cv2.morphologyEx(((h>40)&(h<62)&(s_>.62)&(xx<826)&(yy>1230)&(yy<1420)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((13,13),np.uint8))
band=cv2.dilate(cv2.morphologyEx(band,cv2.MORPH_CLOSE,np.ones((41,41),np.uint8)),np.ones((5,5),np.uint8))
shirt=soft((yy>top[None,:]+3)&(band==0))*body[...,3]/255*rim(body)
rb=((white(arms,280,.42,.2)>.5)&((xx<712)|(xx>1322))&(yy<930)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(rb,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)))
rb=np.isin(lab,[i for i in range(1,n) if st[i,4]>3000])
rib=soft(rb|((arms[...,3]>30)&((xx<620)|(xx>1430))&(yy>330)))*arms[...,3]/255
def mask(ms,n,size=600):
    out=np.zeros((size,size*2,4),np.uint8)
    for i,m in enumerate(ms): out[:,i*size:(i+1)*size,3]=np.clip(cv2.resize(m,(size,size),interpolation=cv2.INTER_AREA)*255,0,255)
    Image.fromarray(out).save(OUT+n+'.webp','WEBP',quality=1,method=6,alpha_quality=60)
mask([shirt,rib],'intro-lift-kit')
def plate(n,out,size,q):
    im=Image.open(G+n+'.webp').convert('RGB').resize((size,size),Image.LANCZOS)
    im.save(OUT+out+'.webp','WEBP',quality=q,method=6)
plate('lift-stadium','intro-lift',1080,74); plate('roar-stadium','intro-roar',1080,72)
# ---- ROAR ----
b=clean(load('roar-man')); a=clean(load('roar-arm'))
ac=poly_y([(660+x/1.8,1400+y/1.8) for x,y in [(90,200),(125,285),(160,370),(220,430),(290,452),(360,435),(430,350),(470,270),(490,190),(505,150)]],N); ac=np.where(np.isnan(ac),1480,ac)
sl=soft(yy>ac[None,:]+2,2)
k=(1-.42*sl)[...,None]; a[...,:3]*=k*np.where(sl[...,None]>0,np.array([1.0,.97,.95])*sl[...,None]+(1-sl[...,None]),1)
dist=cv2.distanceTransform((a[...,3]>127).astype(np.uint8),cv2.DIST_L2,5); f=np.clip((yy-1690)/60,0,1); a[...,3]*=1-f*(1-np.clip((dist-6)/60,0,1))
save(b,'intro-roar-man',1080,78,70); save(a,'intro-roar-arm',1080,82,70)
bc=poly_y([(780+(x-720)/1.8,1500+y/1.8) for x,y in [(720,300),(985,190),(1010,165),(1050,142),(1100,142),(1180,170),(1280,220),(1440,297),(1470,308),(1500,305),(1530,330)]],N); bc=np.where(np.isnan(bc),1600,bc)
mask([soft(yy>bc[None,:]+2)*b[...,3]/255*rim(b),sl*a[...,3]/255*rim(a)],'intro-roar-kit')
# ---- the front row ----
h=load('front-row'); f=h.copy(); f[...,:3]*=f[...,3:]/255
f=f[400:]; W=1000; H=round(f.shape[0]*W/f.shape[1]); f=cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA); f=cv2.GaussianBlur(f,(0,0),2)
al=np.maximum(f[...,3:],1e-3); f[...,:3]=np.where(f[...,3:]>.5,f[...,:3]/al*255,0)
Image.fromarray(np.clip(f,0,255).astype(np.uint8),'RGBA').save(OUT+'intro-fans.webp','WEBP',quality=46,method=6,alpha_quality=40); print('fans',W,H)
# ---- the cards ----
def card(w,parts,size,x0):   # the man as the page sizes him (95 / 91 % of the height), the stadium behind
    bg=Image.open(OUT+f'intro-{w}.webp').convert('RGBA').resize((500,500),Image.LANCZOS)
    for p in parts: bg.alpha_composite(Image.open(OUT+f'intro-{w}-{p}.webp').convert('RGBA').resize((size,size),Image.LANCZOS),((500-size)//2+x0,500-size))
    bg.crop((100,0,400,500)).convert('RGB').save(OUT+f'intro-{w}-card.webp','WEBP',quality=80,method=6)
card('lift',['cup','man'],440,0); card('roar',['man','arm'],455,0)
for w in ('lift','roar'): print(w,round(sum(os.path.getsize(OUT+f)/1024 for f in os.listdir(OUT) if f.startswith(f'intro-{w}') and 'card' not in f and f.endswith('.webp'))+os.path.getsize(OUT+'intro-fans.webp')/1024),'KB')
