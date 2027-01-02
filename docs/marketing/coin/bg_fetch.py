# real background photos: python3 fetch.py <folder> "<search>"  (Google images by Apify, about a cent a search; stock sites with watermarks left out)
import json,urllib.request,os,sys,concurrent.futures as c
from PIL import Image,ImageDraw
d_=sys.argv[1];os.makedirs(d_,exist_ok=True);os.chdir(d_)
b=json.dumps({"queries":[sys.argv[2]],"maxResultsPerQuery":40}).encode()
d=json.load(urllib.request.urlopen(urllib.request.Request("https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.2&timeout=200",data=b,headers={"Content-Type":"application/json"}),timeout=100));json.dump(d,open('g.json','w'));L=[]
def walk(o):
    if isinstance(o,dict):
        if o.get('imageUrl') and o.get('imageHeight',0)>=900 and not any(w in o['imageUrl'] for w in('alamy','getty','shutterstock','dreamstime','lookaside','istock','123rf','depositphotos','tiktok','vecteezy','freepik','adobe')): L.append((o['imageUrl'],o.get('title'),o.get('contentUrl')))
        [walk(v) for v in o.values()]
    elif isinstance(o,list): [walk(v) for v in o]
walk(d)
def g(a):
    i,(u,t,p)=a
    try: open(f'{i:02d}.img','wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read());im=Image.open(f'{i:02d}.img');return i,im.size,(t or '')[:60],p
    except Exception as e: return i,'ERR'
with c.ThreadPoolExecutor(12) as e: [print(d_,x) for x in e.map(g,enumerate(L))]
sh=Image.new('RGB',(2100,960));k=0
for i in range(len(L)):
    try: im=Image.open(f'{i:02d}.img').convert('RGB')
    except: continue
    im.thumbnail((345,230));x,y=k%6*350,k//6*233;sh.paste(im,(x,y));ImageDraw.Draw(sh).text((x+4,y+4),str(i),fill='yellow',font_size=30);k+=1
sh.save('sheet.jpg')
