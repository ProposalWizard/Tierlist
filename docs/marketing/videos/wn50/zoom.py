# close-ups of the ORIGINAL photos (never the AI version) to read shirt and shorts numbers
import cv2,json,sys,numpy as np
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50')
from names import N
D=json.load(open('photos.json'));ks=[k for k in D if k not in N];rows=[]
for k in ks:
    im=cv2.imread(f'photos/{k}.png');F=np.array(D[k]['faces'],float)[:,:4];h=np.median(F[:,3])
    x0=max(0,int(F[:,0].min()-2*h));x1=min(im.shape[1],int((F[:,0]+F[:,2]).max()+2.2*h));y0=max(0,int(F[:,1].min()-.6*h));y1=min(im.shape[0],int(F[:,1].max()+6.3*h))
    c=im.copy()
    for i,f in enumerate(F): cv2.putText(c,str(i),(int(f[0]),int(f[1])-2),0,h/45,(0,0,0),max(3,int(h/9)));cv2.putText(c,str(i),(int(f[0]),int(f[1])-2),0,h/45,(0,255,255),max(1,int(h/22)))
    c=c[y0:y1,x0:x1];c=cv2.resize(c,(1900,round(c.shape[0]*1900/c.shape[1])),interpolation=cv2.INTER_CUBIC);cv2.putText(c,k,(10,c.shape[0]-15),0,1.4,(0,0,0),9);cv2.putText(c,k,(10,c.shape[0]-15),0,1.4,(255,255,255),3);rows.append(c)
for n in range(0,len(rows),2): cv2.imwrite(f'zoom/z{n//2:02d}.jpg',np.vstack(rows[n:n+2]),[1,85])
