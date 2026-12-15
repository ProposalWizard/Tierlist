import sys,urllib.request,io,re,cv2,numpy as np
from ddgs import DDGS
from PIL import Image
fc=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
P={"kvara":["Khvicha Kvaratskhelia PSG","Kvaratskhelia PSG goal","Kvaratskhelia Champions League","Kvaratskhelia Ligue 1","Kvaratskhelia Georgia"],
"diaz":["Luis Diaz Bayern Munich","Luis Diaz Bayern goal","Luis Diaz Bundesliga","Luis Diaz Champions League Bayern","Luis Diaz Colombia"],
"leao":["Rafael Leao AC Milan","Leao Milan goal","Leao Serie A Milan","Rafael Leao Portugal","Leao Milan Champions League"],
"raphinha":["Raphinha Barcelona","Raphinha Barcelona goal","Raphinha La Liga","Raphinha Brazil","Raphinha Champions League Barcelona"],
"nico":["Nico Williams Athletic Club","Nico Williams Spain","Nico Williams Athletic goal","Nico Williams La Liga","Nico Williams Barcelona"],
"leao2":["Leao Milan Napoli","Rafael Leao Allegri","Leao Milan Inter derby","Leao Milan Juventus","Rafael Leao Milan interview","Rafael Leao celebrates"],
"kvara2":["Kvaratskhelia Luis Enrique PSG","Kvaratskhelia PSG Marseille","Kvaratskhelia PSG Bayern","Khvicha Kvaratskhelia celebrates","Kvaratskhelia PSG Lens","Kvaratskhelia Paris Saint-Germain"],
"doku":["Jeremy Doku Manchester City","Doku Man City goal","Doku Belgium"],
"gordon":["Anthony Gordon Newcastle","Anthony Gordon Newcastle goal","Gordon Newcastle Champions League"],
"rashford":["Marcus Rashford Barcelona","Rashford Barcelona goal","Rashford Barcelona Champions League"],
"leao3":["Rafael Leao","Leao AC Milan goal celebration","Rafael Leao Milan","Leao Milan Fiorentina","Leao Milan Roma"],
"doku2":["Jeremy Doku","Doku Manchester City winger","Jeremy Doku dribble"],
"rash2":["Marcus Rashford","Rashford Barcelona winger","Rashford Aston Villa"],
"donnarumma":["Gianluigi Donnarumma Manchester City","Donnarumma Man City save","Donnarumma Italy goalkeeper","Donnarumma Premier League"],
"courtois":["Thibaut Courtois Real Madrid","Courtois Real Madrid save","Courtois Belgium","Courtois La Liga"],
"raya":["David Raya Arsenal","Raya Arsenal save","Raya Arsenal Champions League","David Raya Spain"],
"alisson":["Alisson Becker Liverpool","Alisson Liverpool save","Alisson Brazil","Alisson Premier League"],
"emi":["Emiliano Martinez Aston Villa","Emi Martinez Villa save","Emiliano Martinez Argentina","Martinez Aston Villa goalkeeper"],
"joang":["Joan Garcia Barcelona","Joan Garcia Barcelona save","Joan Garcia goalkeeper","Joan Garcia La Liga"],
"raya2":["David Raya","Raya goalkeeper Arsenal clean sheet","Raya Arsenal Premier League","Arsenal goalkeeper Raya Arteta"],
"oblak":["Jan Oblak Atletico Madrid","Oblak Atletico save","Oblak goalkeeper"],
"vini":["Vinicius Junior Real Madrid goal","Vinicius Real Madrid Champions League","Vinicius Brazil","Vinicius Real Madrid La Liga","Vinicius Junior celebrates"]}
k=sys.argv[1];n=0;seen=set()
for q in P[k]:
    try:r=list(DDGS().news(q,max_results=25,backend='bing'))
    except Exception:continue
    for x in r:
        u=x['url']
        if u in seen or x['date']<'2026-03':continue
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
            im.save(f'cand/{k}_{n}.jpg',quality=93);print(k,n,im.size,(int(fx),int(fy),int(fw)),x['date'][:10],x['source'],x['title'][:60],flush=True);n+=1
        except Exception:pass
print('FIN',k)
