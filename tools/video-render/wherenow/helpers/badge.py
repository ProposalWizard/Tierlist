"""badge.py <key>=<fotmob team id> ... -> badges/<key>.png"""
import sys,urllib.request
for a in sys.argv[1:]:
    k,i=a.split('=');b=urllib.request.urlopen(urllib.request.Request(f'https://images.fotmob.com/image_resources/logo/teamlogo/{i}.png',headers={'User-Agent':'KitLookup/1.0'}),timeout=20).read();open(f'badges/{k}.png','wb').write(b);print(k,len(b))
