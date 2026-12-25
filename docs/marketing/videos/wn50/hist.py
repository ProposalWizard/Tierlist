import json,re,xis
from concurrent.futures import ThreadPoolExecutor as P
R='/home/user/Tierlist/.recordings/wn50/';C=json.load(open(R+'clubs.json'))
NAT=set("Spain Brazil Argentina Portugal England Germany France Italy Belgium Netherlands Croatia Morocco Senegal Ghana Nigeria Egypt Algeria Wales Scotland Colombia Uruguay Chile Poland Serbia Slovakia Slovenia Switzerland Sweden Denmark Norway Finland Turkey Türkiye Japan Australia Austria Greece Ukraine Mali Cameroon Gabon Canada".split())
def h(i):
    try: t=xis.g(f'https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/{i}/bio').get('teamHistory',[])
    except Exception as e: return i,None
    o=[]
    for x in t:
        n=x['displayName']
        if n in NAT or re.search(r'All-Stars|\bU-?\d\d|U\d\d| II$| B$|Ivory|Republic|Bosnia|Costa Rica|South Korea|United States|Burkina',n): continue
        a=re.findall(r'\d{4}|CURRENT',x.get('seasons','').upper());o.append((n,x['id'],a[0] if a else '',a[-1] if a else ''))
    return i,o
with P(16) as p: H=dict(p.map(h,C))
json.dump(H,open(R+'hist.json','w'),ensure_ascii=False)
for i,c in C.items():
    o=H[i]
    if not o: print('NOHIST',c['name'],c.get('team'),c.get('active'));continue
    b=max(o,key=lambda z:(z[3]=='CURRENT',z[3],z[2]))
    if b[0]!=c.get('team') or (bool(c.get('active'))!=(b[3]=='CURRENT')) or (c['active'] and int(b[3] if b[3].isdigit() else 2026)<2026): print(f"{c['name']} {c.get('age')} | says {c.get('team')} {'A' if c['active'] else 'x'} |",' ; '.join(f"{z[0]} {z[2]}-{z[3]}" for z in sorted(o,key=lambda z:(z[3]=='CURRENT',z[3],z[2]))[-3:][::-1]))
