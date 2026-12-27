"""look sheet of the chosen photos: tsheet.py keys... -> v3.jpg"""
import json,sys,cv2,numpy as np,os;sys.path.insert(0,'yp');from clubs import NOW,C
O=json.load(open('yp/pick.json'));R=[]
for k in sys.argv[1:]:
    r=[]
    for p,c,a,b in O[k]:
        v=[]
        for q in (a,b):
            im=cv2.imread(q,-1) 
            if im.shape[2]==4:im=(im[...,:3]*(im[...,3:]/255.)+110*(1-im[...,3:]/255.)).astype(np.uint8)
            im=cv2.resize(im,(140,140));cv2.putText(im,os.path.basename(q)[:-4].split('_',1)[1],(2,136),0,.42,(0,0,255),1);v.append(im)
        v.append(np.zeros((34,140,3),np.uint8));cv2.putText(v[-1],p.split()[-1].encode('ascii','ignore').decode()[:14],(2,13),0,.45,(0,255,255),1);cv2.putText(v[-1],C[NOW[p]][0].encode('ascii','ignore').decode()[:16],(2,29),0,.45,(255,255,255),1);r.append(np.vstack(v))
    r+=[np.zeros_like(r[0])]*(11-len(r));R.append(np.hstack(r))
cv2.imwrite('v3.jpg',np.vstack(R))
