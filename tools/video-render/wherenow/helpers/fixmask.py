"""fixmask.py : (in a team folder) repairs outlines by hand. fix.json = [[man, [[x,y]...], "take"|"fill"]] in people.jpg pixels.
take = these pixels are his, whoever had them; fill = only pixels nobody has yet. Grass (green) is always left out unless a 4th value "all" is given. Keeps the first outlines in mask/raw0/ and redraws people.jpg. Safe to run again."""
import cv2,json,os,shutil,numpy as np
up=cv2.imread('up.png');H,W=up.shape[:2];s=W/1500;n=len(json.load(open('auto.json')));os.makedirs('mask/raw0',exist_ok=True)
for i in range(n):
    if not os.path.exists(f'mask/raw0/{i}.png'):shutil.copy(f'mask/{i}_all.png',f'mask/raw0/{i}.png')
M=[cv2.imread(f'mask/raw0/{i}.png',0)>0 for i in range(n)];h=cv2.cvtColor(cv2.GaussianBlur(up,(0,0),1.5),cv2.COLOR_BGR2HSV);gr=(h[...,0]>38)&(h[...,0]<92)&(h[...,1]>45)
for f in json.load(open('fix.json')):
    t=np.zeros((H,W),np.uint8);cv2.fillPoly(t,[(np.array(f[1])*s).astype(int)],1);t=t>0
    if len(f)<4:t&=~gr
    if f[2]=='fill':t&=~np.any(M,0)
    if f[2]=='take':
        for i in range(n):M[i]&=~t
    if f[2]!='cut':M[f[0]]|=t
    else:M[f[0]]&=~t
V=(up*.5).astype(np.uint8)
for i in range(n):
    m=cv2.morphologyEx(M[i].astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7)));o=np.any([M[j] for j in range(n) if j!=i],0);m=(m>0)&~o;cv2.imwrite(f'mask/{i}_all.png',m*np.uint8(255));c=np.array(cv2.cvtColor(np.uint8([[[i*180//n,230,255]]]),54)[0,0],float);V[m]=(up[m]*.5+c*.4).clip(0,255)
cv2.imwrite('people2.jpg',cv2.resize(V,(1500,int(H*1500/W)),interpolation=3))
