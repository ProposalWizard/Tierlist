# every player's current (or last) club, looked up by the ESPN id in the match record -> clubs.json
import json,sys,unicodedata as u,urllib.request
from concurrent.futures import ThreadPoolExecutor as P
import xis
from names import N
xis.M={"bayern16":["uefa.champions","20151124","Bayern"],"barca15":["uefa.champions","20150606","Barcelona"],"belgium18":["fifa.world","20180706","Belgium"],"england18":["fifa.world","20180707","England"],"italy21":["uefa.euro","20210626","Italy"],
"spain10":["fifa.world","20100711","Spain"],"brazil14":["fifa.world","20140612","Brazil"],"germany14":["fifa.world","20140708","Germany"],"roma18":["uefa.champions","20180410","Roma"],"inter10":["uefa.champions","20100522","Inter"],"inter23":["uefa.champions","20230610","Inter"],"portugal16":["uefa.euro","20160706","Portugal"]}
X=json.load(open('/home/user/Tierlist/.recordings/wn50/xis.json'))
xis2=xis.M
with P(6) as p:
    for k,m,x in p.map(xis.one,xis2): X[k]=dict(match=m,xi=x)
k,m,x=(xis.M.update(milan07=["uefa.champions","20070403","Milan"]),xis.one("milan07"))[1];X[k]=dict(match=m,xi=x)
json.dump(X,open('/home/user/Tierlist/.recordings/wn50/xis.json','w'),indent=1)
f=lambda s:''.join(c for c in u.normalize('NFD',s) if not u.combining(c)).lower().split()[-1]
for k in N:
    a={f(n) for n in N[k][1].split(',') if n!='-'};b={f(q[1]) for q in X[k]['xi']}
    if a!=b: print(k,X[k]['match'],'only names',a-b,'only record',b-a)
ids={q[3]:q[1] for t in X.values() for q in t['xi']}
def g(i):
    for _ in range(3):
        try:
            a=xis.g(f'https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/{i}')['athlete'];t=a.get('team') or {}
            return i,dict(name=ids[i],age=a.get('age'),team=t.get('displayName'),tid=t.get('id'),active=a.get('active'),pos=(a.get('position') or {}).get('abbreviation'))
        except Exception as e: r=str(e)
    return i,dict(name=ids[i],err=r[:60])
with P(12) as p: C=dict(p.map(g,ids))
json.dump(C,open('/home/user/Tierlist/.recordings/wn50/clubs.json','w'),indent=1,ensure_ascii=False)
print(len(C),'players')
for k in X:
    print('##',k,X[k]['match'],'| active',sum(bool(C[q[3]].get('active')) for q in X[k]['xi']),'|',', '.join(f"{q[1]}: {C[q[3]].get('team')}{'' if C[q[3]].get('active') else ' (x)'} {C[q[3]].get('age')}" for q in X[k]['xi']))
