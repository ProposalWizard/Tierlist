"""Fill missing Wikidata qids (first batch of players was fetched before qids were saved), one batched call per 50 titles."""
import json,sys,urllib.parse
sys.path.insert(0,'.')
from fetch_photos import *
meta=json.load(open(OUT+'/meta.json'))
need=[k for k,m in meta.items() if m['page'] and not m.get('qid')]
print(len(need),flush=True)
for i in range(0,len(need),50):
    ch=need[i:i+50]; t2k={}
    for k in ch: t2k[urllib.parse.unquote(meta[k]['page'].rsplit('/wiki/',1)[1]).replace('_',' ')]=k
    q=json.loads(get('https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles='+urllib.parse.quote('|'.join(t2k))))['query']
    red={r['from']:r['to'] for r in q.get('redirects',[])+q.get('normalized',[])}
    pg={p['title']:p for p in q['pages'].values()}
    for t,k in t2k.items():
        p=pg.get(red.get(t,t))
        if p: meta[k]['qid']=(p.get('pageprops') or {}).get('wikibase_item')
    json.dump(meta,open(OUT+'/meta.json','w'),ensure_ascii=False,indent=1)
