import sys,urllib.request,io,re,cv2,numpy as np,time
from ddgs import DDGS
from PIL import Image
fc=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
Q={"ferguson":["Sir Alex Ferguson Manchester United manager","Alex Ferguson Old Trafford","Sir Alex Ferguson portrait"],
"pochettino":["Mauricio Pochettino Tottenham manager","Pochettino Spurs touchline","Mauricio Pochettino USA coach"],
"guardiola":["Pep Guardiola Manchester City","Guardiola touchline City","Pep Guardiola farewell Manchester City 2026"],
"mourinho":["Jose Mourinho Chelsea manager","Mourinho Stamford Bridge","Jose Mourinho 2026"],
"klopp":["Jurgen Klopp Liverpool manager","Klopp Anfield celebration","Jurgen Klopp 2026"],
"arteta":["Mikel Arteta Arsenal Premier League champions","Arteta Emirates touchline","Mikel Arteta trophy Arsenal 2026"]}
BAD=('pes','fifa','efootball','facemaker','alamy','gettyimages','shutterstock','imago','depositphotos','istock','dreamstime','123rf','picture-alliance','pinterest')
k=sys.argv[1];n=0;seen=set()
def consider(url,meta):
    global n
    if url in seen:return
    seen.add(url)
    try:
        d=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read();im=Image.open(io.BytesIO(d)).convert('RGB')
        if im.width<800:return
        g=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY);f=fc.detectMultiScale(g,1.1,5,minSize=(60,60))
        if len(f)!=1:return
        fx,fy,fw,fh=f[0]
        if fy<fh*0.3 or im.height-(fy+fh)<fh*1.4:return
        im.save(f'cand/{k}_{n}.jpg',quality=93);print(k,n,im.size,(int(fx),int(fy),int(fw)),meta,flush=True);n+=1
    except Exception:pass
for q in Q[k]:
    try:
        for x in DDGS().news(q,max_results=25,backend='bing'):
            u=x['url']
            try:
                h=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read(300000).decode('utf8','ignore')
                m=re.search(r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\'][^>]+content=["\']([^"\']+)',h)
                if m:consider(m.group(1).replace('&amp;','&'),x['date'][:10]+' '+x['source']+' '+x['title'][:50])
            except Exception:pass
    except Exception:pass
    for b in ('bing','google'):
        try:
            for x in DDGS().images(q,max_results=20,backend=b,size='Large'):
                if not any(s in x['image'].lower()+x.get('url','').lower() for s in BAD):consider(x['image'],'img '+x['title'][:50])
        except Exception:pass
print('FIN',k)
