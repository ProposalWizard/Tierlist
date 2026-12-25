# paint many looks at once before Blender starts. stdin or file: JSON list of [body, wear]. 3 at a time.
import sys,json,os,dress
from concurrent.futures import ProcessPoolExecutor as P
def one(a): return dress.look(a[0],**a[1])
if __name__=='__main__':
    import re;V=re.search(r"N,'(v\d+)'",open(os.path.dirname(os.path.abspath(__file__))+'/dress.py').read())[1]
    L=json.load(open(sys.argv[1]));p=dress.W+'/tex/index.json';os.makedirs(dress.OUT,exist_ok=True);I=json.load(open(p)) if os.path.exists(p) else {};I={k:v for k,v in I.items() if os.path.exists(v)}
    for b in sorted({a[0] for a in L}): dress.body(b)
    bs=[];[bs.append(q) for a in L for q in [[a[0],{k:v for k,v in a[1].items() if k!='face'}]] if q not in bs]
    with P(3) as ex: list(ex.map(one,bs));R=list(ex.map(one,L))
    I=json.load(open(p)) if os.path.exists(p) else {}
    for a,r in zip(L,R): I[V+a[0]+'|'+json.dumps(a[1],sort_keys=True)]=r
    json.dump(I,open(p,'w'));print(len(R),'looks ready')
