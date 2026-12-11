import json,time,urllib.request,io,sys,cv2,numpy as np
from ddgs import DDGS
from PIL import Image
import concurrent.futures as cf
P={'pele':('Pele Brazil legend','pel'),'romario':('Romario Brazil striker','rom'),'neymar':('Neymar Jr','neymar'),'ronaldo':('Cristiano Ronaldo Portugal','ronaldo'),'eusebio':('Eusebio Portugal legend','eus'),'pauleta':('Pauleta Portugal striker','pauleta'),'kane':('Harry Kane England','kane'),'shearer':('Alan Shearer England','shearer'),'rooney':('Wayne Rooney England','rooney'),'benzema':('Karim Benzema France','benzema'),'mbappe':('Kylian Mbappe France','mbapp'),'henry':('Thierry Henry France','henry'),'messi':('Lionel Messi Argentina','messi'),'aguero':('Sergio Aguero Argentina','ag'),'higuain':('Gonzalo Higuain Argentina','higua')}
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
