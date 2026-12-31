"""hand repairs after swap.py join, carried into every later picture"""
import cv2,numpy as np,json,os
os.chdir('/home/user/Tierlist/.recordings/wn/tot19');k=3700/1500;order=['trippier','alli','son','poch']
F={n:cv2.imread(f'full/{n}_real.png') for n in order};H,W=F['alli'].shape[:2];up=cv2.imread('up.png').astype(np.float32);M=lambda i:cv2.imread(f'mask/{i}_all.png',0)>127
def poly(q):m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[(np.array(q)*k).astype(int)],1);return m>0
def carry(n,new):
    old=F[n].copy();ch=(new!=old).any(2);F[n]=new
    for q in order[order.index(n)+1:]:
        z=ch&(np.abs(F[q].astype(int)-old).max(2)<3);F[q][z]=new[z]
soft=lambda m,s=1.:cv2.GaussianBlur(m.astype(np.float32),(0,0),s)[...,None]
# Trippier: strip of shorts under his hands, below the edited part
n=F['trippier'].astype(np.float32);g=up.mean(2);z=poly([(874,777),(960,777),(960,784),(951,791),(944,798),(937,793),(930,794),(915,790),(895,788),(880,790),(871,794),(871,786)]);sat=n.max(2)-n.min(2);z&=(sat<60)
c=np.clip(np.array([14,52,165.])*np.clip(g/85,.45,1.45)[...,None],0,255);a=soft(z);carry('trippier',np.clip(n*(1-a)+c*a,0,255).astype(np.uint8))
# Alli: shorts black all the way to the old hem
n=F['alli'].astype(np.float32);z=poly([(1163,573),(1160,600),(1159,622),(1163,650),(1166,657),(1190,659),(1213,657),(1219,651),(1235,640),(1235,626),(1229,603),(1224,588),(1222,575)])
z&=(((n.min(2)>70)|(np.arange(H)[:,None]>622*k))&~((g<95)&(up[...,2]>up[...,0]+12)))&(up.min(2)>105);z=cv2.morphologyEx(z.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)))
c=np.repeat((2+.028*cv2.GaussianBlur(g,(0,0),1.5))[...,None],3,2);a=soft(z,.8);carry('alli',np.clip(n*(1-a)+c*a,0,255).astype(np.uint8))
n=F['son'].astype(np.float32);z=poly([(1217,588),(1226,588),(1231,603),(1237,626),(1237,638),(1222,652),(1213,658),(1212,640)])&(n.min(2)>60)&(np.abs(n[...,2]-n[...,0])<38)&(up.min(2)>90)
z=cv2.dilate(z.astype(np.uint8),np.ones((5,5)));a=soft(z,.8);carry('son',np.clip(n*(1-a)+7*a,0,255).astype(np.uint8))
# Pochettino: real background where the coat tails were, one trouser colour
n=F['poch'].astype(np.float32);bg=cv2.imread('../poch/bg.png').astype(np.float32);m=cv2.dilate(M(11).astype(np.uint8),np.ones((45,45)))>0;yy=np.arange(H)[:,None]
b=lambda x:cv2.GaussianBlur(x,(0,0),2);like=(np.abs(b(n)-b(bg)).sum(2)<120)&m&(yy>520*k)&(yy<741*k)&~M(10)&((b(bg).max(2)>100)|~cv2.erode(M(11).astype(np.uint8),np.ones((61,61))).astype(bool)&(b(n).max(2)>100));like=cv2.morphologyEx(like.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9)));like=cv2.erode(like,np.ones((3,3)));a=soft(like,1.5);n=n*(1-a)+bg*a
y0=json.load(open('crops.json'))['poch'][3];me=M(11);sh=cv2.imread('mask/11_shoe.png',0)>127;dark=b(n).max(2)<110
hi=dark&me&(yy>y0-260)&(yy<y0-60);lo=me&(yy>y0+25)&(yy<y0+90);h,l=np.median(n[hi],0),np.median(n[lo],0);print('trousers',h.round(),l.round())
low=cv2.erode((me&~sh).astype(np.uint8),np.ones((3,3)));r=np.clip((yy-(y0-2))/6.,0,1);a=(soft(low,1.2)[...,0]*r)[...,None];t=n*np.clip(h/np.maximum(l,1),.5,2.6);n=n*(1-a)+np.clip(t,0,255)*a
F['poch']=np.clip(n,0,255).astype(np.uint8)
for q in order:cv2.imwrite(f'full/{q}_real.png',F[q])
cv2.imwrite('final.png',F['poch']);f=F['poch']
g=lambda x0,y0,x1,y1,w:cv2.resize(f[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],(w,int(w*(y1-y0)/(x1-x0))),interpolation=3)
A=np.hstack([g(800,560,1040,800,900),g(1140,540,1290,690,900)]);cv2.imwrite('../a1.jpg',np.vstack([A,g(1400,520,1790,930,1800)]))
