"""Big club badges for the players in real shirts: ref/bdg_<k>.png, with a white edge like a sticker so they stand clear of the sponsor.
Position and size (source-photo pixels) here; video.py pops them in."""
import cv2,numpy as np
POS={'ret':(142,322,40),'che':(397,285,46),'mun':(222,212,38),'fen':(281,303,48),'rma':(331,203,37),'flu':(451,204,37),'cry':(524,290,48),'ahl':(558,206,36),'fla':(653,288,46),'ars':(711,197,36),'sje':(780,272,48)}
if __name__=='__main__':
    for k,(x,y,z) in POS.items():
        b=cv2.imread(f'b/{k}.png',-1);ys,xs=np.where(b[...,3]>20);b=b[ys.min():ys.max()+1,xs.min():xs.max()+1].astype(np.float32);print(k,b.shape)
        f=z*4/max(b.shape[:2]);b[...,:3]*=b[...,3:]/255;b=cv2.resize(b,None,fx=f,fy=f,interpolation=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC);b=cv2.copyMakeBorder(np.clip(b,0,255),12,12,12,12,cv2.BORDER_CONSTANT)
        a=b[...,3:]/255;e=cv2.GaussianBlur(cv2.dilate(b[...,3],cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13))),(0,0),.8)[...,None]
        o=np.dstack([b[...,:3]+255*(1-a),e]);cv2.imwrite(f'ref/bdg_{k}.png',o.astype(np.uint8))
