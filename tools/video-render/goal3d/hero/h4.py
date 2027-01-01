import numpy as np,sys,cv2
S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/');sys.path.insert(0,S)
from ras import *
from scipy.interpolate import RBFInterpolator
from PIL import Image
def simil(A,Bq,w=None):
    w=np.ones(len(A)) if w is None else w;w=w/w.sum();a,b=(A*w[:,None]).sum(0),(Bq*w[:,None]).sum(0);U,s,Vt=np.linalg.svd(((Bq-b)*w[:,None]).T@(A-a));d=np.sign(np.linalg.det(U@Vt));R=U@np.diag([1,1,d])@Vt;k=(s*[1,1,d]).sum()/((A-a)**2*w[:,None]).sum();return k,R,b-k*R@a
z=np.load(S+'mesh.npz',allow_pickle=True);UV,F,nm,G=[z[k] for k in('UV','F','nm','G')];Q=np.load(S+'warp.npz')['Q'];X=np.load(S+'fit.npz')['X']
import cyl
hd=np.isin(nm[F[:,0]],['skin.head','skin.neck','skin.torso']);FH0=F[hd];_,FW=cyl.build(Q,FH0,None);base,FW=cyl.build(Q,FH0,None);PW=Q[base];NW=normals(PW,FW);src,UH,FH=cyl.split(PW,FW);PH=PW[src];NH=NW[src];NM=nm[base][src]
sz=2048;rad=np.hypot(PH[:,0],PH[:,2]-cyl.AX[1]);_,I,B=raster(np.stack([UH[:,0]*sz,UH[:,1]*sz,rad],1),FH,sz,sz)
# the strip past the seam wraps round
_,I2,B2=raster(np.stack([UH[:,0]*sz-sz,UH[:,1]*sz,rad],1),FH,sz,sz);w=I<0;I[w]=I2[w];B[w]=B2[w]
T=FH[I];m=I>=0;pos=(PH[T]*B[...,None]).sum(2);nor=(NH[T]*B[...,None]).sum(2);nor/=np.maximum(np.linalg.norm(nor,axis=2,keepdims=True),1e-9)
ALL=G[~np.isin(nm[G[:,0]],['brows.mh'])]
def project(f,img):
    q=np.load(S+f'lm_{f}_0.npz');c=q['c'];p=q['p'][:468]*[1,-1,-1];k,R,t=simil(X,p)
    for _ in range(4):pz=p.copy();pz[:,2]=(k*X@R.T+t)[:,2];k,R,t=simil(X,pz)
    im=np.array(Image.open(S+'im/'+f).convert('RGB').crop(tuple(c))).astype(np.float32);im=img(im) if img else im
    Y=k*X@R.T+t;rs=p[:,:2]-Y[:,:2];w=RBFInterpolator(Y[:,:2],rs,kernel='thin_plate_spline',smoothing=30);ctr=Y[:,:2].mean(0);rad=np.ptp(Y[:,1])*.62
    y=k*pos[m]@R.T+t;d=w(y[:,:2]);fa=np.clip(1.6-np.linalg.norm(y[:,:2]-ctr,axis=1)/rad,0,1)[:,None];xy=y[:,:2]+d*fa
    # what the camera can see
    h,wd=im.shape[:2];V=k*Q@R.T+t;Xs=np.stack([V[:,0],-V[:,1],V[:,2]],1);Z,_,_=raster(Xs,ALL,wd,h);px,py=xy[:,0],-xy[:,1]
    full=lambda a,bd=-1e5:(lambda q:(q.__setitem__(m,a),q)[1])(np.full((sz,sz),bd,np.float32))
    zi=cv2.remap(Z.astype(np.float32).clip(-1e6),full(y[:,0]),full(-y[:,1]),cv2.INTER_NEAREST)[m];vis=(y[:,2]>zi-.006*k).astype(float)
    col=cv2.remap(im,full(px),full(py),cv2.INTER_CUBIC)[m];face=(nor[m]@R.T)[:,2]
    O=np.zeros((sz,sz,3),np.float32);Wt=np.zeros((sz,sz),np.float32);O[m]=col;Wt[m]=np.clip((face-.12)/.6,0,1)**1.5*vis;return O,Wt,(k,R,t)
if __name__=='__main__':
    for f in('d4','d6'):
        O,W,cam=project(f,None);Image.fromarray((O*(W[...,None]>.05)).clip(0,255).astype('uint8')).resize((1000,1000)).save(S+f'bk_{f}.jpg')
    a=Image.new('RGB',(2000,1000));a.paste(Image.open(S+'bk_d4.jpg'),(0,0));a.paste(Image.open(S+'bk_d6.jpg'),(1000,0));a.save(S+'bk.jpg')
