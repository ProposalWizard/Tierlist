"""cl.py team name x0 y0 x1 y1 [x0 y0 x1 y1 ...] : wipe the old crest out of in/<name>.png (768x1008 pixels) before the edit, so klein cannot keep it"""
import cv2,sys,numpy as np
t,k=sys.argv[1:3];b=list(map(int,sys.argv[3:]));f=f'{t}/in/{k}.png';a=cv2.imread(f);m=np.zeros(a.shape[:2],np.uint8)
for i in range(0,len(b),4):m[b[i+1]:b[i+3],b[i]:b[i+2]]=255
cv2.imwrite(f,cv2.inpaint(a,m,7,cv2.INPAINT_TELEA))
