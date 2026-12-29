"""
The five grounds with nobody on them (public/star/grounds/), from the main menu's five photographs of a player from behind
(public/star/menu/you/*-wide.webp). He is cut out and the gap is filled with the same photograph from a little to one side,
blended in, then the whole ground is softened a touch, so the 3D player drawn in front of it is the sharp thing.
Run from the repo's root: python3 tools/grounds/clean.py   (needs opencv-python and numpy)
"""
import cv2, numpy as np
R='public/star/menu/you/'
O='public/star/grounds/'
S=2.5
def poly(pts): return (np.array(pts)*S+[700,0]).astype(np.int32)
body=[(170,85),(228,85),(232,140),(262,155),(272,220),(272,345),(258,350),(252,412),(144,412),(142,350),(126,345),(126,220),(136,155),(166,140)]
arm=[(228,170),(228,120),(250,60),(238,2),(292,2),(292,60),(280,120),(262,175)]
# where the filling comes from: dx in crop units, mirrored or not
SRC={'new':(-150,0),'non':(150,0),'lea':(-140,0),'top':(-150,0),'leg':(-160,0)}
for s in SRC:
    im=cv2.imread(R+s+'-wide.webp'); H,W=im.shape[:2]
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[poly(body)],255)
    if s=='leg': cv2.fillPoly(m,[poly(arm)],255)
    m=cv2.dilate(m,np.ones((13,13)))
    dx=int(SRC[s][0]*S)
    sh=np.roll(im,-dx,axis=1)     # pixel x takes from x+dx
    ys,xs=np.where(m>0)
    # Poisson blend, with a border so the bottom edge is free
    big=cv2.copyMakeBorder(im,0,40,0,0,cv2.BORDER_REFLECT); bs=cv2.copyMakeBorder(sh,0,40,0,0,cv2.BORDER_REFLECT)
    # bottom rows in big reflect the man too: use the source there
    x0,x1=xs.min(),xs.max(); 
    big[H:, x0:x1+1]=bs[H:, x0:x1+1]
    mm=cv2.copyMakeBorder(m,0,40,0,0,cv2.BORDER_CONSTANT,value=0)
    x,y,w,h=cv2.boundingRect(mm)
    out=cv2.seamlessClone(bs,big,mm,(x+w//2,y+h//2),cv2.NORMAL_CLONE)[:H]
    # soft far focus: the man is what is sharp
    c=out[:, 1200-760:1200+760]
    c=cv2.GaussianBlur(c,(0,0),2.2)
    c=cv2.resize(c,(1200,round(1029*1200/1520)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(O+s+'.webp',c,[cv2.IMWRITE_WEBP_QUALITY,78])
