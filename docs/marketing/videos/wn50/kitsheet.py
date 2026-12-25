# kitsheet.py out.jpg team ... : newest kit picture of each team, 2 a row, names written under each changed man for checking
import cv2,glob,json,sys,numpy as np
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50')
import plan
F=json.load(open('master/faces.json'));T=[]
for k in sys.argv[2:]:
    g=sorted(glob.glob(f'edit/{k}_*.png'))[-1];i=cv2.imread(g);s=980/i.shape[1];i=cv2.resize(i,(980,650),interpolation=3)
    for n,nm,c,st,a in plan.plan(k)[1]:
        x,y,w,h=[v*s for v in F[k]['faces'][n]];t=plan.KIT[c][0] if st=='kit' else ('=' if st=='same' else 'x')
        p=(int(x-10),int(y-3));cv2.putText(i,t,p,0,.45,(0,0,0),4);cv2.putText(i,t,p,0,.45,(0,255,255),1)
    cv2.putText(i,g[5:-4],(8,640),0,.8,(255,255,255),2);T.append(i)
if len(T)%2: T.append(np.zeros_like(T[0]))
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(T[j:j+2]) for j in range(0,len(T),2)]),[1,88])
