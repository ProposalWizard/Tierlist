"""kit.py <key> <url> [url]: big pictures on a kit page -> k/<key>_NN.jpg"""
import re,sys,urllib.request,urllib.parse,html,cv2,numpy as np,os
os.dup2(os.open('/dev/null',1),2);os.makedirs('k',exist_ok=True)
G=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=20).read()
n=0;S=set()
for u in sys.argv[2:]:
    try:s=G(u).decode('utf8','ignore')
    except Exception as e:print('ERR',u,e);continue
    L=[]
    for m in re.findall(r'(?:src|href|content|data-src)="([^"]+?\.(?:jpe?g|png|webp)[^"]*)"',s,re.I):
        m=urllib.parse.urljoin(u,html.unescape(m))
        if m not in S and not re.search(r'logo|icon|banner|avatar|thumb_',m,re.I):S.add(m);L.append(m)
    for m in L[:16]:
        try:
            a=cv2.imdecode(np.frombuffer(G(m),np.uint8),1)
            if a is None or min(a.shape[:2])<350:continue
            cv2.imwrite(f'k/{sys.argv[1]}_{n:02d}.jpg',a);print(n,a.shape,m[:150]);n+=1
        except Exception:pass
