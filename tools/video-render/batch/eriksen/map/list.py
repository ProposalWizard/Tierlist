import json,urllib.request,urllib.parse,sys
def api(**p):
    p['format']='json';u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)
    import time
    for k in range(8):
        try:return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'knowitball-video/1.0 (football video project)'})))
        except urllib.error.HTTPError as e:
            if e.code!=429:raise
            time.sleep(8*(k+1))
    raise SystemExit('rate limited')
seen=set();out=[]
def cat(c,depth=0):
    r=api(action='query',generator='categorymembers',gcmtitle=c,gcmlimit=50,gcmtype='file|subcat',prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=900)
    for pg in r.get('query',{}).get('pages',{}).values():
        t=pg['title']
        if t in seen:continue
        seen.add(t)
        if t.startswith('Category:'):
            if depth<2:cat(t,depth+1)
        else:
            ii=pg.get('imageinfo',[{}])[0];m=ii.get('extmetadata',{})
            out.append(dict(t=t,date=m.get('DateTimeOriginal',{}).get('value','') or m.get('DateTime',{}).get('value',''),thumb=ii.get('thumburl'),url=ii.get('url'),w=ii.get('width'),h=ii.get('height'),lic=m.get('LicenseShortName',{}).get('value',''),art=m.get('Artist',{}).get('value','')[:80]))
cat('Category:Christian Eriksen')
json.dump(out,open('commons.json','w'),indent=1)
print(len(out))
for o in sorted(out,key=lambda o:o['date']):print(o['date'][:10],o['t'][:70],o['w'],o['lic'])
