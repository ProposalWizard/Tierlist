import sys,cv2,numpy as np;sys.path.insert(0,'yp');from clubs import C,FILE
S=[]
for k in C:
    a=cv2.imread(f'badges/{FILE.get(k,k)}.png',-1);a=cv2.resize(a,(110,110));a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)]) if a.shape[2]==3 else a
    a=(a[...,:3]*(a[...,3:]/255.)+90*(1-a[...,3:]/255.)).astype(np.uint8);a=cv2.copyMakeBorder(a,2,22,2,2,0);cv2.putText(a,C[k][0].encode('ascii','ignore').decode()[:15],(2,128),0,.4,(0,255,255),1);S.append(a)
S+=[np.zeros_like(S[0])]*(-len(S)%14);cv2.imwrite('v1.jpg',np.vstack([np.hstack(S[i:i+14]) for i in range(0,len(S),14)]))
