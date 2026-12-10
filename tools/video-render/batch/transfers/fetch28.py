import sys,time,urllib.request,unicodedata,json
import cv2,numpy as np
cv2.setNumThreads(0)
from ddgs import DDGS
exec(open('fetch27.py').read().split('MON=')[0].split('P={')[0].split('norm=')[0])
norm=lambda x:unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
src=open('fetch27.py').read();P=eval('{'+src.split('P={')[1].split('\nMON=')[0])
import re
NAT=re.compile(r'brazil|morocco|argentina|germany|norway|spain|france|belgium|england|world cup|national|nations league|international|euro 20|qualif|uruguay|portugal|algeria|rumour|card|panini|topps|fifa|ea sports|fc 26',re.I)
keys=sys.argv[1:] or list(P)
log={}
for k in keys:
    key,name,clubs=P[k];got=0;seen=set();log[k]=[]
    for tl in('m','y'):
      for q in(f'{name} {clubs[0]}',f'{name} {clubs[0]} match',f'{name} {clubs[0]} 2026-27'):
        if got>=6:break
        try:rs=DDGS().images(q,max_results=60,timelimit=tl)
        except Exception as e:print('err',e);time.sleep(3);continue
        for r in rs:
            if got>=6:break
            if r['image'] in seen:continue
            seen.add(r['image']);t=r['title']+' '+r['image']+' '+str(r.get('source',''));n=norm(t)
            if key not in n or NAT.search(t):continue
            try:
                d=urllib.request.urlopen(urllib.request.Request(r['image'],headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
                im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
                if im is None:continue
                h,w=im.shape[:2]
                if h<500 or w<400:continue
                g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
                if len(CASC.detectMultiScale(g,1.1,5,minSize=(60,60)))<1:continue
                cv2.imwrite(f'raw28/{k}_{tl}{got}.jpg',im);log[k].append((tl,r['title'][:110]));got+=1
            except Exception:pass
        time.sleep(1)
    print(k,got,flush=True)
json.dump(log,open('raw28/log_'+(keys[0] if len(keys)==1 else 'all')+'.json','w'),ensure_ascii=False,indent=1)
