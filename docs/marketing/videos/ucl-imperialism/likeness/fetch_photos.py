"""Fetch Wikipedia page + thumbnail for the top 20 players of each club (batched, throttled).
Photos go to .recordings/ (git-ignored). Resumable. Writes meta.json."""
import json, os, re, time, urllib.parse, urllib.request, urllib.error
ROOT='/home/user/Tierlist'
SQ=ROOT+'/docs/marketing/videos/ucl-imperialism/data/squads.json'
OUT=ROOT+'/.recordings/ucl-imperialism/likeness'
UA={'User-Agent':'likeness-research/1.0 (football video project)'}
def get(url,binary=False):
    for i in range(200):
        try:
            b=urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=40).read()
            time.sleep(15 if 'api.php' in url else 0.7); return b
        except urllib.error.HTTPError as e:
            if e.code==429 and 'api.php' not in url and int(e.headers.get('retry-after','60'))>90: raise
            if e.code==429: print('429',url[:70],e.headers.get('retry-after'),flush=True); time.sleep(int(e.headers.get('retry-after','60'))+2); continue
            raise
    raise Exception('429')
API='https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages|description|pageprops&ppprop=wikibase_item&piprop=thumbnail&pithumbsize=330&titles='
def batch(titles):
    q=json.loads(get(API+urllib.parse.quote('|'.join(titles))))['query']
    redir={}
    for k in ('normalized','redirects'):
        for r in q.get(k,[]): redir[r['from']]=r['to']
    pages={p['title']:p for p in q['pages'].values()}
    out={}
    for t in titles:
        x=t
        for _ in range(3): x=redir.get(x,x)
        p=pages.get(x)
        out[t]=p if p and 'missing' not in p else None
    return out
def fb(p): return p and re.search(r'football|soccer|goalkeeper',p.get('description',''),re.I)
def slug(s): return re.sub(r'[^A-Za-z0-9]+','_',s)
if __name__=='__main__':
    d=json.load(open(SQ)); jobs=[]
    for c,v in d.items():
        for p in sorted(v['players'],key=lambda p:-p['ovr'])[:20]: jobs.append((c,p['name']))
    os.makedirs(OUT+'/photos',exist_ok=True)
    cache=json.load(open(OUT+'/meta.json')) if os.path.exists(OUT+'/meta.json') else {}
    todo=[j for j in jobs if f'{j[0]}|{j[1]}' not in cache]
    for i in range(0,len(todo),24):
        chunk=todo[i:i+24]; titles=[]
        for c,n in chunk: titles+= [n+' (footballer)',n]
        r=batch(titles)
        for c,n in chunk:
            p=r[n+' (footballer)'] if fb(r[n+' (footballer)']) else (r[n] if fb(r[n]) else None)
            m={'club':c,'name':n,'file':f"{OUT}/photos/{slug(c)}__{slug(n)}.jpg",'page':None,'img':None}
            if p:
                m['page']='https://en.wikipedia.org/wiki/'+urllib.parse.quote(p['title'].replace(' ','_'))
                m['extract']=p.get('description','');m['qid']=(p.get('pageprops') or {}).get('wikibase_item')
                th=(p.get('thumbnail') or {}).get('source')
                if th:
                    try:
                        b=get(th); open(m['file'],'wb').write(b); m['img']=th.split('?')[0]
                    except Exception as e: m['err']=str(e); m['pending_img']=th.split('?')[0]; m['pending_url']=th
            cache[f'{c}|{n}']=m
        json.dump(cache,open(OUT+'/meta.json','w'),ensure_ascii=False,indent=1)
        print(i,len(todo),flush=True)
    print(len(cache),sum(1 for r in cache.values() if r['img']),'with photo')
