"""Ronaldo as he stood in Moscow, his United kit turned into Al Nassr's: yellow shirt, navy shorts, yellow socks. Face, pose and folds are the photo's."""
import numpy as np,cv2
from PIL import Image,ImageDraw
from scipy import ndimage as nd
def nassr(base,own):
    """base: RGB float photo; own: bool, his pixels -> RGB float"""
    H,W=own.shape;u8=base.clip(0,255).astype(np.uint8);hsv=cv2.cvtColor(u8,cv2.COLOR_RGB2HSV);h,s,v=[hsv[...,i].astype(np.float32) for i in range(3)];Y,X=np.mgrid[0:H,0:W]
    def poly(*P):
        q=Image.new('L',(W,H));d=ImageDraw.Draw(q);[d.polygon(p,fill=255) for p in P];return np.asarray(q)>127
    skin=poly([(1690,60),(1805,60),(1797,235),(1787,252),(1772,275),(1749,288),(1723,279),(1707,263),(1700,244)])|((X>1862)&(Y>534))
    red=((h<11)|(h>166))&(s>135);torso=own&(Y>225)&(Y<545)&~skin;shirt=torso|(own&(Y>=545)&(Y<680)&red&~skin);shirt=nd.binary_opening(nd.binary_closing(shirt,iterations=2)&own&~skin,iterations=1)
    shorts=own&(Y>560)&(Y<905)&~shirt&~((X>1862)&(Y<640))&((s<95)|(Y<880));socks=own&(Y>1000)&(Y<1142)&(s<110)&(v>80)
    # the old sponsor, crest, swoosh and lettering go; the cloth under them is filled from the cloth around
    logo=poly([(1680,370),(1812,386),(1808,455),(1680,440)],[(1784,318),(1834,318),(1834,368),(1784,368)],[(1662,326),(1716,326),(1716,352),(1662,352)],[(1712,334),(1786,334),(1786,362),(1712,362)])&shirt
    y0,y1,x0,x1=200,720,1600,1960;c=u8[y0:y1,x0:x1].copy();c[~shirt[y0:y1,x0:x1]&(Y[y0:y1,x0:x1]>0)]=c[~shirt[y0:y1,x0:x1]];m=(nd.binary_dilation(logo,iterations=2)&shirt)[y0:y1,x0:x1].astype(np.uint8)*255;c=cv2.inpaint(c,m,9,cv2.INPAINT_TELEA);R=base[...,0].copy();R[y0:y1,x0:x1]=np.where(m>0,cv2.GaussianBlur(c[...,0].astype(np.float32),(0,0),1.5),R[y0:y1,x0:x1])
    G=np.minimum(base[...,1],base[...,2]);G=np.where(nd.binary_dilation(logo,iterations=3),0,G);t=np.clip(R/205,0,1.25);o=base.copy();a=lambda b:cv2.GaussianBlur(b.astype(np.float32),(0,0),.9)[...,None]*own[...,None]
    yel=np.dstack([255*t**.72,226*t**.86,30*t**1.4])+np.clip(G-45,0,90)[...,None]*.45
    lum=base@np.array([.299,.587,.114],np.float32);nav=np.array([30,44,104],np.float32)*((lum/215)[...,None]**1.5)*1.15+np.clip(lum-205,0,60)[...,None]*.35;sock=np.array([250,212,40],np.float32)*((lum/225)[...,None]**1.05)
    for b,col in ((shirt,yel),(shorts,nav),(socks,sock)): k=a(b);o=o*(1-k)+col.clip(0,255)*k
    # navy trim: the neck and the cuff
    d=nd.distance_transform_edt(~skin);neck=shirt&(d<9)&(Y<300);cuff=shirt&(Y>508)&(X>1866)&(Y<548);k=a(neck|cuff);o=o*(1-k)+(np.array([22,32,84],np.float32)*t[...,None]*1.1)*k
    return o
