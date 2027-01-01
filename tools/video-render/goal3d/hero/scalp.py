import sys;S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/');sys.path.insert(0,S)
from h4 import *
C=np.array([0,1.72,.05]);a=np.array([0,.03,.1]);a=a/np.linalg.norm(a);up=np.array([0,1,0])-a*a[1];up/=np.linalg.norm(up);rt=np.array([1.,0,0])
def polar(P):
    d=P-C;r=np.linalg.norm(d,axis=1);d=d/r[:,None];th=np.arccos(np.clip(d@a,-1,1));ph=np.arctan2(d@rt,d@up);return ph,th,r
def direc(ph,th):return np.cos(th)[...,None]*a+np.sin(th)[...,None]*(np.cos(ph)[...,None]*up+np.sin(ph)[...,None]*rt)
NP,NT=1440,720 # quarter degrees
ph,th,r=polar(PW);ear=(abs(PW[:,0])>.066)&(PW[:,1]>1.62)&(PW[:,1]<1.772)&(PW[:,2]<.085)&(PW[:,2]>-.04)
Fk=FW[~ear[FW].any(1)];f3=[];px=(np.degrees(ph)+180)*4;py=np.degrees(th)*4
sp=np.ptp(px[Fk],axis=1)<700;Z,I,B=raster(np.stack([px,py,r],1),Fk[sp],NP,NT);R=np.where(I>=0,Z,0).astype(np.float32)
yy,xx=np.where(R>0);rg=np.random.default_rng(2);hole=(R==0);near=cv2.dilate(hole.astype(np.uint8),np.ones((41,41),np.uint8))[yy,xx]>0;pk=np.where(near&(yy>100)&(yy<640)&(abs(xx-720)<560))[0];pk=rg.choice(pk,min(1500,len(pk)),replace=False)
fl=RBFInterpolator(np.c_[xx[pk],yy[pk]],R[yy[pk],xx[pk]],kernel='thin_plate_spline',smoothing=1,neighbors=60);hy,hx=np.where(hole[::4,::4]);small=R[::4,::4].copy();small[hy,hx]=fl(np.c_[hx*4,hy*4]);big=cv2.resize(small,(NP,NT));R=np.where(hole,big,R).astype(np.float32);R=np.clip(R,.05,.14)
R=cv2.GaussianBlur(R,(0,0),5)
if __name__=='__main__':
    np.save(S+'scalpR.npy',R);tx=np.load(S+'tex.npy').astype(np.float32);P_,T_=np.meshgrid((np.arange(NP)+.5)/4-180,(np.arange(NT)+.5)/4);X=C+direc(np.radians(P_),np.radians(T_))*R[...,None];u=cyl.uv(X.reshape(-1,3)).reshape(NT,NP,2);m=cv2.remap(tx,(u[...,0]*sz).astype(np.float32),(u[...,1]*sz).astype(np.float32),cv2.INTER_LINEAR)
    im=m[:,240:1200].clip(0,255).astype(np.uint8).copy()
    for g in range(-120,121,20):cv2.putText(im,str(g),(int((g+180)*4-240),20),0,.5,(0,255,0));cv2.line(im,(int((g+180)*4-240),0),(int((g+180)*4-240),719),(0,90,0),1)
    for g in range(0,180,20):cv2.putText(im,str(g),(2,g*4+12),0,.5,(255,255,0));cv2.line(im,(0,g*4),(959,g*4),(80,80,0),1)
    Image.fromarray(im).resize((1440,1080)).save(S+'polar.jpg',quality=92)
