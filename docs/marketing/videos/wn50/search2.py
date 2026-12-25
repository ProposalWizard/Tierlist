import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
O="/home/user/Tierlist/.recordings/wn50/search"
Q={
"arsenal17":["Arsenal starting XI team photo 2017 Sanchez Ozil Xhaka bleacher report","Arsenal line up before match 2016-17 Champions League Bayern team picture","Arsenal players pose team group 2017 Europa League"],
"chelsea17":["Chelsea players pose team photo 2017 Hazard Kante Costa Cahill bleacher report","Chelsea team picture before Champions League match 2017-18 Hazard Kante","Chelsea starting XI line up FA Cup final 2017 Wembley team photo"],
"liverpool14":["Liverpool players pose team photo 2014 Champions League Gerrard Sterling Coutinho Balotelli","Liverpool line up Real Madrid 2014 team picture Anfield bleacher report","Liverpool team photo Gerrard Suarez Sturridge Sterling line up before match 2013"],
"soton15":["Southampton players team photo Europa League 2015 Midtjylland Vitesse line up","Southampton starting XI pose 2015 Van Dijk Mane Pelle team picture","Southampton 2014 line up team photo Koeman Schneiderlin Mane"],
"leicester21":["Leicester City players pose team photo Europa League 2021 Vardy Tielemans Maddison","Leicester City line up team picture 2021 Napoli Legia Spartak","Leicester City starting XI 2020 Europa League team photo"],
"chelsea19":["Chelsea players pose team photo Baku 2019 Europa League final Hazard Giroud Kante","Chelsea line up Eintracht Frankfurt 2019 semi final team photo","Chelsea starting XI Europa League 2018-19 team picture bleacher report"],
"arsenal20":["Arsenal players pose team photo Europa League 2020 Olympiacos Aubameyang Lacazette Saka","Arsenal line up team picture 2019-20 Europa League Pepe Xhaka Luiz","Arsenal starting XI 2020-21 Europa League team photo Aubameyang"],
"barca17":["Barcelona players pose team photo 2016-17 Champions League Neymar Messi Suarez Umtiti","Barcelona line up Juventus April 2017 team photo","Barcelona starting XI 2016 team picture Neymar Messi Suarez bleacher report"],
"villarreal21":["Villarreal line up team photo Champions League 2021 Atalanta Manchester United Danjuma","Villarreal players pose team photo Europa League Arsenal semi final 2021","Villarreal starting XI 2022 Champions League Liverpool semi final team photo"],
"barca20":["Barcelona players pose team photo Champions League 2019-20 Napoli Griezmann Messi Vidal","Barcelona line up Champions League 2019 Dortmund Inter Slavia team photo Messi Suarez Griezmann","Barcelona starting XI 2019 2020 team picture bleacher report"],
"bayern20":["Bayern Munich players pose team photo Champions League 2019-20 Chelsea Tottenham Lewandowski Gnabry Thiago","Bayern Munich line up team picture 2020 DFB Pokal final Super Cup","Bayern Munich starting XI Barcelona 8-2 team photo 2020"],
"dortmund24":["Borussia Dortmund players pose team photo Champions League 2024 PSG semi final Sancho Hummels","Borussia Dortmund line up Atletico Madrid quarter final 2024 team photo","Borussia Dortmund starting XI Wembley 2024 team picture"],
"leverkusen24":["Bayer Leverkusen players pose team photo Europa League final 2024 Dublin Atalanta","Bayer Leverkusen line up Roma West Ham Europa League 2024 team photo Wirtz Xhaka","Bayer Leverkusen starting XI DFB Pokal final 2024 team photo"],
"roma18":["AS Roma players pose team photo Champions League 2018 Liverpool semi final Dzeko De Rossi","AS Roma line up Champions League 2017-18 Chelsea Shakhtar team photo","Roma starting XI 2018 Alisson Manolas Nainggolan team picture"],
"inter21":["Inter Milan players pose team photo 2020-21 Champions League Lukaku Lautaro Hakimi","Inter Milan line up Real Madrid 2020 Champions League team photo","Inter Milan Europa League final 2020 Sevilla team photo Lukaku Lautaro"],
"roma22":["AS Roma players pose team photo Conference League final Tirana 2022 Abraham Zaniolo Smalling","AS Roma line up Leicester semi final 2022 team photo","AS Roma starting XI Europa League final 2023 Budapest Dybala team photo"],
"monaco17":["AS Monaco players pose team photo 2017 Mbappe Falcao Bernardo Silva Fabinho Juventus semi final","AS Monaco line up Manchester City 2017 team picture","AS Monaco starting XI Dortmund April 2017 team photo bleacher report"],
"lille21":["Lille LOSC players pose team photo 2020-21 Europa League Ajax Milan Botman Renato Sanches","Lille line up Champions League 2021 Chelsea Salzburg team photo David Yilmaz","LOSC Lille onze de départ 2021 photo équipe"],
"lyon20":["Olympique Lyonnais players pose team photo Champions League 2020 Juventus Depay Aouar Guimaraes","Olympique Lyonnais line up Bayern semi final 2020 Lisbon team photo","OL Lyon onze de départ 2019 2020 photo équipe Ligue des champions"],
"portugal16":["Portugal players pose team photo Euro 2016 Ronaldo Pepe Nani line up","Portugal starting XI Euro 2016 final Stade de France team photo bleacher report","Portugal line up Wales semi final Euro 2016 team picture"],
"italy21":["Italy players pose team photo Euro 2020 Donnarumma Chiellini Bonucci Jorginho Insigne line up","Italy starting XI Spain semi final Euro 2020 team photo","Italy line up Belgium Euro 2020 Munich team picture"],
"united08":["Manchester United players pose team photo 2008 Ronaldo Rooney Tevez Ferdinand Vidic line up","Manchester United line up Moscow 2008 final team picture","Manchester United starting XI Champions League 2008 Barcelona Roma team photo bleacher report"],
"chelsea12":["Chelsea players pose team photo Munich 2012 Drogba Lampard Cech Luiz line up","Chelsea starting XI Champions League 2012 Barcelona Napoli Benfica team photo","Chelsea 2012 Champions League winners where are they now team photo"],
"leicester16":["Leicester City players pose team photo Champions League 2016 Mahrez Vardy Schmeichel Huth line up","Leicester City line up Atletico Madrid 2017 team photo King Power","Leicester City starting XI Club Brugge Porto Copenhagen 2016 team picture"],
"arsenal04":["Arsenal Invincibles team photo Henry Vieira Bergkamp Pires line up before match Champions League 2004","Arsenal line up Inter Milan 2003 San Siro team photo","Arsenal 2004 starting XI team picture Highbury Lehmann Campbell Toure"],
"city12":["Manchester City players pose team photo 2012 Champions League Aguero Silva Kompany Toure","Manchester City line up 2011 Champions League Napoli Bayern team picture","Manchester City starting XI 2011-12 team photo Balotelli Dzeko bleacher report"],
"atletico14":["Atletico Madrid players pose team photo 2014 Champions League final Lisbon Diego Costa Godin Courtois","Atletico Madrid line up Chelsea semi final 2014 team photo","Atletico Madrid starting XI 2013-14 team picture bleacher report"],
"bayern13":["Bayern Munich players pose team photo Wembley 2013 Robben Ribery Neuer Lahm","Bayern Munich line up Champions League 2013 Barcelona semi final team photo","Bayern Munich starting XI 2013 team picture bleacher report"],
"dortmund13":["Borussia Dortmund players pose team photo Wembley 2013 Reus Lewandowski Gundogan Hummels","Borussia Dortmund line up Real Madrid semi final 2013 team photo","Borussia Dortmund starting XI 2013 Champions League team picture bleacher report"],
"juve17":["Juventus players pose team photo Cardiff 2017 Buffon Dybala Higuain Dani Alves","Juventus line up Monaco Barcelona 2017 Champions League team photo","Juventus starting XI 2017 team picture bleacher report"],
"milan07":["AC Milan players pose team photo Athens 2007 Kaka Maldini Pirlo Inzaghi","AC Milan line up Manchester United San Siro 2007 semi final team photo","AC Milan 2007 Champions League winners where are they now team photo"],
"porto04":["FC Porto team photo Gelsenkirchen 2004 Deco Carvalho Baia Maniche line up","Porto 2004 Champions League winners where are they now Mourinho team photo","FC Porto onze final Liga dos Campeões 2004 equipa foto"],
"spain10":["Spain players pose team photo World Cup 2010 final Casillas Xavi Iniesta Villa line up","Spain starting XI Soccer City 2010 team photo","España once inicial final Mundial 2010 foto equipo"],
"brazil14":["Brazil players pose team photo World Cup 2014 Germany semi final David Luiz Neymar shirt line up","Brazil line up World Cup 2014 Belo Horizonte team photo Oscar Hulk Fred","Brazil 7-1 where are they now team photo starting XI"],
"psg20":["Paris Saint-Germain players pose team photo Champions League August 2020 Leipzig Atalanta Neymar Mbappe Di Maria","PSG line up final 2020 Lisbon team photo","PSG starting XI 2020 Champions League team picture"],
}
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
