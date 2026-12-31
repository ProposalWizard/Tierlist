import json,os,urllib.request
from concurrent.futures import ThreadPoolExecutor as T
c=json.load(open('cand.json'));G=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=15).read()
import re,unicodedata
K=lambda s:re.sub('[^a-z]','',unicodedata.normalize('NFKD',s.replace('ø','o').replace('ı','i')).encode('ascii','ignore').decode().lower())
def one(n):
    o=f'cut/{K(n)}.webp'
    if os.path.exists(o):return
    for y,z,a in c[n]:
        if a[4]=='Cipriano' or z<2026:continue
        try:open(o,'wb').write(G(f'https://img.uefa.com/imgml/TP/players/{y}/{z}/cutoff/{a[0]}.webp'));return
        except Exception as e:pass
    print('none',n)
with T(4) as t:list(t.map(one,c))
