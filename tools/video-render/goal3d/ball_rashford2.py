"""ball_rashford2.py SUN_DIR : the ball's whole path -> ball_rashford2.json [[world t,x,y,z]..]. World t = clip time - 22.
The sharp angle gives the line of sight in every frame; the height comes from both angles: Maguire's pass hops twice (0.86 m, then 0.45 m), then it rolls until the shot."""
import json,sys,os,numpy as np;from scipy.ndimage import gaussian_filter1d as G
H_=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H_+"/track");from cam import Cam
D=sys.argv[1];C=Cam(D+"/back.json");b=np.array(json.load(open(D+"/ball2d.json"))["b"]);b=b[np.r_[True,np.diff(b[:,0])>.001]];OFF=22.
HOP=[(24.06,24.85),(24.85,25.42)];SH,NET=33.135,33.78
def ht(t):
    for a,z in HOP:
        if a<t<z:return .115+4.9*(t-a)*(z-t)
    return .115
def plane(p,t,z):d=C.C-C.gr(p,t);k=(C.C[2]-z)/d[2];return C.C-d*k
g=[];p0=C.gr(b[np.argmin(abs(b[:,0]-33.1)),1:3],33.1,.115)
for t,x,y,_ in b:
    if t<SH:g.append([t,*C.gr((x,y),t,ht(t))])
# the shot: how far along comes from a ball slowing slightly, where it is then comes from the picture
k=.12
for t,x,y,_ in b:
    if SH+.02<t<NET:u=(t-SH)/(NET-SH);z=p0[2]+(-1.95-p0[2])*(u+k*u*(1-u));g.append([t,*plane((x,y),t,z)])
g=np.array(g);s=g[g[:,0]>SH];T=np.linspace(SH,NET,20);P=[np.polyfit(s[:,0]-SH,s[:,j],3) for j in(1,2,3)]
print("shot misses the picture's line by at most",np.abs(np.stack([np.polyval(P[j],s[:,0]-SH)-s[:,j+1] for j in range(3)])).max().round(2),"m")
roll=g[g[:,0]<SH];out=[]
# between two touches the ball only slows and curls, so each stretch is one smooth curve through its readings; the curves meet at the touch
K=[21.9,22.38,22.9,23.45,24.06,25.68,26.1,28.72,29.45,30.08,30.8,31.61,33.135];ev=lambda c,t,a:np.stack([np.polyval(q,t-a) for q in c],-1);cv=[]
for a,z in zip(K[:-1],K[1:]):
    q=roll[(roll[:,0]>=a-.001)&(roll[:,0]<=z+.001)];cv.append([np.polyfit(q[:,0]-a,q[:,j_],1 if len(q)<8 else 3) for j_ in(1,3)]);r=ev(cv[-1],q[:,0],a)-q[:,[1,3]];v_=[np.linalg.norm(ev([np.polyder(c) for c in cv[-1]],np.array([t]),a)) for t in(a+.04,z-.04)];print(f"{a}-{z}: off the readings by {np.linalg.norm(r,axis=1).mean():.2f} m on average, speed {v_[0]:.1f} -> {v_[1]:.1f} m/s, {len(q)} readings")
mid=[ev(cv[0],K[0],K[0])]+[(ev(cv[i_-1],K[i_],K[i_-1])+ev(cv[i_],K[i_],K[i_]))/2 for i_ in range(1,len(cv))]+[ev(cv[-1],K[-1],K[-2])]
for i_,(a,z) in enumerate(zip(K[:-1],K[1:])):
    for t in np.arange(a,z-.001,.02):
        u=(t-a)/(z-a);p_=ev(cv[i_],t,a)+(mid[i_]-ev(cv[i_],a,a))*(1-u)+(mid[i_+1]-ev(cv[i_],z,a))*u;out.append([t,p_[0],ht(t),p_[1]])
S=[[t,*[np.polyval(P[j],t-SH) for j in range(3)]] for t in T];e=S[0];out=[q for q in out if q[0]<SH-.005]
# meet the shot without a jump
d=np.array(S[0][1:])-np.array(out[-1][1:]);print("join at the strike",d.round(2));S[0][1:]=(np.array(S[0][1:])-d/2).tolist();out+=S
n=S[-1];i0=[q for q in S if q[3]<=0][0];print("crosses the line at",np.round(i0,2),"net",np.round(n,2),"strike",np.round(S[0],2),"speed",round(float(np.linalg.norm(np.diff(np.array(S)[[2,8],1:],axis=0))/(T[8]-T[2])),1),"m/s")
for u,y in((.1,n[2]-.15),(.2,n[2]-.42),(.3,n[2]-.8),(.42,n[2]-1.35),(.55,.3),(.6,.115)):out.append([n[0]+u,n[1]+.25*u,max(.115,y),n[3]+.5*u])
out.append([n[0]+1.4,n[1]+.3,.115,n[3]+.75]);o=np.array(out);o[:,0]-=OFF;json.dump(o.round(3).tolist(),open(H_+"/ball_rashford2.json","w"))
