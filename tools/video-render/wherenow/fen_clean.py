"""Kante: join the AI kit (ref/fen_N.npy + outline ref/fen_P.png, crop 185,170,375,420) into the photo. This photo only."""
import cv2,numpy as np
up=cv2.imread('up.png');mun=cv2.imread('full/mun_real.png');H,W=up.shape[:2];rd=lambda n:cv2.imread(f'mask/{n}.png',0)>128
def bx(*b):
    z=np.zeros((H,W),bool);z[int(b[1]*4):int(b[3]*4),int(b[0]*4):int(b[2]*4)]=1;return z
Dl=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n)))>0;Er=lambda m,n:cv2.erode(m.astype(np.uint8),np.ones((n,n)))>0
def near(img,ok,box,soft=2):
    s=np.s_[box[1]*4:box[3]*4,box[0]*4:box[2]*4];K=ok[s];_,l=cv2.distanceTransformWithLabels((~K).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);t=np.zeros((l.max()+1,3),np.uint8);t[l[K]]=img[s][K];r=img.copy();r[s]=cv2.GaussianBlur(np.where(K[...,None],img[s],t[l]),(0,0),soft);return r
# --- Mount's socks: back to the photo's white, old crest taken off
sk=bx(225,430,276,530)&~rd('fen_socks');mun[sk]=up[sk];q=bx(225,430,262,450);mun[q]=up[q]
hv=cv2.cvtColor(mun,cv2.COLOR_BGR2HSV);cr=sk&bx(258,454,270,476)&(hv[...,2]<120);mun=np.where(Dl(cr,7)[...,None]&sk[...,None],cv2.inpaint(mun,(Dl(cr,7)&sk).astype(np.uint8),6,cv2.INPAINT_TELEA),mun)
cv2.imwrite('full/mun_real.png',mun)
# --- AI kit on a full canvas; shorts stretched down to where his old ones ended
N0=np.load('ref/fen_N.npy');P0=cv2.imread('ref/fen_P.png',0);h,w=P0.shape;P0=cv2.morphologyEx(P0,cv2.MORPH_CLOSE,np.ones((13,13)));P0=cv2.morphologyEx(P0,cv2.MORPH_OPEN,np.ones((5,5)))
ys=np.arange(170*4,436*4);a,b,c=359*4,434.5*4,417*4;src=np.where(ys<a,ys,a+(ys-a)*(c-a)/(b-a));my=np.repeat((src-170*4)[:,None],w,1).astype(np.float32);mx=np.repeat(np.arange(w)[None],len(ys),0).astype(np.float32)
N=up.copy();P=np.zeros((H,W),np.uint8);s=np.s_[170*4:436*4,185*4:185*4+w];N[s]=cv2.remap(N0,mx,my,cv2.INTER_CUBIC);P[s]=cv2.remap(P0,mx,my,cv2.INTER_LINEAR);P=P>128
nh=cv2.cvtColor(N,cv2.COLOR_BGR2HSV);P&=~(bx(185,425,375,440)&(nh[...,2]<140)&(nh[...,1]>40))       # bare knee under the hem is not shorts
allm=rd('fen_all');shirt=rd('fen_shirt');uh=cv2.cvtColor(up,cv2.COLOR_BGR2HSV)
others=np.zeros((H,W),bool)
for o in('ret','mun','rma','che'):others|=rd(o+'_all')
hand=others&(uh[...,0]<22)&(uh[...,1]>45)&(uh[...,2]>75)&bx(205,236,262,264)
hand=Dl(hand,3)
kitN=(nh[...,2]>125)|((nh[...,0]>18)&(nh[...,0]<36)&(nh[...,1]>120))
head=bx(246,195,298,276)&allm&~shirt&~(kitN&P&bx(246,240,298,276))
use=P&~head&~hand&~(rd('che_all')&bx(330,225,375,436))&~(rd('ret_all')&bx(185,230,224,436)&~shirt)
R=mun.copy()
# --- what shows behind him where the new kit is slimmer than the old one
old=(shirt|rd('fen_shorts'))
gap=Dl(old,7)&~use&~head&~hand&(allm|Dl(old,7)&(uh[...,0]>95)&(uh[...,0]<135)&(uh[...,1]>70)&~rd('che_all')&~rd('ret_all'))
L=gap&bx(185,262,262,436);RR=gap&~L
ms=rd('mun_shirt')|rd('mun_shorts');mh=cv2.cvtColor(mun,cv2.COLOR_BGR2HSV);red=((mh[...,0]<6)|(mh[...,0]>170))&(mh[...,1]>150)&(mh[...,2]>70);wht=(mh[...,2]>150)&(mh[...,1]<40);grs=(mh[...,0]>30)&(mh[...,0]<60)&(mh[...,1]>90)
b1=[185,262,268,440]
f1=near(mun,Er(red&ms,7)&bx(200,284,262,338),b1,3);f2=near(mun,Er(wht&ms,7)&bx(205,341,262,400),b1,3);f3=near(mun,Er(grs,5)&bx(205,385,262,440)&~allm,b1,2)
hem=338.5;Lr=L&bx(185,262,262,hem);Lw=L&bx(185,hem,262,404);Lg=L&bx(185,404,262,436)
R[Lr]=f1[Lr];R[Lw]=f2[Lw];R[Lg]=f3[Lg]
R[RR]=N[RR]
rg=RR&bx(262,395,375,436);f4=near(up,Er(grs,5)&bx(262,380,345,440)&~allm&~others,[262,375,345,440],2);R[rg]=f4[rg]
al=cv2.GaussianBlur(use.astype(np.float32),(0,0),1.2)[...,None];R=np.clip(R*(1-al)+N*al,0,255).astype(np.uint8);R[hand]=mun[hand]
# --- socks: the photo's own white ones, crest and swoosh taken off
sock=rd('fen_socks');R[Dl(sock,5)&bx(225,432,335,560)&~use]=up[Dl(sock,5)&bx(225,432,335,560)&~use]
cr=sock&bx(228,452,330,484)&((uh[...,2]<130)|((uh[...,0]>95)&(uh[...,0]<135)&(uh[...,1]>45)));cr=Dl(cr,9)&sock;R[cr]=cv2.inpaint(R,cr.astype(np.uint8),7,cv2.INPAINT_TELEA)[cr]
q=bx(186,264,209,269)&(uh[...,0]>95)&(uh[...,0]<135)&~use&~rd('ret_all');R[q]=np.clip(near(R,Er(red&ms,5)&bx(186,240,215,263),[180,235,225,275],2)[q],0,255)
cv2.imwrite('ref/fen_use.png',use.astype(np.uint8)*255);cv2.imwrite('ref/fen_rr.png',(RR&~rg).astype(np.uint8)*255);cv2.imwrite('ref/fen_l.png',(Lr|Lw).astype(np.uint8)*255)
cv2.imwrite('full/fen_real.png',R)      # NOTE: already includes Mount's new kit behind him
cv2.imwrite('ref/t2.jpg',cv2.resize(R[80*4:580*4,110*4:400*4],None,fx=.75,fy=.75,interpolation=3));cv2.imwrite('ref/k.jpg',R[230*4:480*4,185*4:375*4])
