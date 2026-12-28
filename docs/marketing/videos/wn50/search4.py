import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
O="/home/user/Tierlist/.recordings/wn50/search2";os.makedirs(O,exist_ok=True)
Q={"madrid16b":["Real Madrid once inicial final Milan 2016 foto de equipo posando Atletico Undecima","Real Madrid players pose for team photo before Champions League final San Siro May 28 2016"],
"madrid17b":["Real Madrid once inicial final Cardiff 2017 foto de equipo posando camiseta morada","Real Madrid players pose team photo before Champions League final Cardiff June 3 2017"],
"juve17b":["Juventus foto di squadra finale Cardiff 2017 formazione in posa","Juventus players pose team photo before Champions League final June 2017"],
"barca17b":["Barcelona once inicial PSG remontada 2017 foto de equipo posando","Barcelona players pose team photo Champions League 2017 Messi Suarez Neymar Iniesta Ter Stegen Umtiti"],
"france18b":["France players pose team photo before World Cup final Croatia July 15 2018","equipe de France onze titulaire finale Coupe du monde 2018 photo d'equipe"],
"psg25b":["PSG players pose team photo before Champions League final Inter Munich May 31 2025","PSG onze titulaire finale Ligue des champions 2025 photo d'equipe pose"],
"leicester16u":["Leicester City players pose for team photo August 2015 pre season Kante Okazaki Mahrez","Leicester City official squad photo 2015-16 season sitting rows","Leicester City eleven players lined up before kick off 2016 Kante Huth Morgan Fuchs handshake line"]}
def run(s):
    f=f"{O}/{s}.json"
    if os.path.exists(f): return s,'have'
    b=json.dumps({"queries":Q[s],"maxResultsPerQuery":30}).encode()
    try:
        r=urllib.request.Request("https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.25&timeout=170",data=b,headers={"Content-Type":"application/json"});d=json.load(urllib.request.urlopen(r,timeout=180));json.dump(d,open(f,"w"));return s,len(d)
    except Exception as e: return s,str(e)[:120]
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(run,sys.argv[1:] or list(Q)): print(*r,flush=True)
