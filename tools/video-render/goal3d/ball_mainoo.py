"""ball_mainoo.py DIR : the ball's whole path -> ball_mainoo.json [[world t,x,y,z]..]. World t = TV time - 5.8.
The ball was read off big crops of each touch (both angles). Between two touches it either rolls or flies freely (gravity decides the height), so each stretch has a start, an end and a bend; all of them are fitted together to both pictures at once."""
import json,sys,os,numpy as np;from scipy.optimize import least_squares
H_=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H_+"/track");from cam import Cam
D=sys.argv[1];CA,CB,CH=[Cam(f"{D}/{n}.json") for n in("tv_a","tv_b","hi")];OFF=5.8
TV="""5.30 990 637,5.70 1046 631,5.80 1052 629,6.00 1113 632,6.20 1135 635,6.40 1144 633,6.53 1146 640,6.70 1141 671,6.90 1113 729,7.10 1113 812,7.20 1140 811,7.40 1162 835,7.53 1170 869,7.87 1210 917,8.07 1246 915,8.20 1264 905,8.40 1281 899,8.60 1263 884,8.80 1256 878,9.00 1251 870,9.13 1250 864,9.27 1255 860,9.40 1265 857,9.47 1130 770,9.53 1062 728,12.47 889 396,12.60 913 362,12.70 942 337,12.80 958 325,12.87 976 317,12.93 991 311,13.27 1064 325,13.33 1085 336,13.40 1095 342,13.47 1114 358,13.53 1128 368,13.60 1131 364,13.67 1137 356,13.80 1145 352,13.93 1156 354,14.00 1159 357,14.07 1164 363,14.13 1168 370,16.77 1272 432,16.87 1254 447,16.97 1245 460,17.07 1234 471,17.17 1228 486,17.27 1227 499,17.37 1226 514,17.47 1223 529,17.57 1224 541,17.64 1223 551,17.70 1214 559,17.77 1183 561,17.80 1146 566,18.33 887 603,18.43 855 613,18.50 849 619,18.57 832 621,18.63 817 630,18.67 806 628,18.73 807 633,18.83 796 612,18.87 795 588,18.93 794 571,18.97 793 559,19.00 787 543,19.03 784 530,19.10 773 518,19.17 758 509"""
HI="""14.00 826 374,14.10 841 386,14.40 862 383,14.70 887 388,14.90 898 390,15.10 903 389,15.30 905 395,15.50 913 397,15.70 923 399,15.90 934 401,16.10 949 403,16.30 961 407,16.50 977 410,16.60 981 412,16.70 993 416,16.80 1009 424,16.90 1035 443,18.82 832 604,18.86 796 591,18.90 768 584,18.94 707 567,19.02 680 563,19.06 650 560,19.14 568 555,19.22 542 555,19.26 514 546,19.30 486 539"""
rd=lambda s:np.array([[float(q) for q in r.split()] for r in s.split(",")]);TV,HI=rd(TV),rd(HI);G=9.81
# touches: [time, height there or None (free)], and how the ball goes on from it: r rolls, a flies
K=[(5.2,.11,"r"),(5.80,.11,"r"),(6.13,.11,"r"),(6.55,.13,"a"),(7.17,1.3,"a"),(7.72,.2,"r"),(8.43,.11,"r"),(9.05,.11,"r"),(9.41,.13,"a"),(12.44,.11,"a"),(13.53,.16,"a"),(14.03,.13,"r"),(14.52,.11,"r"),(14.95,.11,"r"),(15.5,.11,"r"),(16.05,.11,"r"),(16.72,.12,"r"),(17.69,.13,"r"),(18.74,.14,"a"),(19.2,.11,"a"),(19.36,.13,"e")]
n=len(K);T=np.array([k[0] for k in K])
def at(p,t):
    P=p[:3*n].reshape(n,3);B=p[3*n:5*n].reshape(n,2);i=int(np.clip(np.searchsorted(T,t,side="right")-1,0,n-2));a,z=T[i],T[i+1];u=(t-a)/(z-a);h=lambda j:P[j,1] if K[j][1] is None else K[j][1]
    xz=P[i,[0,2]]*(1-u)+P[i+1,[0,2]]*u+B[i]*4*u*(1-u);y=h(i)*(1-u)+h(i+1)*u+(G/2*(t-a)*(z-t) if K[i][2]=="a" else 0);return np.array([xz[0],y,xz[1]])
def extra(p):
    # the air slows the long switch; the shot keeps its line through its one skid on the grass
    P=p[:3*n].reshape(n,3)[:,[0,2]];B=p[3*n:5*n].reshape(n,2);L=[k[0] for k in K];i=L.index(9.41);j=L.index(19.2);d=P[i+1]-P[i];o=list((B[i]-.06*d)*1.5);va=(P[j]-P[j-1]-4*B[j-1])/(T[j]-T[j-1]);vb=(P[j+1]-P[j]+4*B[j])/(T[j+1]-T[j]);o+=list((B[3]-.05*(P[4]-P[3]))*.6);return o+list((va-vb)*.05)+list(B[j-1]*.8)
def res(p):
    r=[];dh=p[-1]
    for S,tv in((TV,1),(HI,0)):
        for t,x,y in S:
            C,ct=((CA if t<15 else CB),t) if tv else (CH,t-2.52)
            q=at(p,t+(0 if tv else dh));e=C.px(q,ct)-[x,y];m=np.exp(C.at(ct)[2])/np.linalg.norm(q-C.C);r+=list(e/m)
    P=p[:3*n].reshape(n,3);return np.array(r+list(p[3*n:5*n]*np.repeat([.03 if 9.4<k[0]<12 else .2 for k in K],2))+extra(p)+[dh*2]+list((P[:,1]-.8)*.01))
def fit(p):
    # only a stretch's own numbers move its readings: telling the solver so makes it quick
    f0=res(p);S=np.zeros((len(f0),len(p)),bool)
    for j in range(len(p)):q=p.copy();q[j]+=.37;S[:,j]=abs(res(q)-f0)>1e-9
    return least_squares(res,p,loss="soft_l1",f_scale=.13,jac_sparsity=S[:,:],max_nfev=60)
g=[]
for t in T:
    L=min(TV.tolist()+HI.tolist(),key=lambda r:abs(r[0]-t));tv=any(L==q for q in TV.tolist());C,ct=((CA if L[0]<15 else CB),L[0]) if tv else (CH,L[0]-2.52);q=C.gr(np.array(L[1:]),ct,.11);g.append([q[0],.8,q[2]])
p0=np.r_[np.array(g).ravel(),np.zeros(2*n),0];s=fit(p0);p=s.x
# the high camera is a second eye: its white mark nearest to where the ball should be is added, then everything is fitted again, twice
WH=json.load(open(D+"/w_hi.json"));H0=HI.copy()
for lim in(1.1,.6,.4):
    ad=[]
    for ct,L in WH:
        t=ct+2.52+p[-1]*0
        tt=t+p[-1]
        if not(5.3<tt<9.7 or 12.5<tt<16.7 or 17<tt<18.6) or any(abs(t-h[0])<.03 for h in H0) or not L:continue
        q=at(p,tt);e=CH.px(q,ct);m=np.exp(CH.at(ct)[2])/np.linalg.norm(q-CH.C);Z=np.array(L);d=np.hypot(Z[:,0]-e[0],Z[:,1]-e[1])/m;ok=(Z[:,4]>.8)&(d<lim)
        if ok.sum()==1:k=np.where(ok)[0][0];ad.append([t,Z[k,0],Z[k,1]])
    HI=np.r_[H0,np.array(ad).reshape(-1,3)];print("second eye: added",len(ad));s=fit(p);p=s.x
r=res(p)[:2*(len(TV)+len(HI))].reshape(-1,2);e=np.linalg.norm(r,axis=1)
print("off the readings: middle",np.median(e).round(3),"m, nine in ten under",np.quantile(e,.9).round(3),"| clocks differ by",round(2.52-p[-1],3));A=np.r_[TV,HI];print("worst",[(A[i,0],"tv" if i<len(TV) else "hi",round(e[i],2)) for i in np.argsort(-e)[:10]])
for i in range(n-1):
    v=[np.linalg.norm(at(p,t+.01)-at(p,t-.01))/.02 for t in(T[i]+.03,T[i+1]-.03)];print(f"{T[i]:.2f} {K[i][2]} at {at(p,T[i]+1e-6).round(2)} speed {v[0]:.1f} -> {v[1]:.1f}")
print("end",at(p,T[-1]).round(2));tt=np.arange(5.2,19.361,.02);o=np.array([[t,*at(p,t)] for t in tt]);i0=o[o[:,3]<=0]
print("crosses the line",i0[0].round(2) if len(i0) else None,"highest",o[:,2].max().round(1))
E_=o[-1];tail=[[E_[0]+u,E_[1]+.1*u,max(.115,y),E_[3]+.35*u] for u,y in((.08,E_[2]-.05),(.16,E_[2]-.2),(.24,.15),(.3,.115),(1.2,.115))];o=np.r_[o,tail];o[:,0]-=OFF;json.dump(o.round(3).tolist(),open(H_+"/ball_mainoo.json","w"))
