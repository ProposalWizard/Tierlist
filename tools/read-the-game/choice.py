import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import numpy as np, model as M, passes as P
A=[m for m in M.load() if m.m["src"] != "soccertrack"]; rng=np.random.default_rng(3)      # professionals only
def ground(t,react=.4,acc=5.,vmax=6.6):
    u=np.maximum(0,t-react); tv=vmax/acc; return np.where(u<tv,.5*acc*u*u,.5*acc*tv*tv+vmax*(u-tv))
def lane(a,b,opp,speed,air=False,reach=.6):
    D=float(np.hypot(*(b-a))); u=np.linspace(.08,1,24); q=a+(b-a)*u[:,None]; t=D*u/speed; d=np.sqrt(((opp[:,None]-q)**2).sum(-1)); g=ground(t)[None]+reach-d
    return (g[:,-3:] if air else g).max()
def feats(m,lp):
    men,ball=m.at(lp['t']); vel=m.speed(lp['t']); opp=men[m.opp]; gk=men[m.keeper] if m.keeper is not None else np.array([34,0.]); a=ball[:2]; line=np.sort(np.r_[opp[:,1],gk[1]])[1]; X=[];who=[]
    for j in m.att:
        if j==lp['by']: continue
        p=men[j]; D=np.hypot(*(p-a))
        if D<3 or D>40: continue
        off=p[1]<line-.3 and p[1]<a[1]-.3 and p[1]<52
        if off and j!=lp['to']: continue
        b=p+vel[j]*min(.6,D/14); b=np.clip(b,[.5,.8],[67.5,104]); sp=min(18,8+.4*D); op=np.sort(np.hypot(*(opp-p).T))[0]; ob=np.sort(np.hypot(*(opp-b).T))[0]; v=float(M.shot(b[None],opp[None])[0]); v0=float(M.shot(a[None],opp[None])[0])
        fwd=(a[1]-b[1])/D; run=-vel[j][1]
        lg=lane(a,b,opp,sp); la=lane(a,b,opp,min(sp,13),True)+.7 if D>11 else 9; le=min(lg,la)
        X.append([np.log(D/12), abs(np.log(D/12)), min(ob,5)/3, np.clip(le,-3,1.5)/2, np.log(v+.004), fwd, min(run,7)/5]); who.append(j)
    return np.array(X),who
D=[]
for m in A:
    if m.m['what']!='shot': continue
    lp=P.last_pass(m)
    if not lp or not 4<lp['d']<38 or lp['got']-lp['t']<.25 or m.keeper is None: continue
    X,who=feats(m,lp)
    if lp['to'] in who and len(who)>=3: D.append((X,who.index(lp['to'])))
print(len(D),'choices; men to choose from',np.mean([len(x) for x,_ in D]).round(1))
allX=np.concatenate([x for x,_ in D]); mu,sd=allX.mean(0),allX.std(0)+1e-9
def fit(T,l2=.5,it=600,lr=.08):
    w=np.zeros(allX.shape[1])
    for _ in range(it):
        g=-l2*w
        for x,k in T:
            z=(x-mu)/sd; s=z@w; p=np.exp(s-s.max()); p/=p.sum(); g+=z[k]-p@z
        w+=lr*g/len(T)*4
    return w
idx=rng.permutation(len(D)); acc1=acc2=rand1=0; ll=[]
for f in range(5):
    te=set(idx[f::5]); w=fit([D[i] for i in range(len(D)) if i not in te])
    for i in te:
        x,k=D[i]; s=((x-mu)/sd)@w; r=np.argsort(-s); acc1+=r[0]==k; acc2+=k in r[:2]; rand1+=1/len(x); p=np.exp(s-s.max()); ll.append(np.log(p[k]/p.sum()))
n=len(D); print('first pick right',round(acc1/n,3),'in the first two',round(acc2/n,3),'by luck',round(rand1/n,3),'loglik',np.mean(ll).round(3),'luck',np.mean([-np.log(len(x)) for x,_ in D]).round(3))
w=fit(D); print('w',(w).round(3).tolist()); print('mu',mu.round(4).tolist()); print('sd',sd.round(4).tolist())
