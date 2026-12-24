"""topfix.py ext.jpg orig.jpg T x0,x1,dx ... : top strip = mirrored crowd; where a head reaches up (x0..x1) take the crowd dx to the side"""
import cv2,sys,numpy as np
c=cv2.imread(sys.argv[1]).astype(np.float32);a=cv2.imread(sys.argv[2]).astype(np.float32);T=int(sys.argv[3]);W=a.shape[1];s=a[:T][::-1].copy()
for q in sys.argv[4:]:
    x0,x1,dx=[int(v) for v in q.split(',')];m=np.zeros((T,W),np.float32);m[:,x0:x1]=1;m=cv2.GaussianBlur(m,(0,0),5)[...,None];s=s*(1-m)+np.roll(s,-dx,1)*m
c[:T]=s;cv2.imwrite(sys.argv[1],np.clip(c,0,255).astype(np.uint8),[1,97])
