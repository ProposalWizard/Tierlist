"""The roar: the body's head has a real mouth pocket behind the lips, so the jaw just has to turn. mouth.npz: how far each head point goes with the jaw, which triangles are the inside of the mouth, teeth and tongue.
openup(v, w, m) moves points for an opening m (0 shut .. 1 roaring). Run after parts.py."""
import numpy as np;from ras import raster
import os;D=os.environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')
LIP,CX,HIN,MAX=1.6640,.0265,(1.678,.030),np.radians(15)
ss=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
def jaw(v,low=None):
    """low = belongs to the lower lip. In the middle the lips part fully, at the corners both go half way, and that half way fades out over the cheek"""
    x,y,z=abs(v[:,0]),v[:,1],v[:,2];low=y<LIP if low is None else low;c=np.clip(x/.025,0,1)**2.6*.5;f=c*(1-ss(0,.030+.25*np.clip(x-.025,0,.04),abs(y-LIP)));w=np.where(low,1-f,f)
    w*=np.where(y<1.632,ss(.050,.112,z+np.clip(y-1.60,-.05,.03)*.6),1)*ss(.015,.085,z);return w*(1-ss(.055,.085,x)*.55)
def openup(v,w,m):
    if m<=0:return v
    a=MAX*m*w;y,z=v[:,1]-HIN[0],v[:,2]-HIN[1];o=v.copy();o[:,1]=HIN[0]+y*np.cos(a)-z*np.sin(a);o[:,2]=HIN[1]+y*np.sin(a)+z*np.cos(a)
    near=np.exp(-((v[:,1]-LIP)/.022)**2)*ss(.10,.14,v[:,2]);o[:,0]*=1-.10*m*near;up=(1-w)*np.exp(-((v[:,1]-LIP-.006)/.014)**2)*np.exp(-(v[:,0]/.030)**2)*ss(.12,.15,v[:,2]);o[:,1]+=.0035*m*up;return o
def sides(v,t):
    """the lips touch, so height alone cannot tell upper from lower: follow the mesh. Near the lips it falls into an upper and a lower piece"""
    import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
    k=np.unique(np.round(v*2e5).astype(int),axis=0,return_inverse=True)[1].ravel();n=k.max()+1;T=k[t];P=np.zeros((n,3));P[k]=v;e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);bad=[]
    for cx in np.arange(.0275,.018,-.0005):
        R=(abs(P[:,0])<cx)&(P[:,2]>.135)&(abs(P[:,1]-LIP)<.013);q=e[R[e].all(1)];l=cc(sp.coo_matrix((np.ones(len(q)),q.T),(n,n)),False)[1];c=np.unique(l[R]);up={j for j in c if P[(l==j)&R][:,1].max()>LIP+.011};lo={j for j in c if P[(l==j)&R][:,1].min()<LIP-.011}
        if not up&lo:break
    print('lips part up to',round(cx,4),'pieces',len(up),len(lo));m=R[k];lu=np.isin(l[k],list(up));ll=np.isin(l[k],list(lo));low=v[:,1]<LIP;low[m&lu]=False;low[m&ll]=True;return low
def arch(y0,y1,zf,wid,n=14):
    """a row of teeth: small rounded blocks on a curve"""
    V,F=[],[];xs=np.linspace(-wid,wid,n+1)
    for a,b in zip(xs[:-1],xs[1:]):
        g=(b-a)*.05;u=np.linspace(0,1,7);v_=np.linspace(0,1,6);X,Y=np.meshgrid(u,v_);x=a+g+(b-a-2*g)*X;e=(1-abs(2*X-1)**4)*(1-abs(2*Y-1)**6);yy=y0+(y1-y0)*(Y*(1-.05*abs(2*X-1)**3)+0);z=zf-26*x**2-.0012*(1-e);k=len(V)*0+sum(len(q) for q in V);V.append(np.stack([x,yy,z],-1).reshape(-1,3));I=np.arange(42).reshape(6,7)+k;q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4);F+=[q[:,[0,1,2]],q[:,[0,2,3]]]
    return np.vstack(V),np.vstack(F)
if __name__=='__main__':
    h=np.load(D+'head.npz');v,t,Wh=h['v'],h['t'],h['W'];w=jaw(v,sides(v,t));sc=6000;wp,hp=700,700;X=np.stack([v[:,0]*sc+wp/2,(1.70-v[:,1])*sc,v[:,2]],1);Z,_,_=raster(X,t,wp,hp);xi,yi=X[:,0].astype(int),X[:,1].astype(int);ok=(xi>=0)&(xi<wp)&(yi>=0)&(yi<hp);ins=np.zeros(len(v),bool);ins[ok]=v[ok,2]<Z[yi[ok],xi[ok]]-.0016;ins&=(abs(v[:,0])<.048)&(v[:,1]>np.where(abs(v[:,0])>.027,1.648,1.626))&(v[:,1]<1.692)&(v[:,2]>.04)
    inside=ins[t].sum(1)>=3;print('inside',ins.sum(),inside.sum())
    a,fa=arch(1.6580,1.6725,.1565,.022);b,fb=arch(1.6540,1.6632,.1535,.019,12);th,ph=np.meshgrid(np.linspace(0,np.pi,18),np.linspace(0,2*np.pi,25));to=np.stack([.019*np.sin(th)*np.cos(ph),1.6465+.0085*np.sin(th)*np.sin(ph)-.0,.118+.028*np.cos(th)],-1);I=np.arange(18*25).reshape(25,18);q=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
    to=to.reshape(-1,3);hb=Wh[np.argmax(v[:,1])];tv=np.vstack([a,b]);tf=np.vstack([fa,fb+len(a)]);np.savez(D+'mouth.npz',w=w,inside=inside,tv=tv,tt=tf,tw=np.r_[np.zeros(len(a)),np.ones(len(b))],gv=to,gt=np.vstack([q[:,[0,2,1]],q[:,[0,3,2]]]),hb=hb)
