# Close-up of a classic black and white football (truncated icosahedron) for the left of the video. python3 make_ball_panel.py out.png
import numpy as np, sys
from scipy.spatial import ConvexHull
from PIL import Image
phi=(1+5**.5)/2
def perms(v):  # even (cyclic) permutations
    a,b,c=v; return [(a,b,c),(b,c,a),(c,a,b)]
pts=set()
for base in [(0,1,3*phi),(1,2+phi,2*phi),(phi,2,2*phi+1)]:
    for p in perms(base):
        for sx in (1,-1):
            for sy in (1,-1):
                for sz in (1,-1): pts.add(tuple(round(c*s,9) for c,s in zip(p,(sx,sy,sz))))
V=np.array(sorted(pts)); hull=ConvexHull(V)
planes={}
for eq in hull.equations:
    key=tuple(np.round(eq,4)); planes[key]=eq
N=np.array([e[:3] for e in planes.values()]); Dd=np.array([-e[3] for e in planes.values()])  # unit normals, plane distances
print(len(N),"faces")
# is a face a pentagon? the 12 faces nearest the centre
vals=np.unique(np.round(Dd,3)); cnt={v:(np.round(Dd,3)==v).sum() for v in vals}; pv=[v for v in vals if cnt[v]==12][0]; pent=np.round(Dd,3)==pv   # the 12 faces with the same distance are the pentagons
npent=pent.sum(); print("pentagons:",npent)
W,H=1080,1920; cx,cy,R=-120,960,1150
PROBE=True
def rot(ax,ang):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);c,s=np.cos(ang),np.sin(ang);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+s*K+(1-c)*K@K


def classify(Wd,Hd,ang):
    ys,xs=np.mgrid[0:Hd,0:Wd]; sx=W/Wd; dx=(xs*sx-cx)/R; dy=(ys*sx-cy)/R; r2=dx*dx+dy*dy; ok=r2<0.995
    z=np.sqrt(np.clip(1-r2,0,1)); n=np.stack([dx,dy,z],-1)
    target=np.array([-0.28,0.0,0.96]);target/=np.linalg.norm(target)
    u=(n@Rm.T)@rot([0,0,1],ang).T
    sc=(u.reshape(-1,3)@N.T)/Dd[None,:]; return sc.argmax(1).reshape(Hd,Wd),ok
Rm=np.eye(3)
best=None
for ang in np.linspace(0,6.283,36,endpoint=False):
    fc,ok=classify(135,240,ang); blk=pent[fc]
    strip=np.zeros_like(ok); strip[:, :60]=True   # the visible strip (x < ~450)
    m=ok&strip; frac=blk[m].mean()
    score=abs(frac-0.30)
    if best is None or score<best[0]: best=(score,ang)
ANG=best[1]; print("turn",ANG)
ys,xs=np.mgrid[0:H,0:W]; dx=(xs-cx)/R; dy=(ys-cy)/R; r2=dx*dx+dy*dy; ok=r2<0.995
z=np.sqrt(np.clip(1-r2,0,1)); n=np.stack([dx,dy,z],-1)
# turn the ball so a black pentagon sits left of the middle
Rm=rot([0.3,1,0.2],0.55)@rot([1,0,0],-0.25)
# the pentagon nearest the view direction (after the turn): find which rotation puts a pentagon near screen (-0.2,0.05)
target=np.array([-0.28,0.0,0.96]);target/=np.linalg.norm(target)
pn=N[pent]; best=None
for i in range(len(pn)):
    a=pn[i]; b=target; v=np.cross(a,b); s=np.linalg.norm(v); c=a@b
    if s<1e-6: M=np.eye(3)
    else: K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); M=np.eye(3)+K+K@K*((1-c)/(s*s))
    best=M if best is None else best
    break
u=n
u=u@rot([0,0,1],ANG).T
sc=(u.reshape(-1,3)@N.T)/Dd[None,:]   # radial projection onto each face plane
idx=np.argsort(-sc,1); top1=sc[np.arange(sc.shape[0]),idx[:,0]]; top2=sc[np.arange(sc.shape[0]),idx[:,1]]
face=idx[:,0].reshape(H,W); gap=(top1-top2).reshape(H,W)
isp=pent[face]
# colours: pentagons black, hexagons white; shading from a light up and to the right
L=np.array([0.5,-0.55,0.65]);L/=np.linalg.norm(L)
dif=np.clip(n@L,0,1); amb=0.35
Hh=(L+np.array([0,0,1]));Hh/=np.linalg.norm(Hh)
spec=np.clip(n@Hh,0,1)**60*0.6
base=np.where(isp[...,None],np.array([14,14,16]),np.array([244,244,240])).astype(float)
# gentle puffiness near the seams, dark seam grooves
bevel=np.clip(gap/0.035,0,1)**0.6
seam=np.clip(1-gap/0.007,0,1)
col=base*(0.72+0.28*bevel[...,None])
col=col*(amb+(1-amb)*dif[...,None]*1.15)+spec[...,None]*np.where(isp,70,40)[...,None]
col=col*(1-0.82*seam[...,None])+np.array([30,30,30])*seam[...,None]*0.8
# the edge of the ball falls into shadow, and fine leather grain
col*=np.clip(0.55+0.6*z,0,1.1)[...,None]
rng=np.random.default_rng(3); col+=rng.normal(0,2.2,col.shape[:2])[...,None]
img=np.zeros((H,W,3));img[:]=[8,10,9]
img[ok]=col[ok]
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(sys.argv[1] if len(sys.argv)>1 else "ball_panel.png")
