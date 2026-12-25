# paint out stray crests / marks on kit pictures (free): vertical fill between clean cloth above and below, saved as the next version
import cv2,glob,numpy as np
def nxt(k): return len(glob.glob(f'edit/{k}_?.png'))+1
def crest(im,x0,y0,x1,y1,dx=0,band=6,up=False):
    a=im[y0-band:y0,x0:x1].astype(np.float32).mean(0);b=np.roll(im[y1:y1+band].astype(np.float32),-dx,1)[:,x0:x1].mean(0)
    if up: a=b
    H=y1-y0;out=np.zeros((H,x1-x0,3),np.float32)
    for r in range(H):
        t=(r+.5)/H;s=int(round(dx*t));out[r]=a*(1-t)+b*t if dx==0 else (np.roll(a,s,0)*(1-t)+np.roll(b,s,0)*t)
    rng=np.random.default_rng(1);out+=cv2.GaussianBlur(rng.normal(0,5,(H,x1-x0,1)).astype(np.float32),(0,0),1.2)[...,None]
    m=np.zeros((H,x1-x0),np.float32);m[5:-5,5:-5]=1;m=cv2.GaussianBlur(m,(0,0),2.5)[...,None]
    im[y0:y1,x0:x1]=(im[y0:y1,x0:x1]*(1-m)+out.clip(0,255)*m).astype(np.uint8)
if __name__=='__main__':
    im=cv2.imread('edit/monaco17_1.png');crest(im,2640,628,2730,736,0,up=True);cv2.imwrite('edit/monaco17_3.png',im)
    im=cv2.imread('edit/roma22_1.png');crest(im,1712,1158,1762,1218,0);crest(im,1530,1160,1574,1198,0);cv2.imwrite('edit/roma22_3.png',im)
    im=cv2.imread('edit/psg20_1.png');crest(im,2238,1030,2310,1128,0);cv2.imwrite('edit/psg20_2.png',im)
    im=cv2.imread('edit/brazil22_3.png');crest(im,3132,1024,3246,1146,4);cv2.imwrite('edit/brazil22_4.png',im)
    im=cv2.imread('edit/westham23_2.png');crest(im,1014,598,1096,686,0);crest(im,842,622,896,668,0);cv2.imwrite('edit/westham23_3.png',im)
