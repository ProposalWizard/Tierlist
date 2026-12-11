import json,time,urllib.request,io,sys,cv2,numpy as np
from ddgs import DDGS
from PIL import Image
import concurrent.futures as cf
P={'adeyemi':('Karim Adeyemi','adeyemi'),'raphinha':('Raphinha Barcelona','raphinha'),'gordon':('Anthony Gordon','gordon'),'fermin':('Fermin Lopez Barcelona','fermin'),'rodri':('Rodri Hernandez Manchester City','rodri'),'olmo':('Dani Olmo Barcelona','olmo'),'kounde':('Jules Kounde Barcelona','kounde'),'cubarsi':('Pau Cubarsi Barcelona','cubars'),'egarcia':('Eric Garcia Barcelona','garc'),'gmartin':('Gerard Martin Barcelona','martin'),'jgarcia':('Joan Garcia goalkeeper Barcelona','garc'),
'ndiaye':('Iliman Ndiaye','ndiaye'),'haaland':('Erling Haaland Manchester City','haaland'),'doku':('Jeremy Doku Manchester City','doku'),'anderson':('Elliot Anderson Nottingham Forest','anderson'),'enzo':('Enzo Fernandez Chelsea','enzo'),'bouaddi':('Ayyoub Bouaddi Lille','bouaddi'),'nunes':('Matheus Nunes Manchester City','nunes'),'khusanov':('Abdukodir Khusanov Manchester City','khusanov'),'guehi':('Marc Guehi','guehi'),'gvardiol':('Josko Gvardiol Manchester City','gvardiol'),'donnarumma':('Gianluigi Donnarumma Manchester City','donnarumma')}
BAD=('alamy','gettyimages','shutterstock','imago','pa.media','reuters','apimages','depositphotos','istock','dreamstime','123rf','dpa','picture-alliance')
fc=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
def one(k):
    q,tok=P[k];out=[]
    for b in ['google','yahoo','bing','brave']:
        try:
            r=list(DDGS().images(q+' face',max_results=25,backend=b))
            out+=[x for x in r if tok in (x['title']+x['image']).lower() and not any(s in (x['image']+x.get('url','')).lower() for s in BAD)]
            if len(out)>=6:break
        except Exception:time.sleep(1)
    best=None
    for x in out[:10]:
        try:
            d=urllib.request.urlopen(urllib.request.Request(x['image'],headers={'User-Agent':'Mozilla/5.0'}),timeout=10).read()
            im=Image.open(io.BytesIO(d)).convert('RGB')
            if min(im.size)<350:continue
            a=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY);f=fc.detectMultiScale(a,1.1,5,minSize=(80,80))
            if len(f)==0:continue
            fx,fy,fw,fh=max(f,key=lambda r:r[2]);s=int(fw*1.9);cx,cy=fx+fw/2,fy+fh/2+fh*.05
            box=(int(cx-s/2),int(cy-s/2),int(cx+s/2),int(cy+s/2));crop=im.crop(box).resize((300,300))
            crop.save(f'faces/{k}.jpg',quality=92);best=x['title'][:40];break
        except Exception:pass
    return k,best,len(out)
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(one,P):print(r,flush=True)
