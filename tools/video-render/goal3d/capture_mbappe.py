"""The scorer's own movement, 3.96 to 5.1 s: joints marked by eye on two TV angles (side on, and the replay from behind)
-> one 3D skeleton that fits both, with fixed bone lengths and no jumps. Writes cap_mbappe.json (world metres, 50 a second)."""
import numpy as np,json,sys
from scipy.optimize import least_squares
J="neck head rs ls re le rw lw rh lh rk lk ra la rt lt".split();I={n:i for i,n in enumerate(J)}
BL=[("neck",None,.52),("head","neck",.2),("rs","neck",.19),("ls","neck",.19),("rs","ls",.36),("re","rs",.3),("le","ls",.3),("rw","re",.27),("lw","le",.27),("rh",None,.095),("lh",None,.095),("rh","lh",.19),
    ("rk","rh",.44),("lk","lh",.44),("ra","rk",.43),("la","lk",.43),("rt","ra",.17),("lt","la",.17)]
# side view: picture px (560 a tile, 222 px a metre): hips first, then joints. 'd' = metres nearer the camera than the hips (a hint)
W={3.96:dict(hc=(282,385),neck=(280,245),head=(278,212),rs=(245,262),ls=(318,262),re=(222,290),le=(340,290),rw=(262,298),lw=(300,298),rk=(270,470),lk=(300,470),ra=(225,535),la=(345,530),d=dict(rs=0,ls=0,rw=.3,lw=.3,rk=.1,lk=.1)),
4.08:dict(hc=(255,385),neck=(258,215),head=(258,185),rs=(222,232),ls=(300,232),re=(188,255),le=(350,245),rw=(200,262),lw=(312,275),rk=(262,455),lk=(290,470),ra=(215,520),la=(290,545),d=dict(rs=0,ls=0,rw=.22,lw=.2,rk=.1,ra=-.1)),
4.20:dict(hc=(272,372),neck=(275,222),head=(275,192),rs=(235,240),ls=(315,240),re=(195,278),le=(368,252),rw=(172,305),lw=(418,280),rk=(205,452),lk=(335,448),ra=(190,535),la=(340,535),d=dict(rs=.04,ls=-.04,rk=.05,lk=.15,ra=-.05)),
4.28:dict(hc=(292,372),neck=(314,215),head=(318,185),rs=(275,238),ls=(338,230),re=(240,300),le=(392,246),rw=(235,350),lw=(440,286),rk=(200,425),lk=(392,402),ra=(122,488),la=(412,515),rt=(95,500),lt=(445,545),d=dict(rs=.13,ls=-.1,rk=.05,lk=.05,la=.05)),
4.36:dict(hc=(325,378),neck=(345,232),head=(346,200),rs=(308,255),ls=(382,240),re=(265,298),le=(430,265),rw=(235,328),lw=(486,290),rk=(232,432),lk=(420,425),ra=(145,420),la=(455,525),rt=(98,418),lt=(495,545),d=dict(neck=-.06,rs=.1,ls=-.12,rk=.12,ra=.1,lk=.08,la=.0)),
4.40:dict(hc=(345,385),neck=(358,238),head=(358,202),rs=(318,255),ls=(395,242),re=(282,300),le=(445,262),rw=(230,308),lw=(512,285),rk=(272,435),lk=(415,465),ra=(178,412),la=(455,545),rt=(135,405),d=dict(neck=-.1,rs=.02,ls=-.14,rk=.25,ra=.22,lk=.15,la=.02)),
4.44:dict(hc=(352,392),neck=(360,240),head=(362,205),rs=(322,256),ls=(402,240),re=(282,290),le=(450,260),rw=(232,298),lw=(520,280),rk=(330,432),lk=(405,475),ra=(262,442),la=(415,555),rt=(230,455),d=dict(neck=-.16,rs=-.12,ls=-.2,rk=.38,ra=.36,lk=.16,la=.05)),
4.48:dict(hc=(352,398),neck=(365,240),head=(366,205),rs=(325,256),ls=(405,238),re=(275,266),le=(452,260),rw=(212,262),lw=(530,276),rk=(390,455),lk=(385,485),ra=(365,505),la=(365,570),rt=(370,520),d=dict(neck=-.2,rs=-.2,ls=-.22,rk=.38,ra=.68,lk=.12,la=.05)),
4.52:dict(hc=(325,390),neck=(330,232),head=(332,200),rs=(290,250),ls=(375,235),re=(235,260),le=(425,258),rw=(150,252),lw=(492,266),rk=(405,415),lk=(345,448),ra=(445,432),la=(305,510),rt=(470,440),lt=(285,540)),
4.56:dict(hc=(290,378),neck=(292,215),head=(293,185),rs=(252,232),ls=(335,222),le=(385,238),lw=(445,252),rk=(372,388),lk=(305,425),ra=(460,402),la=(235,500),rt=(495,405),lt=(205,520)),
4.60:dict(hc=(255,372),neck=(252,196),head=(255,172),rs=(208,208),ls=(298,212),re=(184,140),rw=(206,72),le=(345,226),lw=(402,246),rk=(385,362),lk=(285,425),ra=(455,395),la=(185,480),rt=(485,410),lt=(160,497)),
4.68:dict(hc=(208,372),neck=(205,188),head=(208,160),rs=(165,186),ls=(246,205),re=(144,112),rw=(166,32),rk=(322,325),lk=(255,432),la=(165,450),lt=(135,452)),
4.76:dict(hc=(170,372),neck=(155,195),head=(158,160),rs=(135,185),ls=(185,210),rk=(290,315),lk=(260,400),la=(205,410)),
4.84:dict(hc=(112,368),neck=(115,222),head=(122,195),rk=(232,300),rs=(95,225),ls=(140,235)),
4.92:dict(hc=(88,335),neck=(78,200),head=(82,172),rs=(60,215),ls=(105,225),rk=(195,255),lk=(190,372),ra=(262,305),la=(155,455)),
5.08:dict(hc=(60,175),neck=(72,45),head=(78,15),rk=(150,155),ra=(215,255),rt=(265,280),lk=(85,235),la=(95,315),rs=(40,60),ls=(105,70))}
# the replay from behind, slow motion: time in the move, px (about 310 a metre)
C={4.55:dict(hc=(185,328),neck=(140,150),head=(150,118),rs=(208,182),ls=(75,172),re=(268,165),rw=(348,115),rk=(302,332),ra=(415,372),lk=(252,388),la=(388,465),lt=(415,482),rh=(210,318),lh=(165,340)),
4.60:dict(hc=(245,322),neck=(178,142),head=(190,112),rs=(228,165),ls=(115,172),re=(272,112),rw=(302,25),rk=(315,322),ra=(368,345),lk=(302,368),la=(428,448),lt=(475,460)),
4.65:dict(hc=(265,318),neck=(182,142),head=(195,115),rs=(225,142),ls=(140,175),re=(250,68),rw=(252,-15),lk=(335,380),la=(440,438),lt=(510,445)),
4.70:dict(hc=(272,312),neck=(188,148),head=(190,118),rs=(222,135),ls=(140,180),re=(218,58),rw=(200,-25),lk=(330,380),la=(425,420),lt=(495,435)),
4.75:dict(hc=(282,318),neck=(180,162),head=(185,128),rs=(228,132),ls=(135,205),re=(232,58),rw=(130,18),le=(158,292),lw=(182,335),lk=(312,412),la=(402,412),lt=(462,432)),
4.81:dict(hc=(315,352),neck=(215,182),head=(208,145),rs=(255,145),ls=(165,258),re=(252,78),rw=(165,72),le=(158,335),lw=(100,425),lk=(318,420),la=(408,408),lt=(485,425)),
4.88:dict(hc=(332,378),neck=(248,202),head=(240,165),rs=(290,175),ls=(198,262),re=(262,140),rw=(182,112),le=(192,322),lw=(125,425),lk=(285,415),la=(420,412),rk=(440,325),ra=(495,378),rt=(535,395)),
4.97:dict(hc=(330,415),neck=(250,255),head=(225,212),rs=(290,245),ls=(205,305),re=(215,280),rw=(150,245),le=(225,368),lw=(165,452),rk=(425,330),ra=(490,370),rt=(520,395),lk=(250,420),la=(330,430))}
T=sorted(set(list(W)+list(C)));n=len(T);yaw=np.radians(23.3);el=np.radians(12);cy=np.radians(40);SW,SC=222.,315.
# world: x = attackers' right, y up, z away from goal
rw=np.array([np.sin(yaw),0,-np.cos(yaw)]);tow=np.array([np.cos(yaw)*np.cos(el),np.sin(el),np.sin(yaw)*np.cos(el)]);uw=np.cross(tow,rw)*1.;uw*=np.sign(uw[1])
rc=np.array([np.cos(cy),0,np.sin(cy)]);uc=np.array([0,1.,0])
def res(p):
    X=p.reshape(n,16,3);o=[]
    for a,b,L in BL:o.append((np.linalg.norm(X[:,I[a]]-(X[:,I[b]] if b else 0),axis=1)-L)*25)
    o.append(((X[:,I["rh"]]+X[:,I["lh"]])*20).ravel())
    for V,S,r,u,k in((W,SW,rw,uw,7),(C,SC,rc,uc,8)):
        for t,v in V.items():
            x=X[T.index(t)];h=np.array(v["hc"])
            for j,q in v.items():
                if j in I:o.append(np.array([x[I[j]]@r-(q[0]-h[0])/S,x[I[j]]@u+(q[1]-h[1])/S])*k)
            for j,d in v.get("d",{}).items():o.append([(x[I[j]]@tow-d)*6])
    # knees bend the right way: the shin never goes in front of the thigh's line (front = hips across x up)
    lat=X[:,I["rh"]]-X[:,I["lh"]];lat/=np.linalg.norm(lat,axis=1)[:,None]+1e-6
    for s in"rl":
        th=X[:,I[s+"k"]]-X[:,I[s+"h"]];sh=X[:,I[s+"a"]]-X[:,I[s+"k"]];o.append(np.maximum(0,np.einsum("ij,ij->i",np.cross(th,sh),lat)*1+.004)*60*1.0);o.append(np.einsum("ij,ij->i",np.cross(th,sh)/.18,np.cross(lat,X[:,I["neck"]]))*0)
        ft=X[:,I[s+"t"]]-X[:,I[s+"a"]];o.append(np.maximum(0,np.einsum("ij,ij->i",ft/.17,sh/.43)-.85)*4)
    up=X[:,I["neck"]];hl=X[:,I["rs"]]-X[:,I["ls"]];o.append(np.einsum("ij,ij->i",hl,up)*4);o.append(((X[:,I["head"]]-X[:,I["neck"]])*2.6-X[:,I["neck"]]).ravel()*1.2)
    tt=np.array(T);v=(X[1:]-X[:-1])/(tt[1:]-tt[:-1])[:,None,None];a=(v[1:]-v[:-1])/((tt[2:]-tt[:-2])/2)[:,None,None];o.append(a.ravel()*.0035);o.append(((lat[1:]-lat[:-1])*1.2).ravel())
    return np.concatenate([np.ravel(q) for q in o])
def start():
    X=np.zeros((n,16,3))
    for i,t in enumerate(T):
        wk=min(W,key=lambda k:abs(k-t));v=W[wk];h=np.array(v["hc"]);R=np.array([.35,0,.93]) if t<4.24 else np.array([.9,0,.4])
        b=dict(neck=(0,.5,0),head=(0,.7,0),rs=.18*R+[0,.45,0],ls=-.18*R+[0,.45,0],re=.3*R+[0,.25,0],le=-.3*R+[0,.25,0],rw=.3*R,lw=-.3*R,rh=.09*R,lh=-.09*R,rk=.1*R+[0,-.42,0],lk=-.1*R+[0,-.42,0],ra=.1*R+[0,-.8,0],la=-.1*R+[0,-.8,0],rt=.1*R+[0,-.9,0],lt=-.1*R+[0,-.9,0])
        for j in J:
            x=np.array(b[j],float)
            if j in v:x=rw*(v[j][0]-h[0])/SW-uw*(v[j][1]-h[1])/SW+tow*(v.get("d",{}).get(j,x@tow))
            X[i,I[j]]=x
    return X.ravel()
def jac_shape():
    from scipy.sparse import csr_matrix
    p=start()+np.random.default_rng(1).normal(0,.03,n*48);b=res(p);M=np.zeros((len(b),len(p)),bool)
    for i in range(len(p)):q=p.copy();q[i]+=.05;M[:,i]=np.abs(res(q)-b)>1e-12
    return csr_matrix(M)
r=least_squares(res,start(),max_nfev=90,jac_sparsity=jac_shape(),x_scale=.1);X=r.x.reshape(n,16,3);print("cost",round(r.cost,2))
for V,S,rr,u,nm in((W,SW,rw,uw,"side"),(C,SC,rc,uc,"behind")):
    e=[np.hypot(X[T.index(t),I[j]]@rr-(q[0]-v["hc"][0])/S,X[T.index(t),I[j]]@u+(q[1]-v["hc"][1])/S) for t,v in V.items() for j,q in v.items() if j in I];print(nm,"joint miss cm: median",round(np.median(e)*100,1),"worst",round(max(e)*100,1))
# to 50 a second, then onto the grass and along the measured path
from scipy.interpolate import PchipInterpolator as PC
tt=np.arange(3.96,5.0801,.02);Y=PC(T,X.reshape(n,-1))(tt).reshape(-1,16,3);full=np.concatenate([Y,np.zeros((len(tt),1,3))],1)
floor=dict(ra=.075,la=.075,rt=.03,lt=.03,lw=.07,rk=.06,lk=.06);need=np.max(np.stack([f-Y[:,I[j],1] for j,f in floor.items()]+[np.full(len(tt),.14)]),0)
k=np.exp(-.5*(np.arange(-3,4)/1.2)**2);k/=k.sum();need=np.maximum(need,np.convolve(np.pad(need,3,"edge"),k,"valid"))
need=np.where((tt>4.46)&(tt<4.98),np.minimum.accumulate(np.where(tt>4.46,need,9)),need);i0=int(round((4.9-3.96)/.02));need[i0:]=np.maximum(need[i0:],np.interp(tt[i0:],[4.9,5.08],[need[i0],.72]))
k=np.exp(-.5*(np.arange(-5,6)/2.2)**2);k/=k.sum();need=np.convolve(np.pad(need,5,'edge'),k,'valid')
P=PC([3.6,3.83,4.19,4.47,4.6,4.83,5.1],[[-12.9,17.5],[-11.75,16.55],[-10.35,15.0],[-9.25,14.0],[-9.1,13.6],[-9.05,13.1],[-9.1,12.6]])(tt)
hips=np.stack([P[:,0],need,P[:,1]],1)
json.dump(dict(t0=3.96,dt=.02,names=J,hips=hips.round(3).tolist(),j=(Y+hips[:,None]).round(3).tolist()),open(sys.argv[1],"w"));print("hip height",need[::4].round(2));i=int(round((4.48-3.96)/.02));print("strike foot",(Y+hips[:,None])[i,I["rt"]].round(2),(Y+hips[:,None])[i,I["ra"]].round(2))
