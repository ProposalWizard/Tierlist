# download every club badge needed -> .recordings/wn50/badges/<club>.png (ESPN team logos, by team id)
import json,os,plan,subprocess
from concurrent.futures import ThreadPoolExecutor as P
B='/home/user/Tierlist/.recordings/wn50/';D=B+'badges/';os.makedirs(D,exist_ok=True)
C=json.load(open(B+'clubs.json'));T={}
for v in json.load(open(B+'hist.json')).values():
    for x in v or []: T[x[0]]=x[1]
T.update({c['team']:c['tid'] for c in C.values() if c.get('team')})
T.update({"Monterrey":"220","Mumbai City":T.get("Mumbai City FC"),"Chennaiyin FC":T.get("Chennaiyin FC")})
from known import K,XI,FIX
X=json.load(open(B+'xis.json'));need=set()
for k in X:
    for n in (XI.get(k) or [FIX.get(q[1],q[1]) for q in X[k]['xi']]):
        try: need.add(plan.club(n)[0])
        except AssertionError: pass
for v in plan.MAN.values(): need.add(v[0])
def g(c):
    f=D+c.replace('/','_')+'.png'
    if os.path.exists(f): return
    t=T.get(c)
    if not t: return c
    r=subprocess.run(['curl','-sf','-m','15','-o',f,f'https://a.espncdn.com/i/teamlogos/soccer/500/{t}.png'])
    return None if r.returncode==0 else c+' (no logo)'
with P(12) as p: print(len(need),'missing:',[x for x in p.map(g,sorted(need)) if x])
