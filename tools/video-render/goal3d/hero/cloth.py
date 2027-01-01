"""Real cloth on his real movement: position based physics, thrown about by the body, never stretched, never through the skin.
python3 cloth.py A|B   A = the second before the strike (60 a second), B = the celebration run (30 a second)"""
import json,sys,numpy as np,time
from numba import njit
from scipy.spatial import cKDTree
from ras import normals
D=__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')
b=np.load(D+'body.npz',allow_pickle=True);po=json.load(open(D+'poses.json'));assert list(b['bones'])==po['bones']
inv=np.array(po['inv']).reshape(-1,4,4).transpose(0,2,1);M=np.array(po['m']).reshape(len(po['w']),-1,4,4).transpose(0,1,3,2);SK=M@inv[None];H=po['bones'].index('Hips')
def lbs(v,W,f):
    A=np.tensordot(W,SK[f][:,:3],1);return np.einsum('nij,nj->ni',A[:,:,:3],v)+A[:,:,3]
@njit(cache=True)
def solve(x,E,L,im,k,lam_c,n):
    for _ in range(n):
        for e in range(len(E)):
            i,j=E[e,0],E[e,1];dx=x[i,0]-x[j,0];dy=x[i,1]-x[j,1];dz=x[i,2]-x[j,2];l=np.sqrt(dx*dx+dy*dy+dz*dz)+1e-12;c=(l-L[e]);s=k if c>0 else lam_c;w=im[i]+im[j]
            if w==0:continue
            q=s*c/l/w;x[i,0]-=dx*q*im[i];x[i,1]-=dy*q*im[i];x[i,2]-=dz*q*im[i];x[j,0]+=dx*q*im[j];x[j,1]+=dy*q*im[j];x[j,2]+=dz*q*im[j]
@njit(cache=True)
def collide(x,xp,id,B,Bp,N,mg,fr):
    for i in range(len(x)):
        b=id[i];d=(x[i,0]-B[b,0])*N[b,0]+(x[i,1]-B[b,1])*N[b,1]+(x[i,2]-B[b,2])*N[b,2];p=mg[i]-d
        if p>0 and p<.06:
            for c in range(3):x[i,c]+=N[b,c]*p
            for c in range(3):xp[i,c]+=((x[i,c]-xp[i,c])-(B[b,c]-Bp[b,c]))*fr
def topo(t,n):
    e=np.sort(np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1);o=np.r_[t[:,2],t[:,0],t[:,1]];U,iv=np.unique(e,axis=0,return_inverse=True);iv=iv.ravel();s=np.argsort(iv,kind='stable');a=iv[s];same=np.where(a[1:]==a[:-1])[0];bend=np.c_[o[s[same]],o[s[same+1]]];rng=np.random.default_rng(1);return rng.permutation(U),rng.permutation(bend)
KSC=(json.load(open(D+'kit.json')).get('scale',1.) if __import__('os').path.exists(D+'kit.json') else 1.)
def sim(name,seq,colliders,mg,pin,soft,sub,out_from,scale=KSC,log=True):
    g=np.load(D+name+'.npz');v,t,W=g['v'],g['t'],g['W'];n=len(v);E,Bn=topo(t,n);L=np.linalg.norm(v[E[:,0]]-v[E[:,1]],axis=1)*scale;LB=np.linalg.norm(v[Bn[:,0]]-v[Bn[:,1]],axis=1)*scale;im=np.ones(n)
    hip=lambda f:M[f][H][:3,3]*[1,0,1];dt=seq['dt']/sub;tg=lbs(v,W,seq['f'][0])-hip(seq['f'][0]);x=tg.copy();vel=np.zeros_like(x);res=[];C0=colliders(seq['f'][0])-hip(seq['f'][0]);tp=tg;t0=time.time();fr=[seq['f'][0]]*seq['settle']+list(seq['f'])
    CF=seq['CF'];wind=seq['wind'];rng=np.random.default_rng(3)
    for q,f in enumerate(fr):
        C1=colliders(f)-hip(f);t1=lbs(v,W,f)-hip(f);N1=normals(C1,CF);N0=normals(C0,CF)
        for s in range(sub):
            u=(s+1)/sub;up=s/sub;B=C0+(C1-C0)*u;Bp=C0+(C1-C0)*up;N=N0+(N1-N0)*u;T=tp+(t1-tp)*u
            vel[:,1]-=9.81*dt;vel+=(wind(f)-vel)*(1-np.exp(-seq['drag']*dt));xp=x.copy();x=x+vel*dt;x+=(T-x)*(soft*(dt*60))[:,None]
            if s%3==0:ix=cKDTree(B).query(x,workers=4)[1]
            solve(x,Bn,LB,im,.5,.42,2);solve(x,E,L,im,1.,.55,5);x+=(T-x)*pin[:,None];collide(x,xp,ix,B,Bp,N,mg,.35);vel=(x-xp)/dt*.997;vel*=.992;sp=np.linalg.norm(vel,axis=1,keepdims=True);vel*=np.minimum(1,9/np.maximum(sp,1e-9))
        C0,tp=C1,t1
        if q>=seq['settle']+out_from:res.append((x+hip(f)).astype(np.float32))
        if log and q%20==0:print(name,q,round(time.time()-t0),flush=True)
    return np.array(res)
if __name__=='__main__':
    k=sys.argv[1];w=np.array(po['w']);fs=[i for i in range(len(w)) if (w[i]<50 if k=='A' else w[i]>50)]
    if k=='A':fs=fs[20:]
    seq=dict(f=fs,dt=1/60 if k=='A' else 1/30,settle=10 if k=='A' else 12,drag=1.2,wind=lambda f:np.array([0,0,0.]));sub=8 if k=='A' else 14
    hp=np.array([M[f][H][:3,3] for f in fs]);sp=np.gradient(hp,seq['dt'],axis=0)*[1,0,1];print('speed',np.linalg.norm(sp,axis=1).round(1)[::15]);mp={f:-sp[i]*.55 for i,f in enumerate(fs)};seq['wind']=lambda f:mp[f]
    P,F,W,nm=b['P'],b['F'],b['W'],b['nm'];cache={}
    def part(no):
        m=~np.isin(nm,no);ix=np.full(len(P),-1);ix[m]=np.arange(m.sum());f=ix[F];return np.where(m)[0],f[(f>=0).all(1)]
    legs,LF=part(['skin.hand','skin.head','skin.wrist','skin.forearm','skin.uparmLow','skin.uparmTop']);trunk,TF=part(['skin.hand','skin.head'])
    def body(f):
        if f not in cache:cache[f]=lbs(P,W,f)
        return cache[f]
    ss=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1));of=len(fs)-1 if k=='A' else 0
    g=np.load(D+'shorts.npz');v=g['v'];seq['CF']=LF;pin=.6*ss(1.0,1.03,v[:,1]);so=sim('shorts',seq,lambda f:body(f)[legs],np.full(len(v),.005),pin,.02+.0*v[:,1],sub,0);sf=dict(zip(fs,so));np.save(D+f'shorts_{k}.npy',so[of:])
    gs=np.load(D+'shorts.npz');CF=np.vstack([TF,gs['t']+len(trunk)]);seq['CF']=CF;v=np.load(D+'shirt.npz')['v'];r=np.hypot(v[:,0],v[:,2]);nk=ss(1.50,1.535,v[:,1])*(r<.12);ax=abs(v[:,0]);cu=ss(.24,.27,(np.c_[ax,v[:,1:]]-[.2987,1.2503,-.0104])@np.array([.413,-.842,.35]))*(ax>.3)
    KT=json.load(open(D+'kit.json')) if __import__('os').path.exists(D+'kit.json') else {};bl=np.zeros(len(v))
    if 'sleeve' in KT:s0=np.array([.2201,1.4825,.0128]);a0=np.array([.2987,1.2503,-.0104])-s0;a0/=np.linalg.norm(a0);bl=ss(KT['sleeve']+.005,KT['sleeve']+.045,(np.c_[ax,v[:,1:]]-s0)@a0)*(ax>.22)  # the tight layer under a short sleeve moves with the skin
    sh=sim('shirt',seq,lambda f:np.vstack([body(f)[trunk],sf[f]]),np.full(len(v),.0045),np.maximum(np.maximum(.7*nk,.25*cu),bl),np.where(ax>.25,.016,.010),sub,0);np.save(D+f'shirt_{k}.npy',sh[of:]);np.save(D+f'frames_{k}.npy',np.array(fs[of:]))
