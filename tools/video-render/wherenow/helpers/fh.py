"""fh.py <key>=<words in the title> ... : finds '<team> 26-27 home kit released' style pages on the FootyHeadlines team/league pages"""
import re,sys,urllib.request,urllib.parse,html
G=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=20).read().decode('utf8','ignore')
for t in sys.argv[1:]:
    try:s=G('https://www.footyheadlines.com/team/'+urllib.parse.quote(t))
    except Exception as e:print('==',t,e);continue
    L=[x for x in dict.fromkeys(re.findall(r'href="([^"]+\.html)"',s)) if re.search(r'26-?27|2026',x) and re.search(r'home|kits|goalkeeper|gk',x)]
    print('==',t);[print('  ',x) for x in L[:6]]
