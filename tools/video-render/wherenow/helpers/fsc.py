"""fsc.py <key>=<site team page> ... : finds the 26-27 home shirt page on footballshirtculture and saves its pictures k/<key>h_NN.jpg"""
import re,sys,urllib.request,subprocess
G=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=20).read().decode('utf8','ignore')
B='https://www.footballshirtculture.com/'
for a in sys.argv[1:]:
    k,t=a.split('=')
    try:s=G(B+t+'.html')
    except Exception as e:print(k,'page',e);continue
    L=[x for x in dict.fromkeys(re.findall(r'href="(/new-kits/[^"]+)"',s)) if re.search(r'26-?27|2026',x)];h=[x for x in L if 'home' in x and 'women' not in x]
    print(k,h[:2] or L[:6])
    if h:subprocess.run([sys.executable,'-I','kit.py',k+'h',B[:-1]+h[0]],stdout=subprocess.DEVNULL)
