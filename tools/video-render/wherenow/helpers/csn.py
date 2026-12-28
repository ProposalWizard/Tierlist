import re,cv2,numpy as np,os,sys
tags=sys.argv[2:];S=[]
for l in open('hunt/log.txt'):
    m=re.match(r'hunt/((\S+)_\d+)\.jpg (\d+)x(\d+) faces (\d+) size (\d+)',l)
    if m and m[2] in tags and int(m[5])<=15 and int(m[3])/int(m[4])<2.4:S.append((m[1],m[3],m[6]))
P=[];K=[]
for n,w,s in S:
    im=cv2.imread(f'hunt/{n}.jpg')
    if im is None:continue
    im=cv2.resize(im,(360,int(360*im.shape[0]/im.shape[1])))[:240];c=np.zeros((240,360,3),np.uint8);c[:im.shape[0]]=im;q=cv2.resize(im,(16,9)).astype(int)
    if any(abs(q-k).mean()<5 for k in K):continue
    K.append(q);cv2.putText(c,f'{n} {w} f{s}',(4,235),0,.5,(0,255,255),2);P.append(c)
P+=[np.zeros((240,360,3),np.uint8)]*(-len(P)%5);print(len(P));cv2.imwrite(sys.argv[1],np.vstack([np.hstack(P[a:a+5]) for a in range(0,len(P),5)]))
