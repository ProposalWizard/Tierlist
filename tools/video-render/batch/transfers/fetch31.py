import sys,time,urllib.request,unicodedata,re,json
import cv2,numpy as np
cv2.setNumThreads(0)
from ddgs import DDGS
norm=lambda x:unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
src=open('fetch27.py').read();P=eval('{'+src.split('P={')[1].split('\nMON=')[0])
MON=r'(aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)'
DATE=re.compile(r'(\d{1,2}(st|nd|rd|th)?\s+'+MON+r'\.?,?\s+2026|'+MON+r'\.?\s+\d{1,2}(st|nd|rd|th)?,?\s+2026|'+MON+r'\s+2026|2026[-/](20)?27|2026-(08|09|10|11|12)-\d\d|\d{1,2}\.(08|09|10|11|12)\.2026)',re.I)
NAT=re.compile(r'brazil|morocco|argentina|germany|norway|spain |france|belgium|england|world cup|national team|nations league|qualif|rumour|panini|topps|fifa|ea sports|fc 26|fc 27|wallpaper|render',re.I)
keys=sys.argv[1:]
BE=['google','yahoo','bing','brave']
log={}
for k in keys:
    key,name,clubs=P[k];got=0;seen=set();log[k]=[]
    qs=[]
    for m in('December','November','October','September','August'):
        qs+= [f'{name} of {clubs[0]} {m} 2026 Premier League' if 'city' in clubs[0] or 'united' in clubs[0] else f'{name} of {clubs[0]} {m} 2026 La Liga',f'{name} {m} 2026 action',f'{name} {m} 2026 celebrates']
    qs+=[f'{name} {clubs[0]} 2026/27 season',f'{name} 2026-27 {clubs[0]} match']
    for q in qs:
        if got>=5:break
        for attempt in range(3):
            try:rs=DDGS().images(q,max_results=40,backend=BE[attempt%len(BE)]);break
            except Exception as e:rs=[];time.sleep(4)
        for r in rs:
            if got>=5:break
            if r['image'] in seen:continue
            seen.add(r['image']);t=r['title']+' '+r['image']+' '+str(r.get('source',''));n=norm(t)
            if key not in n or not DATE.search(t) or NAT.search(t):continue
            try:
                d=urllib.request.urlopen(urllib.request.Request(r['image'],headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
                im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
                if im is None:continue
                h,w=im.shape[:2]
                if h<500 or w<400:continue
                g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
                if len(CASC.detectMultiScale(g,1.1,5,minSize=(50,50)))<1:continue
                cv2.imwrite(f'raw30/{k}_{got}.jpg',im);log[k].append(r['title'][:130]);got+=1
            except Exception:pass
        time.sleep(1)
    print(k,got,flush=True)
    json.dump(log,open(f'raw30/log_{k}.json','w'),ensure_ascii=False,indent=1)
