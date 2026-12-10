import sys,os,time,urllib.request
sys.path.insert(0,'../clscorer')
import cv2,numpy as np,unicodedata
norm=lambda x:unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().lower()
cv2.setNumThreads(0)
from bing import bing_images,UA
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
P={'kounde':('Kounde','Jules Kounde Barcelona'),'vinicius':('Vinicius','Vinicius Junior Real Madrid'),'olise':('Olise','Michael Olise Bayern Munich'),'kdb':('Bruyne','Kevin De Bruyne Napoli'),'haaland':('Haaland','Erling Haaland Manchester City'),'aitnouri':('Nouri','Rayan Ait-Nouri Manchester City'),'richarlison':('Richarlison','Richarlison Tottenham'),'rfernandez':('Fernandez','Roberto Fernandez Espanyol'),'mazraoui':('Mazraoui','Noussair Mazraoui Manchester United'),'lisandro':('Martinez','Lisandro Martinez Manchester United'),'nusa':('Nusa','Antonio Nusa RB Leipzig'),'abde':('Abde','Abde Ezzalzouli Real Betis'),'nico':('Nico Williams','Nico Williams Athletic Club'),'raum':('Raum','David Raum RB Leipzig'),'endrick':('Endrick','Endrick Real Madrid')}
for k in (sys.argv[1:] or P):
    key,q=P[k];got=0;seen=set()
    cands=[]
    for qq in (q,q+' football photo'):
        try:cands+=bing_images(qq,40)
        except Exception as e:print('q fail',e)
        time.sleep(.5)
    for r in cands:
        if got>=6:break
        if r['murl'] in seen:continue
        seen.add(r['murl'])
        if norm(key) not in norm(r['t']+r['murl']):continue
        try:
            d=urllib.request.urlopen(urllib.request.Request(r['murl'],headers={'User-Agent':UA}),timeout=15).read()
            im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
            if im is None:continue
            h,w=im.shape[:2]
            if h<500 or w<500:continue
            g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);fs=CASC.detectMultiScale(g,1.1,6,minSize=(60,60))
            if len(fs)<1:continue
            cv2.imwrite(f'raw/{k}_{got}.jpg',im);got+=1
        except Exception:pass
    print(k,got,flush=True)
