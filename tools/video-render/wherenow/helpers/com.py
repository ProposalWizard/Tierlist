"""com.py <category> ...: files in Commons categories, one polite request each"""
import urllib.request,urllib.parse,json,sys,time
for c in sys.argv[1:]:
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='categorymembers',gcmtitle='Category:'+c,gcmlimit=200,prop='imageinfo',iiprop='url|size'))
    for k in range(4):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=30));P=d.get('query',{}).get('pages',{}).values();print('##',c,len(P))
            for p in P:
                i=(p.get('imageinfo') or [{}])[0]
                print('  ',i.get('width'),i.get('height'),p['title'][:120]) if i.get('width',0)>i.get('height',1)*1.2 or p['title'].startswith('Category') else 0
            break
        except urllib.error.HTTPError as e:print(e.code);time.sleep(int(e.headers.get('Retry-After') or 20)+5)
    time.sleep(6)
