import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
O="/home/user/Tierlist/.recordings/wn50/search"
Q={
"soton15":["Southampton FC starting line up photo Premier League 2015 Pelle Tadic Mane Wanyama","Southampton team group Vitesse Arnhem Europa League July 2015","sbnation Southampton 2015-16 season preview team"],
"leicester21":["Leicester City team group Europa League November 2020 Braga Zorya","Leicester City v Slavia Prague February 2021 team line up","Leicester team photo Napoli September 2021 Europa League King Power"],
"bayern20":["Bayern München Mannschaftsfoto Champions League Finale 2020 Startelf","Bayern Munich team group Olympiacos Red Star 2019 Champions League line up","Bayern Munich team photo Lyon semi final August 2020","bavarianfootballworks Bayern 2020 team line up Super Cup Sevilla Budapest"],
"chelsea17":["Chelsea team group Qarabag Atletico Madrid Roma September 2017 line up","Chelsea team photo Barcelona Champions League 2018 Hazard Willian Fabregas","Chelsea line up Camp Nou March 2018 team picture"],
"city12":["Manchester City team group Champions League 2011 Villarreal Napoli line up Aguero Silva","Manchester City team photo Real Madrid Bernabeu September 2012","Manchester City line up Community Shield 2012 team photo Tevez Aguero Toure"],
"dortmund13":["Borussia Dortmund Mannschaftsfoto Champions League Finale 2013 Startelf","Dortmund team group Malaga quarter final 2013 Lewandowski Reus Gotze","feartheway Borussia Dortmund 2012-13 team line up"],
"dortmund24":["Borussia Dortmund Mannschaftsfoto Champions League Finale 2024 Wembley Startelf","Dortmund team group PSG Parc des Princes May 2024 line up","BVB starting eleven Champions League final Wembley 2024 bleacher report"],
"brazil14":["Brazil team group World Cup 2014 Croatia opening match Neymar line up","Brazil line up Colombia quarter final 2014 Fortaleza team photo Neymar Thiago Silva","Selecao brasileira foto oficial time Copa 2014 titular"],
"arsenal20":["Arsenal team group FA Cup final August 2020 empty Wembley","Arsenal starting XI Frankfurt Standard Liege Vitoria 2019 Europa League team photo","Arsenal team photo Community Shield 2020 Liverpool"],
"united08":["Manchester United team group Luzhniki stadium 21 May 2008","Man Utd 2008 Champions League final team where are they now line up photo"],
"chelsea12":["Chelsea team group Allianz Arena 19 May 2012 Cech Cahill Luiz Bosingwa Mikel","football.london Chelsea Champions League winning squad of 2012 what happened next"],
"realmadrid":["x"]}
del Q["realmadrid"]
def run(s):
    f=f"{O}/{s}.json"; old=json.load(open(f))
    if any(x.get('query') in Q[s] for x in old): return s,'have'
    b=json.dumps({"queries":Q[s],"maxResultsPerQuery":30}).encode()
    for k in range(3):
        try:
            r=urllib.request.Request("https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.35&timeout=280",data=b,headers={"Content-Type":"application/json"})
            d=json.load(urllib.request.urlopen(r,timeout=300)); json.dump(old+d,open(f,"w")); return s,len(old)+len(d)
        except Exception as e: err=str(e)[:80]
    return s,err
with ThreadPoolExecutor(10) as ex:
    for r in ex.map(run,sys.argv[1:] or list(Q)): print(*r,flush=True)
