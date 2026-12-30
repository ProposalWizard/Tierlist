import cv2,numpy as np,json
from fill import P,J
rows=[]
for s in ['new','non','lea','top','leg']:
    a,b,c,d=J[s]['toWide'];W=cv2.imread(P+s+'-wide.webp').astype(np.float64);T0=cv2.imread(P+s+'.webp').astype(np.float64);T=cv2.imread(f'bgpng/{s}.png').astype(np.float64);m=cv2.imread(f'bgpng/{s}-mask.png',0)
    M=np.array([[a*2400/1080,0,b*2400],[0,c*1029/1920,d*1029]])
    sm=lambda i:cv2.warpAffine(cv2.GaussianBlur(i,(0,0),.75),M,(2400,1029),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    t0,t=sm(T0),sm(T);mm=cv2.warpAffine(m,M,(2400,1029))
    inside=cv2.warpAffine(np.ones((1920,1080),np.uint8),M,(2400,1029))
    ring=(cv2.dilate((mm>0).astype(np.uint8),np.ones((41,41)))>0)&(mm==0)&(inside>0)
    print(s,'wide vs tall where nobody stands: mean diff',np.abs(W-t0)[ring].mean().round(1))
    f=cv2.GaussianBlur(cv2.dilate(mm,np.ones((5,5))).astype(np.float64)/255,(0,0),2)[...,None]
    o=W*(1-f)+t*f; o=np.clip(o,0,255).astype(np.uint8); cv2.imwrite(f'bgpng/{s}-wide.png',o); rows.append(np.hstack([cv2.resize(o,(1000,429)),cv2.resize(T.astype(np.uint8),(241,429))]))
cv2.imwrite('t.jpg',np.vstack(rows))
