"""crest.py : real crest from the shirt photo onto an edit, when klein drew the wrong one.
rub(img,box): per column blend from the row above to the row below (keeps upright stripes).
put(img,kit,poly,cx,cy,w,angle): cut poly out of the kit photo, w px wide, centre cx,cy."""
import cv2,numpy as np
def rub(a,b):
    x0,y0,x1,y1=b;t=a[y0-4:y0,x0:x1].astype(float).mean(0);u=a[y1:y1+4,x0:x1].astype(float).mean(0);k=np.linspace(0,1,y1-y0)[:,None,None]
    f=t*(1-k)+u*k+np.random.default_rng(1).normal(0,1.5,(y1-y0,x1-x0,1));m=np.zeros((y1-y0,x1-x0),np.float32);m[2:-2,2:-2]=1;m=cv2.GaussianBlur(m,(0,0),1)[...,None]
    a[y0:y1,x0:x1]=np.clip(a[y0:y1,x0:x1]*(1-m)+f*m,0,255)
def put(a,kit,poly,cx,cy,w,ang=0,gain=1):
    p=np.array(poly,float);S=4;x0,y0=p.min(0);x1,y1=p.max(0);s=w*S/(x1-x0);H,W=a.shape[:2]
    M=cv2.getRotationMatrix2D(((x0+x1)/2,(y0+y1)/2),ang,s);M[:,2]+=[cx*S-(x0+x1)/2,cy*S-(y0+y1)/2]
    m=np.zeros(kit.shape[:2],np.uint8);cv2.fillPoly(m,[np.int32(p)],255)
    X0,Y0=int(cx-w),int(cy-w);M[:,2]-=[X0*S,Y0*S];n=2*w*S
    c=cv2.resize(cv2.warpAffine(kit,M,(n,n),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),(2*w,2*w),interpolation=cv2.INTER_AREA)
    q=cv2.resize(cv2.warpAffine(m,M,(n,n)),(2*w,2*w),interpolation=cv2.INTER_AREA)[...,None]/255.
    r=a[Y0:Y0+2*w,X0:X0+2*w];r[:]=np.clip(r*(1-q)+c*gain*q,0,255)
def ell(cx,cy,rx,ry,ang=0):return cv2.ellipse2Poly((int(cx),int(cy)),(int(rx),int(ry)),int(ang),0,360,6).tolist()
