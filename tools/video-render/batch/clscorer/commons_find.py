# Slow, polite Commons search: for each player, list files with date taken, licence and size. python3 commons_find.py out.json "Name|query" ...
import sys,json,time,urllib.request,urllib.parse
UA='research-script/1.0 (football photo lookup)'
def api(**p):
    p['format']='json';u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)
    for k in range(8):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=40);d=json.load(r);time.sleep(3);return d
        except Exception as e:
            w=15*(k+1);print('retry',k,str(e)[:60],w,flush=True);time.sleep(w)
    return None
out={};outf=sys.argv[1];args=open(sys.argv[2][1:]).read().split('\n') if sys.argv[2].startswith('@') else sys.argv[2:]
for item in args:
    name,_,q=item.partition('|');q=q or name
    d=api(action='query',list='search',srnamespace=6,srlimit=40,srsearch=q)
    if not d:out[name]=[];continue
    titles=[x['title'] for x in d['query']['search']];res=[]
    for i in range(0,len(titles),25):
        e=api(action='query',prop='imageinfo',iiprop='extmetadata|size|url',iiextmetadatafilter='DateTimeOriginal|LicenseShortName|ObjectName',titles='|'.join(titles[i:i+25]))
        if not e:continue
        for pg in e['query']['pages'].values():
            ii=(pg.get('imageinfo') or [{}])[0];m=ii.get('extmetadata',{})
            res.append(dict(t=pg['title'],date=m.get('DateTimeOriginal',{}).get('value','')[:60],lic=m.get('LicenseShortName',{}).get('value',''),w=ii.get('width'),h=ii.get('height'),url=ii.get('url')))
    out[name]=res;print(name,len(res),flush=True);json.dump(out,open(outf,'w'),indent=1,ensure_ascii=False)
