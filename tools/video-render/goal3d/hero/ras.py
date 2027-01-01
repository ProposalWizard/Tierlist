import numpy as np
from numba import njit
@njit(cache=True)
def raster(X,F,w,h):
    """X: n,3 pixel x,y and depth (bigger = nearer) -> triangle id, barycentrics"""
    Z=np.full((h,w),-1e18);I=np.full((h,w),-1,np.int32);B=np.zeros((h,w,3))
    for f in range(len(F)):
        a,b,c=X[F[f,0]],X[F[f,1]],X[F[f,2]];d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-12:continue
        x0=max(0,int(np.floor(min(a[0],b[0],c[0]))));x1=min(w-1,int(np.ceil(max(a[0],b[0],c[0]))));y0=max(0,int(np.floor(min(a[1],b[1],c[1]))));y1=min(h-1,int(np.ceil(max(a[1],b[1],c[1]))))
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px,py=x+.5,y+.5;u=((b[0]-px)*(c[1]-py)-(c[0]-px)*(b[1]-py))/d;v=((c[0]-px)*(a[1]-py)-(a[0]-px)*(c[1]-py))/d;t=1-u-v
                if u<-1e-6 or v<-1e-6 or t<-1e-6:continue
                z=u*a[2]+v*b[2]+t*c[2]
                if z>Z[y,x]:Z[y,x]=z;I[y,x]=f;B[y,x,0]=u;B[y,x,1]=v;B[y,x,2]=t
    return Z,I,B
def normals(P,F):
    n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);N=np.zeros_like(P)
    for k in range(3):np.add.at(N,F[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
