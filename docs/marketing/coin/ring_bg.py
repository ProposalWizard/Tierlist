# stills of the ring filter on candidate backgrounds: python3 ring_bg.py <key> <t> img1 img2 ...  -> .recordings/bgs/pick.jpg
import sys,runpy,cv2,numpy as np
key,t=sys.argv[1],float(sys.argv[2]);imgs=sys.argv[3:];sys.argv=['ring_coin.py',key,'none']
G=runpy.run_path(__file__.replace('ring_bg.py','ring_coin.py'),run_name='ring');F=G['F'];j=G['RingJob'](G['K']);d=G['Ring'](j);out=[]
def cover(p):
    im=cv2.imread(p);h,w=im.shape[:2];k=max(1080/w,1920/h);im=cv2.resize(im,(int(w*k)+1,int(h*k)+1),interpolation=cv2.INTER_AREA);y=(im.shape[0]-1920)//2;x=(im.shape[1]-1080)//2;return im[y:y+1920,x:x+1080].copy()
for n,p in enumerate(imgs,1):
    d.bg=cover(p);f=d.frame(int(t*F.FPS));cv2.putText(f,str(n),(40,130),cv2.FONT_HERSHEY_SIMPLEX,4,(0,0,0),18);cv2.putText(f,str(n),(40,130),cv2.FONT_HERSHEY_SIMPLEX,4,(255,255,255),8);out.append(cv2.resize(f,(540,960),interpolation=cv2.INTER_AREA))
cv2.imwrite(__file__.split('/docs/')[0]+'/.recordings/bgs/pick.jpg',np.hstack(out),[cv2.IMWRITE_JPEG_QUALITY,90])
