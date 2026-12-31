"""The kick screen's picture, from two shots of the 3D kick screen (README.md): python3 scripts/still3d/kick.py DIR day night
DIR holds kday-ball.png and kday-ground.png (724 x 1556: the kick screen's box, 362 x 778 at two dots a pixel, men hidden, with
and without the ball) and the same for night. The penalty spot and the shadows left on the grass are covered with clean grass
from the same rows; the ball gets a soft shadow of its own. Prints the numbers for KICK_STILL (lib/star/still3d/kick.ts)."""
import numpy as np, sys
from PIL import Image, ImageFilter, ImageDraw
D=sys.argv[1].rstrip('/')+'/'; OUT='public/star/still3d/'
S=724/390
def blur(a,r): return np.asarray(Image.fromarray(np.clip(a*255,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
rng=np.random.default_rng(4)
for t in sys.argv[2:]:
    g=np.asarray(Image.open(D+f'k{t}-ground.png').convert('RGB')).astype(float); b=np.asarray(Image.open(D+f'k{t}-ball.png').convert('RGB')).astype(float)
    H,W,_=g.shape
    # rounded corners of the box: take the corners from inside
    for y in range(40):
        for q in (y,H-1-y):
            for x in range(40):
                if g[q,x].sum()<30: g[q,x]=g[q,40]
                if g[q,W-1-x].sum()<30: g[q,W-1-x]=g[q,W-41]
    y0,y1=int(470*S),int(632*S)
    m=np.zeros((H,W)); d=np.zeros((H,W,3))
    im=Image.new('L',(W,H)); dr=ImageDraw.Draw(im)
    for (cx,cy,rx,ry) in [(195,556,128,66),(47,526,52,40),(97,675,96,105)]: dr.ellipse([(cx-rx)*S,(cy-ry)*S,(cx+rx)*S,(cy+ry)*S],fill=255)
    m=blur(np.asarray(im).astype(float)/255,14)
    src=g.copy()
    for y in range(H):
        if m[y].max()<=0: continue
        lo=int((330 if y<y1 else 215)*S); hi=W-6; n=hi-lo
        for k in range(W//n+1):
            xs=np.arange(k*n,min(W,(k+1)*n)); u=xs-k*n; u=u if k%2 else n-1-u
            yy=min(H-1,max(int(440*S),y+[0,9,-11,16,-6,12,-14,5][k%8]))
            src_row=g[yy]; d[y,xs]=src_row[lo+u]
    # each borrowed row as light as the row it lands on
    clean=g*(1-m[...,None])+d*m[...,None]
    Image.fromarray(clean.astype('uint8')).resize((660,round(H*660/W)),Image.LANCZOS).save(OUT+f'kick-ground-{t}.webp',quality=60,method=6)
    # the ball: whole inside its circle; round it only how much darker the ground gets
    cx,cy,r=(195-14+0)*2,(505.6-50.5)*2,65.8*2
    # find the true circle from the difference
    yy,xx=np.mgrid[0:H,0:W]
    R=np.hypot(xx-cx,yy-cy); disc=np.clip(r-R+0.5,0,1)
    def el(dx,dy,rx,ry,a): e=np.hypot((xx-cx-dx*r)/(rx*r),(yy-cy-dy*r)/(ry*r)); return np.clip(1.2-e,0,1)*a
    sh=np.maximum(el(0,.88,.95,.34,.66),el(.62 if t=='day' else 0,1.02,.95,.3,.42)); sh=blur(np.clip(sh,0,.7),7)
    A=disc+(1-disc)*sh; C=(b*disc[...,None])/np.maximum(A,1e-3)[...,None]
    out=np.dstack([np.clip(C,0,255),A*255]).astype('uint8')
    px,py,pw,ph=int(cx-r*1.3),int(cy-r*1.12),int(r*3.2),int(r*2.7)
    pw=min(pw,W-px)
    o=Image.fromarray(out,'RGBA').crop((px,py,px+pw,py+ph)); k=780/W
    o=o.resize((round(pw*k),round(ph*k)),Image.LANCZOS); o.save(OUT+f'kick-ball-{t}.webp',quality=82,method=6)
    print(t,'h',round(H*k),'ball',round(cx*k,1),round(cy*k,1),round(r*k,1),'patch',round(px*k,1),round(py*k,1),o.size)
