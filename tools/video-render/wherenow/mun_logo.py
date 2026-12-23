import cv2,numpy as np
a=cv2.imread('out_mun_7.png');x0,x1,y0,y1=192,280,484,542;w,h=x1-x0,y1-y0
src=a[y0-2:y1-2,290:290+w].copy();b=cv2.seamlessClone(src,a,np.full((h,w),255,np.uint8),((x0+x1)//2,(y0+y1)//2),cv2.NORMAL_CLONE)
r=cv2.imread('../wherenow/ref/mun_a.jpg')[560:630,378:470].astype(np.float32)
al=np.clip((r[...,1]-70)/110,0,1);s=62/78;al=cv2.resize(al,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);H,W=al.shape
M=cv2.getRotationMatrix2D((W/2,H/2),0,1);X,Y=199,490
t=b[Y:Y+H,X:X+W].astype(np.float32);b[Y:Y+H,X:X+W]=(t*(1-al[...,None])+np.array([236,236,240.])*al[...,None]).astype(np.uint8)
cv2.imwrite('fix_mun.png',b);cv2.imwrite('z.png',cv2.resize(b[440:700,150:470],None,fx=3,fy=3,interpolation=3))
