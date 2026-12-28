"""mkt.py : team.json from list.py in this folder (P, title, out, old, thumb) + extra.json"""
import json,os,runpy
v=runpy.run_path('list.py');X=json.load(open('extra.json')) if os.path.exists('extra.json') else {};L=[]
for p in v['P']:
    d=dict(k=p[0],i=p[1],b=p[2])
    if len(p)>3:d.update(real=True,who=p[3],kit=p[4],shirt=p[5],shorts=p[6],socks=p[7])
    d.update(X.get(p[0],{}));L.append(d)
json.dump(dict(title=v['title'],out=v['out'],old=v['old'],players=L,thumb=v['thumb'],**v.get('more',{})),open('team.json','w'),indent=1,ensure_ascii=False)
