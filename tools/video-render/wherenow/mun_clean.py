"""Small hand clean-ups for Mount after aikit.py (this photo only)."""
import cv2,numpy as np
o=cv2.imread('full/mun_real.png');H,W=o.shape[:2];rd=lambda n:cv2.imread(f'mask/{n}.png',0)
def bx(*b):
    z=np.zeros((H,W),bool);z[int(b[1]*4):int(b[3]*4),int(b[0]*4):int(b[2]*4)]=1;return z
hv=lambda:cv2.cvtColor(o,cv2.COLOR_BGR2HSV);E=lambda m,n:cv2.erode(m.astype(np.uint8),np.ones((n,n)))>0;Dl=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n)))>0
def fill(m,ok,box,soft=3):          # give pixels m the nearest clean colour (ok), softened
    y0,y1,x0,x1=[int(v*4) for v in(box[1],box[3],box[0],box[2])];s=np.s_[y0:y1,x0:x1];M,K,c=m[s],(ok&~m)[s],o[s].copy()
    _,l=cv2.distanceTransformWithLabels((~K).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);lut=np.zeros((l.max()+1,3),np.uint8);lut[l[K]]=c[K]
    f=cv2.GaussianBlur(np.where(K[...,None],c,lut[l]),(0,0),soft);a=cv2.GaussianBlur(M.astype(np.float32),(0,0),1)[...,None];a=np.maximum(a,M[...,None]);o[s]=(c*(1-a)+f*a).astype(np.uint8)
h=hv();shirt=rd('mun_shirt')>128;shorts=rd('mun_shorts')>128;blue=(h[...,0]>95)&(h[...,0]<135)&(h[...,1]>70);red=((h[...,0]<6)|(h[...,0]>170))&(h[...,1]>170)
B=(168,262,268,400)
# 1 leftover arm colours on the shirt under Kante's sleeve
fill(Dl(shirt&~red&bx(186,266,262,292),5)&shirt,shirt&red,B)
# 2 dark waistband under the hem -> white shorts
h=hv();fill(bx(176,332,262,346)&(shirt|shorts)&~red&(h[...,2]<175),shorts&(h[...,2]>185)&(h[...,1]<40)&bx(168,344,268,400),B,2)
# 3 thin outline of the old blue shirt beside Azpilicueta's arm
h=hv();white=(h[...,2]>185)&(h[...,1]<40);skin=(h[...,0]<25)&(h[...,1]>40)&(h[...,2]>38)
thin=((h[...,0]>95)&(h[...,0]<150)&(h[...,1]>45)&(h[...,2]<140));up_=thin&bx(203,289,224,339);lo=thin&bx(203,339,222,380)
fill(Dl(up_,3)&bx(203,289,224,339),E(shirt&red,5),B);fill(Dl(lo,5)&bx(203,339,222,381),E(shorts&white,7),B,4)
# 4 same beside his hair: Mount's arm is behind it
h=hv();t=(h[...,0]>95)&(h[...,0]<135)&(h[...,1]>70)&bx(160.5,228,171,262);n=[(k,v) for k,v in[((160,226,180,264),t)]][0]
ok=bx(160,226,186,264)&~Dl(t,5)&(rd('mun_all')>128)&(rd('ret_all')<128);fill(Dl(t,3),ok,(156,222,190,268),1.5)
cv2.imwrite('full/mun_real.png',o);cv2.imwrite('ref/t2.jpg',cv2.resize(o[150*4:400*4,120*4:320*4],None,fx=1.4,fy=1.4))
