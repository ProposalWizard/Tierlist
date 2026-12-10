import sys,time,urllib.request,unicodedata
import cv2,numpy as np
cv2.setNumThreads(0)
from ddgs import DDGS
norm=lambda x:unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
P={'kounde':('kounde',['Jules Koundé','Koundé football','Jules Kounde Chelsea','Koundé Barcelona']),'vinicius':('vinicius',['Vinícius Júnior','Vinicius Jr Real Madrid']),'olise':('olise',['Michael Olise','Olise Bayern Munich']),'kdb':('bruyne',['Kevin De Bruyne','De Bruyne Napoli','Kevin De Bruyne Manchester City']),'haaland':('haaland',['Erling Haaland']),'richarlison':('richarlison',['Richarlison Tottenham','Richarlison']),'rfernandez':('fernandez',['Roberto Fernández Espanyol','Roberto Fernandez striker','Roberto Fernández Espanyol delantero']),'lisandro':('lisandro',['Lisandro Martínez','Lisandro Martinez Manchester United']),'nusa':('nusa',['Antonio Nusa','Nusa Leipzig']),'abde':('abde',['Abde Ezzalzouli','Abde Betis']),'raum':('raum',['David Raum','David Raum Leipzig'])}
for k in (sys.argv[1:] or P):
    key,qs=P[k];got=0;seen=set()
    for q in qs:
        if got>=6:break
        try:rs=DDGS().images(q,max_results=40)
        except Exception as e:print(k,q,'ERR',str(e)[:60]);time.sleep(3);continue
        for r in rs:
            if got>=6:break
            if r['image'] in seen:continue
            seen.add(r['image'])
            if key not in norm(r['title']+r['image']):continue
            try:
                d=urllib.request.urlopen(urllib.request.Request(r['image'],headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
                im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
                if im is None:continue
                h,w=im.shape[:2]
                if h<500 or w<400:continue
                g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);fs=CASC.detectMultiScale(g,1.1,6,minSize=(60,60))
                if len(fs)<1:continue
                cv2.imwrite(f'raw/{k}_{got}.jpg',im);got+=1
            except Exception:pass
        time.sleep(1.5)
    print(k,got,flush=True)
