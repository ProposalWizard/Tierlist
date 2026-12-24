"""links.py url regex : links on a page that match"""
import re,sys,urllib.request,urllib.parse,html
s=urllib.request.urlopen(urllib.request.Request(sys.argv[1],headers={'User-Agent':'KitLookup/1.0'}),timeout=20).read().decode('utf8','ignore')
for u in sorted({urllib.parse.urljoin(sys.argv[1],html.unescape(x)) for x in re.findall(r'href="([^"]+)"',s) if re.search(sys.argv[2],x,re.I)}):print(u)
