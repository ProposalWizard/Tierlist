import sys,re,glob,os,cv2,numpy as np,json,urllib.request;sys.path.insert(0,'yp')
from pics_n import sl;from lists import L
from concurrent.futures import ThreadPoolExecutor as T
now={l.split(' | ')[0]:re.search(r'\| (\d+) ',l)[1] for l in open('yp/now.txt') if '| ' in l}
def g(p):
    o=f'yp/pic/{sl(p)}_now.png'
    if not os.path.exists(o):open(o,'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://images.fotmob.com/image_resources/playerimages/{now[p]}.png',headers={'User-Agent':'KitLookup/1.0'}),timeout=15).read())
with T(6) as t:list(t.map(g,now))
S=[]
for a,(ti,y,P) in L.items():
    for p,c in P:
        r=[]
        for yy in (y-1,y,y+1):
            f=sorted(glob.glob(f'yp/pic/{sl(p)}_{yy}_*.jpg'),key=lambda f:{'1':0,'14':1,'2019':2,'3':3,'17':4}[f[:-4].split('_')[-1]])[:2]
            r+=[(q,q.split('_',1)[1][:-4]) for q in f]
        r=r[:5];f=sorted(glob.glob(f'yp/pic/{sl(p)}_202[67]_*.jpg'))[-1:];r+=[(q,'N'+q.split('_',1)[1][:-4]) for q in f]+[(f'yp/pic/{sl(p)}_now.png','fm')]
        row=np.full((104,760,3),40,np.uint8);cv2.putText(row,f'{a[-6:]} {p.split()[-1][:9]} {c}'.encode('ascii','ignore').decode(),(2,14),0,.42,(0,255,255),1)
        for i,(q,t) in enumerate(r):
            im=cv2.imread(q,-1)
            if im is None:continue
            if im.shape[2]==4:im=(im[...,:3]*(im[...,3:]/255.)+90*(1-im[...,3:]/255.)).astype(np.uint8)
            x=130+i*88;row[4:92,x:x+88]=cv2.resize(im,(88,88));cv2.putText(row,t,(x,102),0,.36,(255,255,255),1)
        S.append(row)
n=40
for i in range(0,len(S),n):
    c=S[i:i+n];c+=[np.zeros_like(S[0])]*(n-len(c));cv2.imwrite(f'yp/s{i//n}.jpg',np.hstack([np.vstack(c[:20]),np.vstack(c[20:])]))
print(len(S))
