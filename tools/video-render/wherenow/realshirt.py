"""Fit a photo of the real shirt onto a player. python3 realshirt.py mun  (run in the work folder; writes full/<k>_real.png)"""
import cv2,sys,numpy as np
from scipy.interpolate import RBFInterpolator as RBF
C={'mun':dict(img='ref/mun_a.jpg',box=(130,150,320,350),  # box = source-photo x0,y0,x1,y1 being worked on; 'to' points are 4x pixels from (170,160)
 pts=[((440,383),(148,62)),((637,371),(300,60)),((380,406),(90,90)),((318,438),(30,108)),((700,383),(350,84)),((765,413),(405,100)),((540,496),(218,131)),((462,505),(163,150)),((622,496),(277,148)),((268,543),(-22,190)),((806,447),(436,122)),
  ((357,650),(62,312)),((750,645),(392,302)),((335,900),(66,545)),((775,900),(392,540)),((335,1050),(62,680)),((790,1060),(392,690)),((232,655),(-62,300)),((325,690),(18,372)),((560,900),(228,545))],
 collar=(130,60,308,156),add=[[(440,383),(380,406),(318,438),(292,470),(268,543),(300,560),(440,480)],[(636,371),(700,383),(765,413),(806,447),(831,516),(780,560),(640,480)]])}  # add = white parts lost against the white backdrop
k=sys.argv[1];c=C[k];src=cv2.imread(c['img']);x0,y0,x1,y1=[v*4 for v in c['box']];ox,oy=680-x0,640-y0
out=cv2.imread(f'full/{k}.png');up=cv2.imread('up.png');sl=np.s_[y0:y1,x0:x1];o=out[sl].astype(np.float32);u=up[sl]
hsv=cv2.cvtColor(src,cv2.COLOR_BGR2HSV);h,w=src.shape[:2]
g=np.full((h,w),3,np.uint8);g[400:1130,225:875]=2;red=((hsv[...,0]<6)|(hsv[...,0]>168))&(hsv[...,1]>150)&(hsv[...,2]>45);g[red]=1;g[:380]=0;g[hsv[...,1]<12]=np.where(hsv[...,2]>170,0,g)[hsv[...,1]<12]
g[470:1040,370:760]=1;g[495:700,270:830]=np.where(g[495:700,270:830]==0,2,1)
cv2.grabCut(src,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK);A=((g==1)|(g==3)).astype(np.uint8);A[np.arange(h)>1125]=0
n,l,s,_=cv2.connectedComponentsWithStats(A);A=(l==1+s[1:,4].argmax()).astype(np.float32)
for q in c.get('add',[]):cv2.fillPoly(A,[np.array(q,np.int32)],1.)
# even out the studio lighting: read it from the red cloth only, then swap in this photo's own light
R=src[...,2].astype(np.float32);ok=(red&(A>0)).astype(np.float32);bl=lambda q,s:cv2.GaussianBlur(q,(0,0),s)
L=bl(R*ok,22)/(bl(ok,22)+1e-3)
P=np.array([a for a,b in c['pts']],float);Q=np.array([(b[0]+ox,b[1]+oy) for a,b in c['pts']],float)
f=RBF(Q,P,kernel='thin_plate_spline',smoothing=30);gy,gx=np.mgrid[0:y1-y0:8,0:x1-x0:8]
m=f(np.stack([gx.ravel(),gy.ravel()],1).astype(float)).reshape(*gx.shape,2).astype(np.float32);M=cv2.warpAffine(m,np.float32([[8,0,0],[0,8,0]]),(x1-x0,y1-y0),borderMode=cv2.BORDER_REPLICATE)
rm=lambda q:cv2.remap(q,M[...,0],M[...,1],cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
S=rm(cv2.GaussianBlur(src,(0,0),.7)).astype(np.float32);a=rm(A);sh=rm(L)
ms=cv2.imread(f'mask/{k}_shirt.png',0)[sl].astype(np.float32)/255
z=np.zeros_like(ms,np.uint8);cx0,cy0,cx1,cy1=c['collar'];z[cy0+oy:cy1+oy,cx0+ox:cx1+ox]=1
hu=cv2.cvtColor(u,cv2.COLOR_BGR2HSV);col=((hu[...,2]<58)&(hu[...,1]<190)&(z>0)).astype(np.uint8);col=cv2.morphologyEx(cv2.morphologyEx(col,cv2.MORPH_OPEN,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((7,7)))
n,l,s,_=cv2.connectedComponentsWithStats(col)
if n>1:col=(l==1+s[1:,4].argmax()).astype(np.uint8)
T=np.maximum(ms,col)
tr=bl(o[...,2]*(ms>.5),14)/(bl((ms>.5).astype(np.float32),14)+1e-3);gain=np.clip(tr*.93/(sh+1),.75,2.1)
fold=cv2.cvtColor(o.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32);fold=np.clip((bl(fold,3)+8)/(bl(fold,18)+8),.8,1.2)
N=S*gain[...,None]*fold[...,None];wt=T*np.clip((cv2.erode(a,np.ones((3,3)))-.2)/.8,0,1);wt=bl(wt,1.1)*np.minimum(1,T*1.0)
out[sl]=np.clip(o*(1-wt[...,None])+N*wt[...,None],0,255).astype(np.uint8);cv2.imwrite(f'full/{k}_real.png',out)
fin=out[60*4:400*4,130*4:330*4];old=cv2.imread(f'full/{k}.png')[60*4:400*4,130*4:330*4];cv2.imwrite('ref/t.jpg',np.hstack([old,fin]))
