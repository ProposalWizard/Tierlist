"""norm.py <team> <src.jpg> <y0> <y1> [x0 x1 top bottom]: team folder, up.png scaled so the team is 1880 px tall (y in 1500-wide pixels). Crop optional."""
import cv2,sys,os,shutil
t,s=sys.argv[1:3];v=[float(x) for x in sys.argv[3:]];a=cv2.imread(s);k=a.shape[1]/1500
for d in('mask','full','ref','in','edit'):os.makedirs(f'{t}/{d}',exist_ok=True)
if not os.path.exists(t+'/m'):os.symlink('../../wherenow/m',t+'/m')
g=1880/((v[1]-v[0])*k)
if len(v)>2:a=a[int(v[4]*k):int(v[5]*k),int(v[2]*k):int(v[3]*k)]
b=cv2.resize(a,None,fx=g,fy=g,interpolation=cv2.INTER_LANCZOS4 if g>1 else cv2.INTER_AREA)
if g>1.3:b=cv2.addWeighted(b,1.35,cv2.GaussianBlur(b,(0,0),2.2),-.35,0)
cv2.imwrite(t+'/up.png',b);print(t,'scale',round(g,2),b.shape,'units',b.shape[1]//4,b.shape[0]//4)
