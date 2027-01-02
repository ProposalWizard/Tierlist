"""Who owns every pixel of the 2008 photo: each man whole, head to boots, legs behind other men included. python3 masks2.py"""
import os,sys,numpy as np,cv2
from PIL import Image,ImageDraw
from scipy import ndimage as nd
R='/home/user/Tierlist/.recordings/wan-united-2008/';im=Image.open(R+'src/team.jpg').convert('RGB');W,H=im.size
N=["Hargreaves","Tevez","VanDerSar","Rooney","Vidic","Scholes","Ferdinand","Carrick","Brown","Evra","Ronaldo"];I={n:i+1 for i,n in enumerate(N)}
# a leg seen between the men in front: owner, box, points on it
LEG=[("Hargreaves",(335,965,425,1266),[(375,1060),(378,1160),(385,1225)]),("VanDerSar",(460,1100,530,1262),[(497,1130),(495,1180),(497,1225)]),("VanDerSar",(636,1100,726,1255),[(672,1130),(672,1175),(690,1222)]),
 ("Vidic",(712,1105,802,1250),[(772,1140),(745,1205)]),("Vidic",(962,1130,1052,1238),[(979,1150),(1005,1200)]),("Ferdinand",(1045,1055,1130,1248),[(1097,1100),(1100,1160),(1085,1215)]),("Ferdinand",(1244,1110,1392,1232),[(1264,1140),(1345,1205)]),
 ("Brown",(1405,1055,1468,1222),[(1440,1100),(1442,1140),(1432,1190)]),("Brown",(1556,1065,1648,1215),[(1594,1110),(1600,1180)]),("Ronaldo",(1676,1018,1750,1212),[(1707,1060),(1705,1120),(1715,1185)]),("Ronaldo",(1790,1008,1892,1206),[(1822,1060),(1826,1120),(1845,1180)])]
if not os.path.exists(R+'masks/leg10.png') or '--sam' in sys.argv:
    from rembg import new_session,remove
    S=new_session('sam')
    for i,(n,b,p) in enumerate(LEG):
        c=(max(0,b[0]-160),max(0,b[1]-160),min(W,b[2]+160),H);q=im.crop(c);m=remove(q,session=S,sam_prompt=[dict(type='rectangle',data=[b[0]-c[0],b[1]-c[1],b[2]-c[0],b[3]-c[1]],label=1)]+[dict(type='point',data=[x-c[0],y-c[1]],label=1) for x,y in p],only_mask=True).convert('L')
        o=Image.new('L',(W,H));o.paste(m,c[:2]);o.save(R+f'masks/leg{i}.png');print(n,i,flush=True)
L=lambda n:np.asarray(Image.open(R+f'masks/{n}.png').convert('L'))>127
def poly(p): q=Image.new('L',(W,H));ImageDraw.Draw(q).polygon(p,fill=255);return np.asarray(q)>127
def big(m,k=1):
    l,n=nd.label(m);s=nd.sum(m,l,range(1,n+1)) if n else [];return np.isin(l,1+np.argsort(s)[::-1][:k]) if n else m
rgb=np.asarray(im);hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV);grass=(hsv[...,0]>33)&(hsv[...,0]<72)&(hsv[...,1]>120)&(hsv[...,2]>60);fg=L('_fg')
lab=np.zeros((H,W),np.uint8);Y,X=np.mgrid[0:H,0:W]
for n in ("VanDerSar","Hargreaves","Vidic","Ferdinand","Brown","Ronaldo"): lab[nd.binary_fill_holes(nd.binary_closing(L(n),iterations=5))]=I[n]
# Hargreaves keeps his own head and shirt; the keeper keeps only his glove and sleeve there
glove=poly([(221,312),(226,284),(275,245),(312,240),(326,258),(338,262),(338,276),(325,291),(322,322),(304,331),(301,346),(286,359),(262,359),(245,344),(228,346)])
har=poly([(333,108),(463,108),(463,225),(441,276),(476,291),(509,325),(511,372),(500,412),(484,450),(478,505),(472,620),(470,930),(310,960),(120,1266),(120,760),(150,470),(225,345),(300,330),(335,275)])
lab[har&(fg|(lab>0))&~glove]=I["Hargreaves"];lab[glove]=I["VanDerSar"]
# Brown and Ronaldo meet along Brown's sleeve and the edge of his shorts
bx=np.interp(np.arange(H),[0,262,266,298,327,374,433,486,515,580,633,880,1000],[1612,1612,1632,1656,1661,1656,1648,1633,1633,1639,1653,1657,1657])[:,None]
pair=(fg|(lab==I["Brown"])|(lab==I["Ronaldo"]))&(X>1370)&(Y<1010)&((lab==0)|(lab==I["Brown"])|(lab==I["Ronaldo"]));lab[pair&(X<bx)]=I["Brown"];lab[pair&(X>=bx)]=I["Ronaldo"]
back=lab.copy()
for n in ("Tevez","Rooney","Scholes","Carrick","Evra"): m=nd.binary_closing(L(n),iterations=3)&~grass;lab[big(m,3)]=I[n]
legs=np.zeros((H,W),np.uint8)
for i,(n,b,p) in enumerate(LEG):
    m=L(f'leg{i}')&(X>=b[0]-4)&(X<=b[2]+4)&(Y>=b[1]-4)&~(grass if n!="VanDerSar" else np.zeros_like(grass));legs[m]=I[n]
lab[legs>0]=legs[legs>0]
lab[grass&(lab>0)&(lab!=I["VanDerSar"])]=0
# by eye, from the full-size photo: glove, knees and socks that were given to the man next to them
for n,pts in (("VanDerSar",[(944,180),(985,188),(1016,213),(1036,283),(1040,302),(1025,327),(975,324),(946,302),(940,240),(947,200)]),("VanDerSar",[(478,838),(533,845),(520,930),(527,975),(522,987),(500,1000),(462,1030),(470,960),(480,905)]),
 ("Evra",[(1652,893),(1668,880),(1705,975),(1703,1000),(1692,1060),(1690,1180),(1694,1232),(1660,1260),(1608,1257),(1612,1235),(1635,1200),(1630,1130),(1619,1070),(1641,1025),(1647,985),(1634,935)]),
 ("Scholes",[(932,998),(950,1000),(985,1010),(1018,1050),(1015,1105),(990,1122),(976,1135),(970,1178),(925,1182),(910,1140),(934,1110),(945,1075),(946,1040),(938,1015)]),("Scholes",[(1172,1030),(1248,1040),(1236,1110),(1215,1150),(1174,1200),(1200,1250),(1198,1266),(1112,1266),(1112,1232),(1136,1185),(1145,1120)])):
    m=poly(pts)&(fg|(lab>0))&~(grass&(n!="VanDerSar"));lab[m]=I[n]
# every stray person pixel goes to the man it touches
un=(fg&~grass)&(lab==0);d,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True);lab[un&(d<26)]=lab[iy,ix][un&(d<26)]
for n,i in I.items():      # no holes, no crumbs
    m=lab==i;l,k=nd.label(m)
    if k>1:
        s=nd.sum(m,l,range(1,k+1));lab[np.isin(l,1+np.where(s<260)[0])]=0
d,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True);hole=(lab==0)&~grass&(nd.binary_closing(lab>0,iterations=4));lab[hole&(d<5)]=lab[iy,ix][hole&(d<5)]
f=nd.binary_fill_holes(lab>0)&(lab==0)&~grass;l,k=nd.label(f);s_=nd.sum(f,l,range(1,k+1)) if k else [];f=np.isin(l,1+np.where(np.array(s_)<900)[0]);d,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True);lab[f]=lab[iy,ix][f]
red=((hsv[...,0]<14)|(hsv[...,0]>164))&(hsv[...,1]>85)&(hsv[...,2]>45);d,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True);rim=(lab==0)&red&(d<(np.where(Y>520,13,5)))&~((Y>430)&(Y<535)&(X<480));rim|=(lab==0)&~grass&(hsv[...,0]<30)&(d<11)&(Y>560)&(X>300);lab[rim]=lab[iy,ix][rim]      # no red thread left round a grey man
np.save(R+'lab.npy',lab)
C=np.array([[0,0,0],[80,80,255],[60,255,60],[255,90,60],[0,230,230],[255,0,255],[255,240,0],[60,140,255],[255,0,120],[255,150,0],[90,255,180],[200,160,255]],np.uint8)
Image.fromarray((rgb*.45+C[lab]*.55*(lab>0)[...,None]+rgb*.55*(lab==0)[...,None]).astype(np.uint8)).save(R+'lab.jpg',quality=90)
