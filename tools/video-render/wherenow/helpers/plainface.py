"""plainface.py team [mix=1] : heads in up.png back to a plain, lightly sharpened enlargement of the photo (the AI enlarger bends the eyes of small faces). Keeps up_ai.png"""
import cv2,json,sys,os,shutil,numpy as np
t=sys.argv[1];mix=float(sys.argv[2]) if len(sys.argv)>2 else 1
if not os.path.exists(t+'/up_ai.png'):shutil.copy(t+'/up.png',t+'/up_ai.png')
u=cv2.imread(t+'/up_ai.png').astype(np.float32);H,W=u.shape[:2];s=cv2.imread(t+'/src.jpg');p=cv2.resize(s,(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32);p=np.clip(p+.4*(p-cv2.GaussianBlur(p,(0,0),2.5)),0,255)
m=np.zeros((H,W),np.uint8)
for i,a in enumerate(json.load(open(t+'/auto.json'))):
    x,y,w,h=a['face'];cv2.ellipse(m,(int(x+w/2),int(y+h/2)),(int(w*.52),int(h*.56)),0,0,360,1,-1)
m=cv2.GaussianBlur(m.astype(np.float32),(0,0),6)[...,None]*mix;cv2.imwrite(t+'/up.png',(u*(1-m)+p*m).astype(np.uint8))
