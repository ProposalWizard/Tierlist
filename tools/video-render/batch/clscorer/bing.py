# Bing image search scraper: bing_images(query) -> [{t,murl,turl,w,h}]
import re,json,html,urllib.request,urllib.parse
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
def bing_images(q,n=35,first=1):
    u='https://www.bing.com/images/search?'+urllib.parse.urlencode({'q':q,'first':first,'form':'HDRSC2'})
    h=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA,'Accept-Language':'en-GB,en;q=0.9'}),timeout=40).read().decode('utf8','ignore')
    out=[]
    for m in re.finditer(r'class="iusc"[^>]*? m="([^"]+)"',h):
        try:d=json.loads(html.unescape(m.group(1)))
        except Exception:continue
        out.append(dict(t=d.get('t',''),murl=d.get('murl',''),turl=d.get('turl',''),purl=d.get('purl','')))
        if len(out)>=n:break
    return out
if __name__=='__main__':
    import sys
    for r in bing_images(sys.argv[1])[:12]:print(r['t'][:90],'|',r['murl'][:100])
