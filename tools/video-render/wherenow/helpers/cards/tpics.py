"""uefa portraits for the team lists"""
import sys,json,glob,os,urllib.request;sys.path.insert(0,'yp')
from pics_n import n,sl
from teams import X
from concurrent.futures import ThreadPoolExecutor as T
U={}
for f in glob.glob('../plscorers/lg/ul/*.json'):
    c,y=map(int,os.path.basename(f)[:-5].split('_'))
    for r in json.load(open(f)):
        if r[1]:U.setdefault(n(r[1]),{}).setdefault(r[0],[]).append((y,c,r[2]))
F={('bar22','Adama Traoré'):'250056274',('atm21','Luis Suárez'):'106375'}
J=[];miss=[]
from lists import L
for k,(t,y,cl,P) in list(X.items())+[(k,(v[0],v[1],'',[p for p,_ in v[2]])) for k,v in L.items() if k[:4]=='pots']:
    for p in P:
        q=n(p.replace(' Mandava','').replace('Son Heung-min','Heung-Min Son'));D=U.get(q) or {}
        if not D:
            w=q.split();D={i:v for a,d in U.items() if w[-1] in a.split() and a.split()[0][0]==w[0][0] for i,v in d.items()}
        if (k,p) in F:D={F[k,p]:D.get(F[k,p],[(y,1,0)])}
        D={i:v for i,v in D.items() if any(a==y for a,b,_ in v)} or D
        if len(D)!=1:miss.append((k,p,{i:[(a,b) for a,b,_ in v][:3] for i,v in D.items()}));
        for i in list(D)[:1]:
            for yy in (y-1,y,y+1,y+2,2026,2027):
                for c in (1,14,2019,3,17):J.append((sl(p),i,yy,c))
J=sorted(set(J)) if len(sys.argv)<3 else sorted({j for j in J if j[0] in sys.argv[2:]});print(len(J));[print(m) for m in miss]
def g(a):
    s,i,y,c=a;o=f'yp/pic/{s}_{y}_{c}.jpg'
    if os.path.exists(o):return 0
    try:b=urllib.request.urlopen(urllib.request.Request(f'https://img.uefa.com/imgml/TP/players/{c}/{y}/324x324/{i}.jpg',headers={'User-Agent':'KitLookup/1.0'}),timeout=15).read()
    except Exception:return 0
    if len(b)<3000:return 0
    open(o,'wb').write(b);return 1
if len(sys.argv)<2 or sys.argv[1]=='get':
    with T(5) as t:print(sum(t.map(g,J)),'NEW')
