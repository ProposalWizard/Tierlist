"""Put ONLY one player's new kit from an AI-edited crop into the photo; faces, hands and everyone else stay original.
aikit.py <k> <edited.png> x0,y0,x1,y1   (crop in source-photo pixels) -> full/<k>_real.png"""
import cv2,sys,numpy as np
k,f=sys.argv[1:3];x0,y0,x1,y1=[int(v)*4 for v in sys.argv[3].split(',')];sl=np.s_[y0:y1,x0:x1]
out=cv2.imread(f'full/{k}.png');up=cv2.imread('up.png');u=up[sl];h,w=u.shape[:2];N=cv2.resize(cv2.imread(f),(w,h),interpolation=cv2.INTER_CUBIC)
rd=lambda n:cv2.imread(f'mask/{n}.png',0)[sl]
me=rd(k+'_all');oth=np.zeros((h,w),np.uint8)
for o in('ret','mun','fen','rma','che','flu','cry','ahl','fla','ars','sje'):
    if o!=k:oth=np.maximum(oth,rd(o+'_all'))
# line the edit up with the photo using everything that is NOT his kit
kit=np.maximum.reduce([rd(f'{k}_{q}') for q in('shirt','shorts','socks')])
g=lambda a:cv2.GaussianBlur(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY),(0,0),2)
free=((cv2.dilate(kit,np.ones((25,25)))==0)*255).astype(np.uint8)
try:
    _,M=cv2.findTransformECC(g(u),g(N),np.eye(2,3,dtype=np.float32),cv2.MOTION_AFFINE,(3,120,1e-6),free,5);N=cv2.warpAffine(N,M,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE);print('align',M.round(3).tolist())
except cv2.error as e:print('no align',e)
np.save(f'ref/{k}_N.npy',N)
hs=cv2.cvtColor(u,cv2.COLOR_BGR2HSV);skin=((hs[...,0]<22)|(hs[...,0]>170))&(hs[...,1]>45)&(hs[...,2]>60)
d=np.abs(cv2.GaussianBlur(N,(0,0),2).astype(int)-cv2.GaussianBlur(u,(0,0),2)).sum(2)
near=cv2.dilate(np.maximum(kit,me),np.ones((9,9)))>0
a=((kit>128)|(near&(d>60)&(oth<128))).astype(np.uint8);a[oth>=128]=0
for b in sys.argv[4:]:          # keep=x0,y0,x1,y1 : leave the original there (face, hands)
    q,v=b.split('=');p=np.array([int(z)*4 for z in v.split(',')]);X0,Y0,X1,Y1=p-[x0,y0,x0,y0];a[max(Y0,0):Y1,max(X0,0):X1]=dict(keep=0,use=1)[q]
a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((5,5)));a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9)));a[oth>=128]=0
A=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.3)[...,None]
out[sl]=np.clip(out[sl]*(1-A)+N*A,0,255).astype(np.uint8);cv2.imwrite(f'full/{k}_real.png',out)
v=out[sl];r=u.copy();r[a>0]=(r[a>0]*.5+np.array([0,0,128])).astype(np.uint8);cv2.imwrite('ref/ai.jpg',np.hstack([N,r,v]))
