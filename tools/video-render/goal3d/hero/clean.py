"""After run.sh: white specks where the shorts show through a shirt fold are painted over with the red round them. Only tiny spots wholly inside red, below the sponsor."""
import numpy as np,cv2,glob,sys
D=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'r/');n0=0
for f in range(int(sys.argv[1]),int(sys.argv[2])):
    p=D+f'h{f:04d}.png';im=cv2.imread(p,-1);a=im[...,:3].astype(int);al=im[...,3];b,g,r=a[...,0],a[...,1],a[...,2]
    yy=np.where((al>200).any(1))[0];H=yy[-1]-yy[0];white=(al>200)&(g>70)&(b>75);n,l,st,_=cv2.connectedComponentsWithStats(white.astype(np.uint8));red=(r>90)&(g<70)&(b<85)&(al>200)
    zone=red.copy();zone[:int(yy[0]+.28*H)]=0;zone[int(yy[0]+.5*H):]=0;cx=np.where(zone)[1].mean()
    sw=[(abs(st[k,0]+st[k,2]/2-cx),k) for k in range(1,n) if 600<st[k,4]<5000 and 25<st[k,3]<90 and 25<st[k,2]<90 and .15<(st[k,1]-yy[0])/H<.45]  # the sponsor's round mark
    if not sw or min(sw)[0]>60:print('skipped',f);continue
    k=min(sw)[1];lo=st[k,1]+st[k,3]*2.75
    m=np.zeros_like(al)
    for k in range(1,n):
        x,y,w,h,ar=st[k]
        if ar>700 or y<lo or y>yy[0]+.66*H:continue
        q=(slice(y-5,y+h+5),slice(max(0,x-5),x+w+5));s=(l[q]==k);ring=cv2.dilate(s.astype(np.uint8),np.ones((7,7)))>0;ring&=~white[q]
        if red[q][ring].mean()>.9:m[q]|=(s*255).astype(np.uint8)
    if m.any():n0+=1;m=cv2.dilate(m,np.ones((5,5)));out=cv2.inpaint(im[...,:3],m,4,cv2.INPAINT_TELEA);im[...,:3]=out;cv2.imwrite(p,im)
print('frames cleaned',n0)
