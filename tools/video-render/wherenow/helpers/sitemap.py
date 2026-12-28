"""sm.py out.txt url... : all page links (with date) of public site maps, index files followed"""
import re,sys,urllib.request,gzip
from concurrent.futures import ThreadPoolExecutor as T
def g(u):
    try:
        b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=25).read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b;return b.decode('utf8','ignore')
    except Exception as e:print('ERR',u,e);return ''
Q=sys.argv[2:];O=[];seen=set()
for d in range(4):
    N=[]
    for s in T(6).map(g,Q):
        if '<sitemapindex' in s:N+=re.findall(r'<loc>\s*([^<\s]+)',s)
        else:
            for m in re.findall(r'<url[ >](.*?)</url>',s,re.S):
                l=re.search(r'<loc>\s*([^<\s]+)',m);t=re.search(r'<lastmod>([^<]+)',m)
                if l:O.append((t[1][:10] if t else '')+' '+l[1])
    Q=[q for q in dict.fromkeys(N) if q not in seen];seen|=set(Q)
    if not Q:break
open(sys.argv[1],'w').write('\n'.join(O));print(sys.argv[1],len(O),O[:1],O[-1:])
