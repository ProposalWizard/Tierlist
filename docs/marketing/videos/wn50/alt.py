# other photos for the teams the image filter refused: search, keep >=1100 px wide pictures with 9+ faces, print a sheet
import json,os,sys,cv2,numpy as np,urllib.request
from concurrent.futures import ThreadPoolExecutor as P
B='/home/user/Tierlist/.recordings/wn50/';O=B+'alt/';os.makedirs(O,exist_ok=True)
Q={"chelsea05":["Chelsea 2005 team photo line up Champions League Barcelona Terry Lampard Drogba Makelele","Chelsea 2004-05 starting eleven team group Mourinho","Chelsea team group Liverpool Champions League semi final 2005"],
"wales16b":["Wales starting eleven team photo Euro 2016 Belgium quarter final line up","Wales team group Portugal semi final Euro 2016 Lyon","Wales team line up Russia Toulouse Euro 2016 Bale Ramsey Allen"],
"madrid02":["Real Madrid 2002 final Glasgow team photo line up Zidane Raul Figo","Real Madrid 2002 Bayer Leverkusen once inicial Hampden foto equipo","Real Madrid galacticos 2003 team photo starting eleven"],
"holland10b":["Netherlands World Cup 2010 team photo line up Sneijder Robben Van Persie","Holland starting eleven 2010 World Cup Brazil quarter final team group","Nederlands elftal WK 2010 elftalfoto finale"],
"bayern13":["Bayern Munich team group Champions League final Wembley 25 May 2013 line up","Bayern München Mannschaftsfoto Finale Wembley 2013 Startelf","Bayern Munich 2013 final starting eleven team photo Neuer Dante Mandzukic Ribery"],
"juve17":["Juventus team group Barcelona Champions League quarter final April 2017 line up","Juventus starting eleven Champions League final Cardiff 2017 team photo","Juventus formazione 2017 foto squadra Barzagli Khedira Mandzukic Buffon"],
"juve15":["Juventus team group Champions League 2015 Monaco Real Madrid semi final line up","Juventus formazione 2015 foto squadra Tevez Pirlo Vidal Morata Buffon","Juventus team photo Bernabeu May 2015"],
"milan07":["AC Milan team group Champions League final Athens 23 May 2007 line up","Milan 2007 finale Atene formazione foto squadra Inzaghi Kaka Maldini","AC Milan 2007 final Liverpool starting eleven team photo"],
"atletico14":["Atletico Madrid team group Champions League final Lisbon 24 May 2014 line up","Atletico de Madrid once inicial final Lisboa 2014 foto equipo","Atletico Madrid team photo Stamford Bridge Camp Nou 2014 Diego Costa Courtois Koke"],
"juve20":["Juventus team photo Champions League 2020 Ronaldo Dybala De Ligt line up","Juventus starting eleven team group 2019-20 Serie A Allianz Stadium","Juventus team line up Atletico Madrid November 2019","Juventus foto squadra 2020 formazione"],
"united08":["Manchester United team photo Champions League 2008 line up Ronaldo Rooney Tevez","Manchester United team group Barcelona semi final April 2008 Old Trafford","Man Utd 2008 team line up Roma Lyon Champions League","Manchester United 2007-08 starting eleven photo"],
"united99":["Manchester United 1999 team photo Juventus semi final Turin line up","Manchester United 1999 treble team line up Beckham Scholes Keane Giggs","Man Utd 1998-99 team group Inter Milan quarter final","Manchester United 1999 FA Cup final team photo"],
"portugal16":["Portugal team photo Euro 2016 line up Ronaldo Pepe Nani","Portugal Euro 2016 semi final Wales team group","Portugal starting eleven Hungary Austria Euro 2016 team photo","selecao portugal equipa 2016 onze foto"]}
def s(k):
    b=json.dumps({"queries":Q[k],"maxResultsPerQuery":30}).encode();r=urllib.request.Request("https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.35&timeout=280",data=b,headers={"Content-Type":"application/json"})
    try: d=json.load(urllib.request.urlopen(r,timeout=300))
    except Exception as e: print(k,e);d=[]
    json.dump(d,open(O+k+'.json','w'));return k,d
bad=('alamy','shutterstock','gettyimages','dreamstime','istock','123rf','imago','depositphotos','pinterest','ebay','etsy','facebook','instagram','tiktok','youtube','ytimg')
def g(x):
    u=x.get('imageUrl') or ''
    if any(b in (u+str(x.get('contentUrl',''))+str(x.get('sourceUrl',''))).lower() for b in bad): return
    try: i=cv2.imdecode(np.frombuffer(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=9).read(),np.uint8),1)
    except Exception: return
    if i is None or i.shape[1]<1100 or not 1.2<i.shape[1]/i.shape[0]<2.2: return
    return u,i
for k,d in [s(k) for k in (sys.argv[1:] or Q)]:
    N=cv2.FaceDetectorYN.create(B+'yunet.onnx','',(320,320),.6,.3,50);C=[];seen=set()
    with P(6) as p:
        for r in p.map(g,d):
            if r is None: continue
            u,i=r;t=cv2.resize(i,(9,8));t=(t[:,1:].sum(2)>t[:,:-1].sum(2)).tobytes()
            if t in seen: continue
            seen.add(t);w=1200;j=cv2.resize(i,(w,round(i.shape[0]*w/i.shape[1])));N.setInputSize((w,j.shape[0]));f=N.detect(j)[1];n=0 if f is None else sum(q[2]>22 for q in f)
            if 9<=n<=16: C.append((n,u,i,j))
    C.sort(key=lambda c:-c[2].shape[1]);S=[]
    for q,(n,u,i,j) in enumerate(C[:12]):
        cv2.imwrite(f'{O}{k}_{q}.png',i);j=cv2.resize(j,(480,300));cv2.putText(j,f'{q} {i.shape[1]}px {u.split("/")[2][:32]}',(4,294),0,.5,(0,255,255),1);S.append(j)
    while len(S)%4: S.append(np.zeros((300,480,3),np.uint8))
    if S: cv2.imwrite(f'/tmp/alt_{k}.jpg',np.vstack([np.hstack(S[a:a+4]) for a in range(0,len(S),4)]))
    json.dump([c[1] for c in C[:12]],open(O+k+'_urls.json','w'));print(k,len(d),len(C),flush=True)
