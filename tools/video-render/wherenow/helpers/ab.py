"""ab.py k x0 y0 x1 y1 : after player k's own step next to the final, big (../v.jpg)"""
import cv2,numpy as np,sys
k=sys.argv[1];x0,y0,x1,y1=map(int,sys.argv[2:6]);a=cv2.imread(f'full/{k}_real.png');b=cv2.imread('final.png');s=a.shape[1]/1500;f=900/(y1-y0)
c=lambda i:cv2.resize(i[int(y0*s):int(y1*s),int(x0*s):int(x1*s)],(int((x1-x0)*f),900))
cv2.imwrite('../v.jpg',np.hstack([c(a),c(b)]))
