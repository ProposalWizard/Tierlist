import cv2,numpy as np,sys
# cmp.py x0 y0 x1 y1 [scale] : original | final with 1500-px grid labels -> ../v.jpg
x0,y0,x1,y1=map(int,sys.argv[1:5]);s=float(sys.argv[5]) if len(sys.argv)>5 else 2.5
a=cv2.imread('up.png');k=a.shape[1]/1500;b=cv2.imread('final.png')
def c(i):
    v=cv2.resize(i[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],(int((x1-x0)*s),int((y1-y0)*s)))
    for x in range((x0+19)//20*20,x1,20):
        X=int((x-x0)*s);cv2.line(v,(X,0),(X,v.shape[0]),(255,255,255) if x%100==0 else (120,120,120),1);cv2.putText(v,str(x),(X+1,10),0,.38,(0,255,255),1)
    for y in range((y0+19)//20*20,y1,20):
        Y=int((y-y0)*s);cv2.line(v,(0,Y),(v.shape[1],Y),(255,255,255) if y%100==0 else (120,120,120),1);cv2.putText(v,str(y),(0,Y-1),0,.38,(0,255,255),1)
    return v
f=[c(a)] if len(sys.argv)>6 else [c(a),c(b)]
cv2.imwrite('../v.jpg',np.hstack(f) if (x1-x0)<(y1-y0)*1.6 else np.vstack(f))
