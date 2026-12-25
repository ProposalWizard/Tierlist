import json,os,sys,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from names import N
F="/home/user/Tierlist/.recordings/wn50/status.json"; S=json.load(open(F)) if os.path.exists(F) else {}
def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
def go(q):
    try:
        d=get('https://site.web.api.espn.com/apis/search/v2?limit=6&type=player&query='+urllib.parse.quote(q)); r=[]
        for c in [c for r_ in d.get('results',[]) for c in r_.get('contents',[]) if c.get('uid','').startswith('s:600~a:')][:3]:
            aid=c['uid'].split('a:')[1]; a=get(f'https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/{aid}').get('athlete',{}); t=a.get('team') or {}
            r.append(dict(id=aid,name=a.get('displayName'),age=a.get('age'),team=t.get('displayName'),tid=t.get('id'),active=a.get('active')))
        n=get('https://site.web.api.espn.com/apis/search/v2?limit=10&query='+urllib.parse.quote(q+' retire')); k=q.split()[-1].lower()
        h=[(x.get('date') or '')[:10]+' '+x['displayName'] for r_ in n.get('results',[]) if r_.get('type') in('article','video') for x in r_.get('contents',[]) if k in x.get('displayName','').lower()][:4]
        return q,dict(c=r,news=h)
    except Exception as e: return q,dict(err=str(e)[:60],c=[],news=[])
if __name__=="__main__":
    L=sorted({p for _,v in N.values() for p in v.split(',') if p!='-'}); L=[p for p in L if not S.get(p,{}).get('c')]
    with ThreadPoolExecutor(12) as ex:
        for q,r in ex.map(go,L): S[q]=r
    json.dump(S,open(F,'w'),indent=1)
    for q in L:
        c=S[q]['c'][:2]; print(f"{q:<22}",' / '.join(f"{x['name']} {x['age']} {x['team']} {'A' if x['active'] else 'inactive'}" for x in c) or S[q].get('err','none'),'|',' ; '.join(S[q]['news'][:2])[:150])
