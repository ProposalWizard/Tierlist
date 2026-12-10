import sys,time,urllib.request,unicodedata,re,json
import cv2,numpy as np
cv2.setNumThreads(0)
from ddgs import DDGS
norm=lambda x:unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
P={'kounde':('kounde','Jules Koundé','Barcelona'),'vinicius':('vinicius','Vinícius Júnior','Real Madrid'),'olise':('olise','Michael Olise','Bayern Munich'),'kdb':('bruyne','Kevin De Bruyne','Napoli'),'haaland':('haaland','Erling Haaland','Manchester City'),'aitnouri':('nouri','Rayan Aït-Nouri','Manchester City'),'richarlison':('richarlison','Richarlison','Tottenham'),'rfernandez':('fernandez','Roberto Fernández','Espanyol'),'mazraoui':('mazraoui','Noussair Mazraoui','Manchester United'),'lisandro':('lisandro','Lisandro Martínez','Manchester United'),'nusa':('nusa','Antonio Nusa','RB Leipzig'),'abde':('abde','Abde Ezzalzouli','Real Betis'),'nico':('williams','Nico Williams','Athletic Club'),'raum':('raum','David Raum','RB Leipzig'),'endrick':('endrick','Endrick','Real Madrid')}
YR=re.compile(r'2026|2027|26[-/]27|26_27')
log={}
for k,(key,name,club) in P.items():
    got=0;seen=set();log[k]=[]
    for q in (f'{name} {club} 2026-27',f'{name} 2026',f'{name} {club} December 2026'):
        if got>=4:break
        try:rs=DDGS().images(q,max_results=40)
        except Exception as e:time.sleep(3);continue
        for r in rs:
            if got>=4:break
            if r['image'] in seen:continue
            seen.add(r['image']);t=r['title']+' '+r['image']+' '+str(r.get('source',''))
            if key not in norm(t) or not YR.search(t):continue
            try:
                d=urllib.request.urlopen(urllib.request.Request(r['image'],headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
                im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
                if im is None:continue
                h,w=im.shape[:2]
                if h<500 or w<400:continue
                g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
                if len(CASC.detectMultiScale(g,1.1,6,minSize=(60,60)))<1:continue
                cv2.imwrite(f'raw26/{k}_{got}.jpg',im);log[k].append(r['title'][:90]);got+=1
            except Exception:pass
        time.sleep(1.5)
    print(k,got,flush=True)
json.dump(log,open('raw26/log.json','w'),ensure_ascii=False,indent=1)
