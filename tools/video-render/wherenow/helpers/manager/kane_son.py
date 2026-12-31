import cv2,numpy as np,shutil,os
for n in('kane','son'):
    if not os.path.exists(f'tot19/in/{n}_edit0.png'):shutil.copy(f'tot19/edit/{n}.png',f'tot19/in/{n}_edit0.png')
e=cv2.imread('tot19/in/kane_edit0.png').astype(np.float32);H,W=e.shape[:2];sat=(e[...,2]-e[...,1])/np.maximum(e[...,2],1);grey=(e[...,1]>52)&(sat<.62)
T=np.zeros((H,W),np.uint8);cv2.fillPoly(T,[np.array([(336,596),(463,596),(463,637),(452,637),(449,625),(440,612),(425,606),(413,606),(412,690),(418,704),(437,707),(437,718),(358,718),(358,705),(376,701),(380,690),(382,606),(365,608),(350,618),(344,637),(333,637)])],1)
B=np.zeros((H,W),np.uint8);cv2.rectangle(B,(270,612),(379,694),1,-1);cv2.rectangle(B,(414,612),(522,694),1,-1)
A=cv2.dilate(((B>0)&grey&(T==0)).astype(np.uint8),np.ones((7,7)))>0;A&=(cv2.dilate(T,np.ones((3,3)))==0)
bad=A|(cv2.dilate(T,np.ones((5,5)))>0);c=e.copy();rng=np.random.default_rng(1)
for x in range(268,524):
    ys=np.where(A[:,x])[0]
    if not len(ys):continue
    ok=np.where(~bad[600:712,x])[0]+600
    for y in ys:
        up=ok[ok<y][-5:];dn=ok[ok>y][:5]
        if len(up)<4 or up[-1]<612 and T[max(up[-1]+3,0),x]:up=dn
        if len(dn)<4:dn=up
        w=(y-up.mean())/max(dn.mean()-up.mean(),1) if up is not dn and dn.mean()>up.mean() else .5
        c[y,x]=e[up,x].mean(0)*(1-w)+e[dn,x].mean(0)*w
bl=cv2.GaussianBlur(c,(0,0),1.0);c[A]=bl[A]
S=np.zeros((H*4,W*4),np.uint8)
for x0,x1 in((336,364),(432.5,460.5)):cv2.fillPoly(S,[(np.array([(x0,653.5),(x1,653.5),(x1,677),(x0,677)])*4).astype(int)],255)
m=cv2.resize(S,(W,H),interpolation=cv2.INTER_AREA)[...,None]/255.;col=np.median(e[640:680,390:405].reshape(-1,3),0);c=c*(1-m)+col*m
cv2.imwrite('tot19/edit/kane.png',np.clip(c,0,255).astype(np.uint8))
s=cv2.imread('tot19/in/son_edit0.png');m=np.zeros(s.shape[:2],np.uint8);cv2.fillPoly(m,[np.array([(605,860),(613,851),(617,844),(622,846),(627,858),(636,867),(645,872),(643,876),(621,876),(609,866)])],1);s=cv2.inpaint(s,m,4,cv2.INPAINT_TELEA);cv2.imwrite('tot19/edit/son.png',s)
cv2.imwrite('a1.jpg',np.hstack([cv2.resize(c[380:800,170:600],None,fx=2,fy=2),cv2.resize(s[780:990,460:700],None,fx=3,fy=3)[:630,:].copy() if 0 else np.pad(cv2.resize(s[780:990,460:700],None,fx=3,fy=3),((0,210),(0,0),(0,0)))]))
