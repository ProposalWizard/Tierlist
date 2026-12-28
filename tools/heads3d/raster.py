import numpy as np, json
from PIL import Image
def load(d):
    f=lambda n,t,k:np.fromfile(f'{d}/{n}',t).reshape(-1,k)
    m=json.load(open(f'{d}/head.json'))
    return dict(P=f('pos.f32','f4',3).astype(float),N=f('nor.f32','f4',3).astype(float),UV=f('uv.f32','f4',2).astype(float),I=f('idx.u32','u4',3).astype(int),M=f('mask.u8','u1',3),J=f('joints.u16','u2',4),W=f('weights.f32','f4',4),WH=np.fromfile(f'{d}/whead.f32','f4'),meta=m)
def raster(P,I,C,ang,cx,cy,s,w,h,light=(0.4,0.6,0.7),wire=False,flat=True,N=None):
    a=np.radians(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
    Q=P@R.T; X=(Q[:,0]-cx)*s+w/2; Y=h/2-(Q[:,1]-cy)*s; Z=Q[:,2]
    im=np.full((h,w,3),150.);zb=np.full((h,w),-9.)
    L=np.array(light);L=L/np.linalg.norm(L)
    for t,(i,j,k) in enumerate(I):
        xs=X[[i,j,k]];ys=Y[[i,j,k]];x0,x1=int(max(0,xs.min())),int(min(w-1,xs.max()+1));y0,y1=int(max(0,ys.min())),int(min(h-1,ys.max()+1))
        if x0>x1 or y0>y1: continue
        d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
        if d>-1e-9 and False: continue
        if abs(d)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        u=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d;v=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d;q=1-u-v
        ok=(u>=0)&(v>=0)&(q>=0)
        if not ok.any(): continue
        z=u*Z[i]+v*Z[j]+q*Z[k]; sub=zb[y0:y1+1,x0:x1+1]; ok&=z>sub
        n=np.cross(Q[j]-Q[i],Q[k]-Q[i]);n/=np.linalg.norm(n)+1e-12
        sh=0.45+0.6*max(0,n@L); c=C[i]*sh if C.ndim==2 and len(C)==len(P) else C[t]*sh
        e=(np.minimum(np.minimum(u,v),q)<0.04) if wire else np.zeros_like(ok)
        o=im[y0:y1+1,x0:x1+1]; o[ok]=np.clip(c,0,255); o[ok&e]=np.clip(c,0,255)*0.5; sub[ok]=z[ok]
    return im.astype('u1')
def texmap(D,size,ymin=1.42):
    """per texel: rest position, normal, triangle (head only)"""
    P,N,UV,I=D['P'],D['N'],D['UV'],D['I']
    pos=np.full((size,size,3),np.nan);nor=np.zeros((size,size,3));tri=np.full((size,size),-1)
    for t,(i,j,k) in enumerate(I):
        if P[[i,j,k],1].max()<ymin: continue
        X=UV[[i,j,k],0]*size;Y=UV[[i,j,k],1]*size
        d=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
        if abs(d)<1e-6: continue
        x0,x1=int(max(0,X.min()-2)),int(min(size-1,X.max()+2));y0,y1=int(max(0,Y.min()-2)),int(min(size-1,Y.max()+2))
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        u=((Y[1]-Y[2])*(gx-X[2])+(X[2]-X[1])*(gy-Y[2]))/d;v=((Y[2]-Y[0])*(gx-X[2])+(X[0]-X[2])*(gy-Y[2]))/d;w=1-u-v
        L=np.array([np.hypot(X[1]-X[2],Y[1]-Y[2]),np.hypot(X[2]-X[0],Y[2]-Y[0]),np.hypot(X[0]-X[1],Y[0]-Y[1])])
        h=abs(d)/np.maximum(L,1e-6); m=np.minimum(np.minimum(u*h[0],v*h[1]),w*h[2])
        inside=m>=0; edge=(m>-1.6)&~inside&(tri[y0:y1+1,x0:x1+1]<0)
        ok=inside|edge
        p=u[...,None]*P[i]+v[...,None]*P[j]+w[...,None]*P[k]; n=u[...,None]*N[i]+v[...,None]*N[j]+w[...,None]*N[k]
        pos[y0:y1+1,x0:x1+1][ok]=p[ok];nor[y0:y1+1,x0:x1+1][ok]=n[ok];tri[y0:y1+1,x0:x1+1][ok]=t
    return pos,nor,tri
def textured(D,col,ang,cx,cy,s,w,h,shade=True,I=None):
    """quick unlit textured view"""
    P,UV=D['P'],D['UV'];I=D['I'] if I is None else I;S=col.shape[0]
    a=np.radians(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);Q=P@R.T
    X=(Q[:,0]-cx)*s+w/2;Y=h/2-(Q[:,1]-cy)*s;Z=Q[:,2];im=np.full((h,w,3),140.);zb=np.full((h,w),-9.);L=np.array([.35,.5,.8]);L/=np.linalg.norm(L)
    for i,j,k in I:
        if P[[i,j,k],1].max()<1.42: continue
        n=np.cross(Q[j]-Q[i],Q[k]-Q[i])
        if n[2]<=0: continue
        n/=np.linalg.norm(n)+1e-12
        xs=X[[i,j,k]];ys=Y[[i,j,k]];x0,x1=int(max(0,xs.min())),int(min(w-1,xs.max()+1));y0,y1=int(max(0,ys.min())),int(min(h-1,ys.max()+1))
        if x0>x1 or y0>y1: continue
        d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
        if abs(d)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        u=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d;v=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d;q=1-u-v
        ok=(u>=-1e-6)&(v>=-1e-6)&(q>=-1e-6);z=u*Z[i]+v*Z[j]+q*Z[k];sub=zb[y0:y1+1,x0:x1+1];ok&=z>sub
        if not ok.any(): continue
        U=u*UV[i,0]+v*UV[j,0]+q*UV[k,0];V=u*UV[i,1]+v*UV[j,1]+q*UV[k,1]
        c=col[np.clip((V*S).astype(int),0,S-1),np.clip((U*S).astype(int),0,S-1)]*((.55+.55*max(0,n@L)) if shade else 1)
        im[y0:y1+1,x0:x1+1][ok]=np.clip(c[ok],0,255);sub[ok]=z[ok]
    return im.astype('u1')
