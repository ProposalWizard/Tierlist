import sys,urllib.request,io,re,cv2,numpy as np
from ddgs import DDGS
from PIL import Image
fc=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
P={"mateta":["Jean-Philippe Mateta Crystal Palace","Mateta Palace goal Manchester United","Mateta Selhurst Park","Mateta Palace striker 2026","Mateta Palace Liverpool","Mateta Palace Arsenal"],
"ramon":["Jacobo Ramon Como interview","Jacobo Ramon Italy","Jacobo Ramon Como Serie A match report","Jacobo Ramon Como Juventus","Jacobo Ramon Como Milan","Jacobo Ramon Como Roma","Jacobo Ramon Chelsea interest","Jacobo Ramon buy-back clause","Jacobo Ramon Como","Jacobo Ramon Serie A Como","Jacobo Ramon Como Bologna","Jacobo Ramon defender","Jacobo Ramon Como Inter","Jacobo Ramon Real Madrid"],
"benzema":["Karim Benzema Al Hilal","Benzema Al Hilal goal","Benzema Al Hilal 2026","Benzema Lyon return","Benzema Al-Hilal Saudi Pro League","Karim Benzema training"],
"dke":["Charles De Ketelaere Atalanta","De Ketelaere Atalanta goal","De Ketelaere Serie A","De Ketelaere Atalanta Champions League","De Ketelaere Atalanta Conference League","Charles De Ketelaere Belgium"],
"balde":["Alejandro Balde Barcelona Valencia","Balde Barcelona training","Balde Barcelona Champions League","Balde Barcelona Getafe","Balde Barcelona Real Madrid El Clasico","Alejandro Balde Roma interest","Alejandro Balde Barcelona","Balde Barcelona La Liga","Balde Barcelona Manchester City Champions League","Balde Barcelona left-back","Balde Barcelona Atletico","Alex Balde Barca"]}
k=sys.argv[1];n=0;seen=set()
for q in P[k]:
    try:r=list(DDGS().news(q,max_results=25,backend='bing'))
    except Exception:continue
    for x in r:
        u=x['url']
        if u in seen or x['date']<'2026-08':continue
        seen.add(u)
        try:
            h=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read(300000).decode('utf8','ignore')
            m=re.search(r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\'][^>]+content=["\']([^"\']+)',h)
            if not m:continue
            d=urllib.request.urlopen(urllib.request.Request(m.group(1).replace('&amp;','&'),headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read();im=Image.open(io.BytesIO(d)).convert('RGB')
            if im.width<1000:continue
            g=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY);f=fc.detectMultiScale(g,1.1,5,minSize=(90,90))
            if len(f)!=1:continue
            fx,fy,fw,fh=f[0]
            if fy<fh*0.3 or im.height-(fy+fh)<fh*1.6:continue
            im.save(f'cand/{k}b_{n}.jpg',quality=93);print(k,n,im.size,(int(fx),int(fy),int(fw)),x['date'][:10],x['source'],x['title'][:60],flush=True);n+=1
        except Exception:pass
print('FIN',k)
