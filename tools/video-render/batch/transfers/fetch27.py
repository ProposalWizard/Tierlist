import sys,time,urllib.request,unicodedata,re,json
import cv2,numpy as np
cv2.setNumThreads(0)
from ddgs import DDGS
norm=lambda x:unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
# key, name, club words (club kit only), months searched
P={'kounde':('kounde','Jules Koundé',['barcelona','barca']),'vinicius':('vinicius','Vinícius Júnior',['real madrid']),'olise':('olise','Michael Olise',['bayern']),'kdb':('bruyne','Kevin De Bruyne',['napoli']),'haaland':('haaland','Erling Haaland',['manchester city','man city']),'aitnouri':('nouri','Rayan Aït-Nouri',['manchester city','man city']),'richarlison':('richarlison','Richarlison',['tottenham','spurs']),'rfernandez':('fernandez','Roberto Fernández',['espanyol']),'mazraoui':('mazraoui','Noussair Mazraoui',['manchester united','man united']),'lisandro':('lisandro','Lisandro Martínez',['manchester united','man united']),'nusa':('nusa','Antonio Nusa',['leipzig']),'abde':('abde','Abde Ezzalzouli',['betis']),'nico':('williams','Nico Williams',['athletic']),'raum':('raum','David Raum',['leipzig']),'endrick':('endrick','Endrick',['real madrid'])}
MON=r'(aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)'
DATE=re.compile(r'(\d{1,2}(st|nd|rd|th)?\s+'+MON+r'\.?,?\s+2026|'+MON+r'\.?\s+\d{1,2}(st|nd|rd|th)?,?\s+2026|'+MON+r'\s+2026|2026[-/]27|2026-(08|09|10|11|12)-\d\d)',re.I)
NAT=re.compile(r'brazil|morocco|argentina|germany|norway|spain|france|belgium|england|world cup|national|nations league|international|euro 20|qualif',re.I)
log={}
for k,(key,name,clubs) in P.items():
    got=0;seen=set();log[k]=[]
    qs=[f'{name} {clubs[0]} {m} 2026' for m in('August','September','October','November','December')]+[f'{name} {clubs[0]} 2026-27']
    for q in qs:
        if got>=4:break
        try:rs=DDGS().images(q,max_results=40)
        except Exception as e:time.sleep(3);continue
        for r in rs:
            if got>=4:break
            if r['image'] in seen:continue
            seen.add(r['image']);t=r['title']+' '+r['image']+' '+str(r.get('source',''))
            n=norm(t)
            if key not in n or not DATE.search(t) or NAT.search(t) or not any(c in n for c in clubs):continue
            try:
                d=urllib.request.urlopen(urllib.request.Request(r['image'],headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
                im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
                if im is None:continue
                h,w=im.shape[:2]
                if h<500 or w<400:continue
                g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
                if len(CASC.detectMultiScale(g,1.1,6,minSize=(60,60)))<1:continue
                cv2.imwrite(f'raw27/{k}_{got}.jpg',im);log[k].append(r['title'][:140]);got+=1
            except Exception:pass
        time.sleep(1.2)
    print(k,got,flush=True)
json.dump(log,open('raw27/log.json','w'),ensure_ascii=False,indent=1)
