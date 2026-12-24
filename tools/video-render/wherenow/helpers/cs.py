"""cs.py "search" ... : Wikimedia Commons file search -> title + big url"""
import urllib.request,urllib.parse,json,sys,time
for q in sys.argv[1:]:
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch=q+' filetype:bitmap',gsrnamespace=6,gsrlimit=40,prop='imageinfo',iiprop='url|size'))
    try:d=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=25).read())
    except Exception as e:print('##',q,repr(e)[:80]);time.sleep(5);continue
    P=d.get('query',{}).get('pages',{}).values();print('##',q,len(P))
    for p in P:
        i=p['imageinfo'][0]
        if i['width']>1300 and 1.2<i['width']/i['height']<2.1:print(i['width'],p['title'][5:85],'|',i['url'])
    time.sleep(2)
