"""Everything else he wears or is: head, raised braids on his own partings, eyes, collar, gloves, socks, boots. Saves parts.npz-files with the pull of each bone."""
import sys;S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/');sys.path.insert(0,S)
from scalp import *
import json
from garments import J,A,D
from scipy.spatial import cKDTree
import cv2
hj=json.load(open(S+'hero.json'));bn=[x['n'] for x in hj['bones']];A2=lambda k:np.array(hj[k]['a'],float).reshape(-1,hj[k]['s']);P0=A2('position');SI,SW=A2('skinIndex').astype(int),A2('skinWeight');FF=np.array(hj['index']).reshape(-1,3)
def dense(ix):
    W=np.zeros((len(ix),len(bn)))
    for k in range(4):np.add.at(W,(np.arange(len(ix)),SI[ix,k]),SW[ix,k])
    return W/W.sum(1,keepdims=True)
b=np.load(D+'body.npz',allow_pickle=True);assert list(b['bones'])==bn;HD=bn.index('Head')
# head with his skin; each point's pull from the same point of the body
m=np.isin(b['nm'],['skin.head','skin.neck'])|((b['nm']=='skin.torso')&(b['P'][:,1]>1.40));f=b['F'][m[b['F']].all(1)];u=np.unique(f);mm=np.full(len(m),-1);mm[u]=np.arange(len(u));v=b['P'][u].copy();d_,i_=cKDTree(P0).query(v);hit=d_<2e-4;v[hit]=Q[i_[hit]];s2,uu,f2=cyl.split(v,mm[f]);np.savez(D+'head.npz',v=v[s2],t=f2,uv=uu,W=b['W'][u][s2]);print('head matched',hit.sum(),len(v))
from garments import KIT
if KIT.get('hair')=='twists':
    import twists;v_,t_,c_,n_=twists.make();Wb=np.zeros((len(v_),len(bn)));Wb[:,HD]=1;np.savez(D+'braids.npz',v=v_,t=t_,col=c_,W=Wb);print('twists',n_,len(v_))
else:
    # ── braids ──
    R=np.load(S+'scalpR.npy');st=.3;ths=np.arange(20,152,st);phs=np.arange(-122,122.01,st);PP,TT=np.meshgrid(phs,ths)
    tk=[20,30,40,50,60,70,80,90,100,110,125,152];L=[[0]*12,[17,17,19,18.5,17,16,17,20,24,28,31,31],[38,38,40,36,33,31,32,40,50,59,65,64],[62,62,60,54,47,43,42,50,62,73,87,88],[78,78,76,73,68,64,61,64,76,93,110,112]]
    from scipy.interpolate import PchipInterpolator as PI_
    ln=[cv2.GaussianBlur(PI_(tk,l)(ths).astype(np.float32).reshape(-1,1),(1,0) if 0 else (1,31),0,sigmaY=8).ravel() for l in L];hl=np.interp(abs(PP),[0,18,38,48,60,70,78,90],[24.5,24.5,29,36,36,40,50,62]);rj=np.random.default_rng(7);jg=cv2.GaussianBlur(rj.normal(size=(1,PP.shape[1])).astype(np.float32),(0,0),1.6)*1.7;hl=hl+jg;end=147-2*abs(np.sin(PP*.09))
    aP=abs(PP);H=np.zeros_like(PP);COL=np.zeros(PP.shape+(3,));Ri=cv2.remap(R,((PP+180)*4).astype(np.float32),(TT*4).astype(np.float32),cv2.INTER_LINEAR);X0=C+direc(np.radians(PP),np.radians(TT))*Ri[...,None]
    inside=np.zeros_like(PP,bool);U=np.zeros_like(PP);V=np.zeros_like(PP);Kb=np.zeros_like(PP);half=np.zeros_like(PP)
    for k in range(4):
        l0,l1=ln[k][:,None],ln[k+1][:,None];m=(aP>=l0)&(aP<l1);mid=(l0+l1)/2;hw=(l1-l0)/2;U=np.where(m,(aP-mid)/hw,U);inside|=m;Kb=np.where(m,k+4*(PP<0),Kb);wid=np.radians(hw)*np.sin(np.radians(TT))*Ri;half=np.where(m,wid,half)
        c=C+direc(np.radians(mid[:,0]),np.radians(ths))*cv2.remap(R,((mid+180)*4).astype(np.float32),(ths[:,None]*4).astype(np.float32),cv2.INTER_LINEAR);sl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))][:,None];V=np.where(m,np.broadcast_to(sl,PP.shape)+k*.0037,V)
    half=np.clip(half,.003,.0125);px=.0108;best=np.zeros_like(PP);strand=np.zeros_like(PP);seed=np.sin(Kb*12.9)*3
    # a three-strand plait: lumps left and right in turn, each leaning to the middle
    for sd in(-1,1):
        for dn in(-1,0,1):
            q=V/px+(.5 if sd>0 else 0)+seed;n=np.floor(q)+dn;dv=(q-n-.5)*px;jit=np.sin(n*7.3+Kb*3.1)*.06;du=(U-sd*(.40+jit))*half;an=.62*sd;x=du*np.cos(an)+dv*np.sin(an);y=-du*np.sin(an)+dv*np.cos(an);e=(x/(half*.60))**2+(y/(px*.74))**2;h=np.sqrt(np.clip(1-e,0,1))*(1+.10*np.sin(n*3.7+Kb));up_=h>best;best=np.where(up_,h,best);strand=np.where(up_,x+.13*half*np.sin(y*520),strand)
    fr=np.clip((TT-hl)/9,0,1)**.8*np.clip((end-TT)/5,0,1)**.5;ed=np.clip((.97-abs(U))/.16,0,1);body_=np.sqrt(np.clip(1-abs(U/.97)**2.6,0,1))
    hmax=np.clip(half*.72,.003,.0068)*np.where(Kb%4==3,.72,1.);h=(.42*body_+.58*best*ed**.5)*hmax*fr*inside;hair=(h>.0009)&inside&(TT>hl)
    fine=.00022*np.sin(strand*5200+np.sin(V*900)*.6);rng=np.random.default_rng(4);nz=cv2.GaussianBlur(rng.normal(size=PP.shape).astype(np.float32),(0,0),1.1);h=h+np.where(hair,fine*ed+nz*.0005,0)
    rr=Ri-.0006+.0016*np.clip((TT-hl)/4,0,1)+h;off=~(inside&(TT>hl-.5)&(TT<end));rr=np.where(off,Ri-.004,rr);Xh=C+direc(np.radians(PP),np.radians(TT))*rr[...,None]
    sk=np.load(S+'tone.npy')/255;sk=np.array(sk)**2.2;co=np.array([.0070,.0058,.0054])*(1+.9*np.clip(np.sin(strand*5200),-1,1)[...,None]*.45)*(.55+.9*best[...,None]);root=np.clip((abs(U)-.80)/.14,0,1)*inside;root=np.maximum(root*(.75+.25*np.sin(V*2600)),0)[...,None];sk=sk*.55+sk.mean()*.45;co=co*(1-root)+sk*.60*root;fd=np.clip((TT-hl)/2.2,0,1)[...,None];co=co*fd+np.array([.055,.036,.027])*(1-fd)
    nT,nP=PP.shape;I0=np.arange(nT*nP).reshape(nT,nP);q=np.stack([I0[:-1,:-1],I0[1:,:-1],I0[1:,1:],I0[:-1,1:]],-1).reshape(-1,4);ok=~off.ravel()[q].all(1);q=q[ok];tr=np.vstack([q[:,[0,2,1]],q[:,[0,3,2]]]);u=np.unique(tr);mm=np.full(nT*nP,-1);mm[u]=np.arange(len(u))
    Wb=np.zeros((len(u),len(bn)));Wb[:,HD]=1;np.savez(D+'braids.npz',v=Xh.reshape(-1,3)[u],t=mm[tr],col=co.reshape(-1,3)[u],W=Wb);print('braids',len(u),len(tr))
# ── eyes: one ball each, centred on the moved eye ──
Qw=Q;eye=[]
for sg in(1,-1):
    e=Qw[(nm=='eyes')&(np.sign(Qw[:,0])==sg)];M=np.c_[2*e,np.ones(len(e))];s_=np.linalg.lstsq(M,(e**2).sum(1),rcond=None)[0];c=s_[:3];r_=np.sqrt(s_[3]+c@c);eye.append([*c,r_])
print('eyes',np.round(eye,4));np.save(D+'eyes.npy',np.array(eye))
# ── gloves, socks, boots from the body ──
import scipy.sparse as sp
def sub(v,t,W,n=1):
    for _ in range(n):
        e=np.sort(np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1);E,iv=np.unique(e,axis=0,return_inverse=True);iv=iv.ravel()+len(v);k=len(t);a,b_,c=iv[:k],iv[k:2*k],iv[2*k:];v=np.vstack([v,v[E].mean(1)]);W=np.vstack([W,W[E].mean(1)]);t=np.vstack([np.c_[t[:,0],a,c],np.c_[a,t[:,1],b_],np.c_[c,b_,t[:,2]],np.c_[a,b_,c]])
    return v,t,W
def smooth(v,t,k,it,lim=None):
    n=len(v);E=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);M=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();M.data[:]=1;d=np.asarray(M.sum(1)).ravel()[:,None]
    for i in range(it):v=v+(k if i%2==0 else -k*1.03)*(M@v/d-v)
    return v
def pick(P,F,W,nmx,names,keep=None):
    f=F[np.isin(nmx[F[:,0]],names)];
    if keep is not None:f=f[keep(P)[f].all(1)]
    u=np.unique(f);m=np.full(len(P),-1);m[u]=np.arange(len(u));return P[u],m[f],W[u]
v,t,w=pick(b['P'],b['F'],b['W'],b['nm'],['skin.hand','skin.wrist','skin.forearm'] if KIT.get('bare') else ['skin.hand','skin.wrist']);v,t,w=sub(v,t,w);el_=np.array([.2987,1.2503,-.0104]);ar_=np.array([.4089,1.0255,.0829])-el_;ar_/=np.linalg.norm(ar_);al_=(v*np.where(v[:,:1]<0,[[-1,1,1]],[[1,1,1]])-el_)@ar_;v=smooth(v,t,.4,6);v=v+normals(v,t)*np.interp(al_,[.255,.285],[-.006,0 if KIT.get('bare') else .0017])[:,None];np.savez(D+'gloves.npz',v=v,t=t,W=w)
v,t,w=pick(b['P'],b['F'],b['W'],b['nm'],['skin.thighTop','skin.thighLow','skin.knee','skin.shin'],lambda P:P[:,1]>.40);v,t,w=sub(v,t,w,1);v=smooth(v,t,.5,6);np.savez(D+'legs.npz',v=v,t=t,W=w)
if not np.isin(nm,['kit.socks']).any():
    # socks and boots come from the same man dressed in a kit
    bj=json.load(open(D+'body.json'));kb=bj['keeper'];A3=lambda k:np.array(kb[k]['a'],float).reshape(-1,kb[k]['s']);P0=A3('position');SI,SW=A3('skinIndex').astype(int),A3('skinWeight');FF=np.array(kb['index']).reshape(-1,3);nm=np.array([bj['parts'][int(q)] for q in A3('_part')[:,0]]);assert kb['bones']==bn
def weld2(names):
    f=FF[np.isin(nm[FF[:,0]],names)];key={};idx=np.full(len(P0),-1);kp=[]
    for i in np.unique(f):
        k=tuple(np.round(P0[i]*2e4).astype(int))
        if k not in key:key[k]=len(kp);kp.append(i)
        idx[i]=key[k]
    g=idx[f];g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])];return P0[kp],g,dense(np.array(kp))
for n,o in(('kit.socks',.0012),('kit.trainers',0.)):
    v,t,w=weld2([n]);v,t,w=sub(v,t,w,2);v=smooth(v,t,.5,10);v=v+normals(v,t)*o;np.savez(D+n.split('.')[1]+'.npz',v=v,t=t,W=w);print(n,len(v))
# ── polo collar: stands up round the neck, folds over and lies on the shirt ──
sh=np.load(D+'shirt.npz');ns=normals(sh['v'],sh['t']);kd=cKDTree(sh['v']);nk=b['P'][np.isin(b['nm'],['skin.neck'])];tt=np.linspace(-np.pi+.16,np.pi-.16,201);ring=[]  # angle from the back; the opening is at the front
bdv=sh['v'][sh['b']];top=bdv[(bdv[:,1]>1.45)&(np.hypot(bdv[:,0],bdv[:,2])<.16)];ang=np.arctan2(-top[:,0],-top[:,2]);o_=np.argsort(ang);ang=ang[o_];top=top[o_];ang3=np.r_[ang-2*np.pi,ang,ang+2*np.pi];edge_=np.stack([cv2.GaussianBlur(np.interp(tt,ang3,np.tile(top[:,c],3)).astype(np.float32).reshape(-1,1),(1,31),0,sigmaY=7).ravel() for c in range(3)],1)
if 'sleeve' in KIT:
    tt=np.linspace(-np.pi,np.pi,241)[:-1];E_=np.stack([np.interp(tt,ang3,np.tile(top[:,c],3)) for c in range(3)],1);f3_=np.fft.rfft(E_,axis=0);f3_[26:]=0;E_=np.fft.irfft(f3_,len(tt),axis=0);nB=10;q_=np.arange(nB)/nB*2*np.pi;dr=np.stack([-np.sin(tt),0*tt,-np.cos(tt)],1);v=(E_[:,None]+.0021*(np.cos(q_)[None,:,None]*dr[:,None]+np.sin(q_)[None,:,None]*np.array([0,1.,0]))).reshape(-1,3);nA=len(tt);I0=np.arange(nA*nB).reshape(nA,nB);q=np.stack([I0,np.roll(I0,-1,0),np.roll(np.roll(I0,-1,0),-1,1),np.roll(I0,-1,1)],-1).reshape(-1,4);t=np.vstack([q[:,[0,2,1]],q[:,[0,3,2]]]);tb_=np.ones(len(v))
else:
    for a_,p0 in zip(tt,edge_.astype(float)):
        dr=np.array([-np.sin(a_),0,-np.cos(a_)]);f=abs(a_)/np.pi;ln_=.040+.022*np.clip((f-.55)/.45,0,1)**1.3;p=p0+dr*.004;lay=[]
        for i in range(12):
            d_,q_=kd.query(p,k=24);w_=1/(d_+.004);n_=(ns[q_]*w_[:,None]).sum(0);n_/=np.linalg.norm(n_);p=p+n_*(((sh['v'][q_]-p)*n_).sum(1)*w_).sum()/w_.sum();lay.append(p+n_*(.0042 if i<11 else .003));nr=n_@dr;tg_=dr*n_[1]-np.array([0,1,0])*nr;tg_/=np.linalg.norm(tg_)+1e-9;tg_=tg_ if tg_@dr-tg_[1]>0 else -tg_;p=p+tg_*ln_/11
        st_=.022-.010*np.clip((f-.6)/.4,0,1);s0=p0-dr*.002;pts=[s0+[0,-.008,0],s0+[0,.003,0]-dr*.003,s0+[0,st_*.7,0]-dr*.006,s0+[0,st_,0]-dr*.004,s0+[0,st_+.002,0]+dr*.001,lay[0]+[0,.012,0]+dr*.001,lay[1]+[0,.005,0]+dr*.001]+lay[2:];ring.append(pts)
    ring=np.array(ring);ring=cv2.GaussianBlur(ring.reshape(len(tt),-1).astype(np.float32),(1,0) if 0 else (1,15),0,sigmaY=3).reshape(ring.shape).astype(float)
    nA,nB=ring.shape[:2];from scipy.interpolate import CubicSpline,PchipInterpolator as PC;ring=PC(np.arange(nB),ring,axis=1)(np.linspace(0,nB-1,44));nB=44;v=ring.reshape(-1,3);tb_=np.tile(np.linspace(0,1,nB),nA)
    I0=np.arange(nA*nB).reshape(nA,nB);q=np.stack([I0[:-1,:-1],I0[1:,:-1],I0[1:,1:],I0[:-1,1:]],-1).reshape(-1,4);t=np.vstack([q[:,[0,2,1]],q[:,[0,3,2]]]);v=smooth(v,t,.4,4)
m=~np.isin(b['nm'],['skin.head','skin.hand']);d_,i_=cKDTree(b['P'][m]).query(v,k=10);q_=1/(d_+.01)**2;q_/=q_.sum(1,keepdims=True);w=(b['W'][m][i_]*q_[...,None]).sum(1);np.savez(D+'collar.npz',v=v,t=t,W=w/w.sum(1,keepdims=True),e=tb_)
if __name__=='__main__':
    from look import render
    G_=lambda n:np.load(D+n+'.npz');it=[(G_('head')['v'],G_('head')['t'],(150,100,75)),(G_('braids')['v'],G_('braids')['t'],(70,65,62)),(sh['v'],sh['t'],(215,40,50)),(G_('collar')['v'],G_('collar')['t'],(235,90,90))]
    Image.fromarray(np.hstack([render(it,y,(0,1.70,.03),2100,620,800,) for y in(0,35,90,150)])).save(S+'br.jpg',quality=92)
