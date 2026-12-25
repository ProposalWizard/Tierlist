# pick from badges_c (by eye, 25 Dec 2026), and take white boxes off three badges
import cv2,numpy as np,glob,os
B='/home/user/Tierlist/.recordings/wn50/';X={"Boavista SC":1,"Patro Eisden Maasmechelen":5,"Central Coast Mariners":4}
ks={os.path.basename(f).rsplit('_',1)[0] for f in glob.glob(B+'badges_c/*.png')}
def rgba(i): return i if i.shape[2]==4 else np.dstack([i,np.full(i.shape[:2],255,np.uint8)])
def unbox(i):
    b=cv2.copyMakeBorder(i[...,:3].copy(),1,1,1,1,cv2.BORDER_CONSTANT,value=(255,255,255));b[0]=255;m=np.zeros((b.shape[0]+2,b.shape[1]+2),np.uint8)
    cv2.floodFill(b,m,(0,0),0,(14,)*3,(14,)*3,4|cv2.FLOODFILL_MASK_ONLY|(255<<8));a=255-m[2:-2,2:-2];a=cv2.erode(a,np.ones((3,3)));a=cv2.GaussianBlur(a,(0,0),1);i=i.copy();i[...,3]=np.minimum(i[...,3],a);return i
for k in ks: 
    i=rgba(cv2.imread(f"{B}badges_c/{k}_{X.get(k,0)}.png",-1))
    if k=='Novara': i=unbox(i)
    cv2.imwrite(f"{B}badges/{k}.png",i)
for k in ('Aktobe','Phoenix Rising'):
    f=[g for g in glob.glob(B+'badges/*.png') if k in g];print(f)
    for g in f: i=rgba(cv2.imread(g,-1));i[i[...,3]<5]=(255,255,255,255);cv2.imwrite(g,unbox(i))
import sys;sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50');import plan
from choose import CH
for t in CH:
    if t in plan.HARRY or t in plan.N or t in plan.K:
        try:
            for i,n,c,s,a in plan.plan(t)[1]:
                if s!='grey' and not os.path.exists(f"{B}badges/{c}.png"): print('NO BADGE',t,n,c)
        except Exception as e: print(t,repr(e))
