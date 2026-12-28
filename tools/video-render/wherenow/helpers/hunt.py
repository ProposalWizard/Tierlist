"""hunt.py <tag> <url>...  : every picture on the pages; keeps line-ups (9+ faces of one size, in up to 2 rows) -> hunt/<tag>_NN.jpg + hunt/log.txt"""
import os;os.dup2(os.open("/dev/null",1),2)
import re,html,sys,urllib.request,urllib.parse,cv2,numpy as np,hashlib,os,threading
from concurrent.futures import ThreadPoolExecutor as T
tag=sys.argv[1];UA={'User-Agent':'KitLookup/1.0','Accept':'*/*'};G=lambda u,t=18:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t).read()
import time;SL=threading.Lock();loc=threading.local()
def pics(u):
    try:
        if 'sport.sky.it' in u:      # goes slowly: one page at a time, one second try
            with SL:
                time.sleep(3);r=G(u)
                if b'<title>Error' in r:time.sleep(5);r=G(u)
                if b'<title>Error' in r:print('PAGE',u[:90],'ERROR PAGE');return []
        else:r=G(u)
        s=r.decode('utf8','ignore').replace('\\/','/').replace('\\u002F','/')
    except Exception as e:print('PAGE',u[:90],str(e)[:50]);return []
    L=set()
    for m in re.findall(r'https?://[^\s"\'<>\\)]+?\.(?:jpe?g|webp|png)(?:\?[^\s"\'<>\\)]*)?',s,re.I)+re.findall(r'(?:src|data-src|content|href)="([^"]+?\.(?:jpe?g|webp|png)[^"]*)"',s,re.I)+re.findall(r'(https?://[^\s"\'<>\\)]+?(?:photo-resources|media|image)[^\s"\'<>\\)]+)',s):
        m=html.unescape(m).split(' ')[0];m=urllib.parse.urljoin(u,m)
        if re.search(r'logo|icon|sprite|avatar|\.js|\.css|\.svg|badge|flag',m,re.I):continue
        if 'sport.sky.it' in m:m=m.split('?')[0]
        L.add(m)
    print('PAGE',u[:90],len(L),flush=True);return [(x,u) for x in L][:160]
def big(u):   # ask for the large version where the site allows a plain width change
    o=[u]
    if 'futurecdn' in u:o.insert(0,re.sub(r'-\d+-\d+(?=\.jpg)','',u))
    if re.search(r'[?&](w|width|imwidth)=\d+',u):o.insert(0,re.sub(r'([?&](?:w|width|imwidth)=)\d+',r'\g<1>2048',u))
    if '?' in u:o.insert(0,u.split('?')[0])
    return o
seen=set()
def one(a):
    u,pg=a
    for v in big(u):
        try:
            b=G(v,14)
            if len(b)<25000:continue
            h=hashlib.md5(b).hexdigest()
            if h in seen:return
            im=cv2.imdecode(np.frombuffer(b,np.uint8),1)
            if im is None or im.shape[1]<600:continue
            seen.add(h)
            if not hasattr(loc,'d'):loc.d=cv2.FaceDetectorYN.create('yunet.onnx','',(320,320),.6)
            s=1280/im.shape[1];q=cv2.resize(im,None,fx=s,fy=s);loc.d.setInputSize((q.shape[1],q.shape[0]));f=loc.d.detect(q)[1]
            if f is None or len(f)<9:return
            w=np.sort(f[:,2])[::-1];med=np.median(w[:11]);ok=f[(f[:,2]>med*.6)&(f[:,2]<med*1.6)]
            if len(ok)<9 or med<20:return
            y=ok[:,1]
            if y.max()-y.min()>q.shape[0]*.45:return
            return im,v,pg,len(ok),int(med/s)
        except Exception:pass
P=[p for r in T(8).map(pics,sys.argv[2:]) for p in r];P=list(dict(P).items())
cv2.setNumThreads(1);k=0
for r in T(5).map(one,P):
    if not r:continue
    im,v,pg,n,m=r;f=f'hunt/{tag}_{k:02d}.jpg';k+=1;cv2.imwrite(f,im);l=f'{f} {im.shape[1]}x{im.shape[0]} faces {n} size {m} {v[:160]} | {pg[:120]}';open('hunt/log.txt','a').write(l+'\n')
print(tag,"kept",k)
