import json,re,urllib.request
from concurrent.futures import ThreadPoolExecutor
B="/home/user/Tierlist/.recordings/wn50"
Q={
"arsenal18":"Arsenal team group CSKA Moscow away April 2018 Europa League back row Elneny Bellerin Mustafi Cech Koscielny Welbeck front row Wilshere Ramsey Lacazette Monreal Ozil",
"arsenal21":"Arsenal team group Slavia Prague April 2021 Europa League back row Bellerin Gabriel Leno Partey Xhaka Holding front row Willian Smith Rowe Cedric Saka Lacazette",
"arsenal19":"Arsenal team group Europa League final Baku 2019 back row left to right Xhaka Sokratis Cech Koscielny Aubameyang front row Lacazette Torreira Maitland-Niles Kolasinac Monreal Ozil",
"liverpool14":"Liverpool team group Basel December 2014 Champions League back row left to right Lovren Skrtel Mignolet Lambert Enrique Henderson front row Sterling Lucas Gerrard Johnson Allen",
"leicester21":"Leicester City team group Zorya Luhansk December 2020 back row left to right Praet Iheanacho Soyuncu Ndidi Ward Morgan front row Under Pereira Choudhury Justin Barnes",
"westham23":"West Ham United team group AZ Alkmaar May 2023 back row left to right Antonio Zouma Aguerd Kehrer Soucek Areola front row Benrahma Paqueta Cresswell Rice Bowen",
"liverpool22":"Liverpool team group Champions League final 2022 Stade de France back row left to right Alisson Fabinho Van Dijk Konate Diaz Alexander-Arnold front row Mane Thiago Henderson Robertson Salah",
"chelsea19":"Chelsea team group Europa League final Baku 2019 back row left to right Emerson Kovacic David Luiz Christensen Giroud Kepa front row Azpilicueta Pedro Jorginho Kante Hazard",
"barca18":"Barcelona team group Sporting December 2017 back row Semedo Andre Gomes Rakitic Pique Vermaelen Cillessen front row Denis Suarez Vidal Alcacer Suarez Digne",
"villarreal22":"Villarreal team group UEFA Super Cup 2021 Belfast Chelsea back row Asenjo Gerard Moreno Capoue Pau Torres Foyth Albiol front row Dia Pedraza Pino Alberto Moreno Trigueros",
"atletico20":"Atletico Madrid team group Liverpool February 2020 Champions League back row Oblak Felipe Partey Savic Morata front row Lodi Correa Saul Lemar Koke Vrsaljko",
"barca20":"Barcelona team group Slavia Prague November 2019 back row Ter Stegen Semedo Lenglet Busquets De Jong Pique front row Messi Griezmann Vidal Dembele Alba",
"bayern20":"Bayern Munich team group Champions League final 2020 back row left to right Alaba Neuer Davies Goretzka Lewandowski Boateng front row Muller Kimmich Gnabry Thiago Coman",
"bayern16":"Bayern Munich team group Olympiakos November 2015 back row Neuer Badstuber Coman Robben Vidal Boateng front row Lahm Costa Lewandowski Muller Rafinha",
"dortmund16":"Borussia Dortmund team group Legia Warsaw September 2016 back row Bartra Sokratis Piszczek Aubameyang Burki front row Weigl Pulisic Guerreiro Dembele Gotze Schmelzer",
"leverkusen24":"Bayer Leverkusen team group Europa League final 2024 Dublin back row Stanisic Tapsoba Xhaka Kovar Tah front row Adli Grimaldo Frimpong Hincapie Palacios Wirtz",
"inter21":"Inter Milan team group Bologna December 2020 back row Skriniar De Vrij Lukaku Handanovic Gagliardini Bastoni front row Sanchez Brozovic Hakimi Vidal Perisic",
"roma22":"AS Roma team group Leicester May 2022 Conference League semi final back row Abraham Mancini Smalling Karsdorp Pellegrini Rui Patricio Cristante front row Oliveira Zaniolo Zalewski Ibanez",
"monaco17":"AS Monaco team group Dortmund 11 April 2017 back row Fabinho Toure Raggi Glik Jemerson Subasic front row Moutinho Mbappe Lemar Bernardo Silva Falcao",
"psg20":"PSG team group RB Leipzig final Bayern August 2020 back row Paredes Navas Marquinhos Thiago Silva Kimpembe Kehrer front row Neymar Di Maria Herrera Bernat Mbappe",
"lille21":"Lille team group Trophee des Champions 2021 Tel Aviv back row Yilmaz Xeka Botman Reinildo Fonte Jardim front row Celik Yazici David Araujo Ikone Bamba Djalo",
"lyon20":"Lyon team group Barcelona Camp Nou March 2019 back row Lopes Dembele Denayer Marcelo Dubois front row Depay Mendy Tousart Fekir Marcal Ndombele",
"morocco22":"Morocco team group Belgium November 2022 World Cup back row Mazraoui En-Nesyri Amallah Aguerd Saiss Mohamedi front row Boufal Hakimi Ziyech Ounahi Amrabat",
"juve20":"Juventus team group Lyon August 2020 back row Rabiot Bentancur De Ligt Ronaldo Szczesny Bonucci front row Bernardeschi Pjanic Cuadrado Alex Sandro Higuain",
"united08":"Manchester United team group Champions League final 2008 Moscow back row Hargreaves Van der Sar Vidic Ferdinand Brown Ronaldo front row Tevez Rooney Scholes Carrick Evra",
"united11":"Manchester United team group December 2010 Champions League Valencia Bursaspor back row Nani Vidic Ferdinand goalkeeper Berbatov front row Rafael Carrick Rooney Fabio Anderson Park",
"chelsea12":"Chelsea team group Champions League final 2012 Munich back row Mikel Cahill Cech Luiz Lampard front row Bertrand Cole Mata Bosingwa Drogba Kalou",
"leicester16":"Leicester City team group Atletico Madrid April 2017 back row Vardy Fuchs Ndidi Benalouane Schmeichel front row Simpson Morgan Albrighton Drinkwater Okazaki Mahrez",
"united99":"Manchester United team group Champions League final 1999 back row Schmeichel Yorke Cole Johnsen Stam Giggs front row Blomqvist Butt Beckham Neville Irwin",
"arsenal04":"Arsenal team group Celta Vigo March 2004 Highbury back row Vieira Bergkamp Edu Lehmann Toure Campbell front row Cole Ljungberg Henry Pires",
"liverpool05":"Liverpool team group Champions League final 2005 Istanbul back row Traore Alonso Hyypia Dudek Carragher Kewell front row Finnan Baros Garcia Gerrard Riise",
"barca09":"Barcelona team group Champions League final 2009 Rome back row Toure Busquets Pique Sylvinho Eto'o Valdes front row Messi Henry Iniesta Xavi Puyol",
"barca11":"Barcelona team group Champions League final 2011 Wembley back row Abidal Pedro Mascherano Busquets Pique Valdes front row Messi Alves Villa Iniesta Xavi",
"atletico14":"Atletico Madrid team group Porto October 2013 back row Courtois Suarez Filipe Luis Gabi Raul Garcia Alderweireld Godin front row Juanfran Villa Koke Diego Costa",
"bayern13":"Bayern Munich team group DFB Pokal final 2013 Berlin Stuttgart back row Neuer Robben Martinez Van Buyten Gomez Boateng front row Alaba Muller Ribery Lahm Schweinsteiger",
"juve15":"Juventus team group Champions League final 2015 Berlin back row Lichtsteiner Barzagli Morata Pogba Bonucci Buffon front row Marchisio Evra Pirlo Vidal Tevez",
"juve17":"Juventus team group Monaco 3 May 2017 back row Chiellini Barzagli Mandzukic Bonucci Buffon front row Dybala Alves Marchisio Pjanic Alex Sandro Higuain",
"milan07":"AC Milan team group Manchester United 2 May 2007 San Siro back row Maldini Dida Oddo Ambrosini Kaladze Seedorf Nesta front row Jankulovski Gattuso Pirlo Kaka",
"porto04":"Porto team group Deportivo La Coruna April 2004 back row Baia Jorge Costa Nuno Valente Ricardo Carvalho Costinha front row Deco Pedro Mendes Maniche Carlos Alberto Paulo Ferreira Benni McCarthy",
}
def run(s):
    b=json.dumps({"queries":[Q[s]],"maxResultsPerQuery":40}).encode()
    for k in range(3):
        try:
            r=urllib.request.Request("https://api.apify.com/v2/acts/hooli~google-images-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.2&timeout=200",data=b,headers={"Content-Type":"application/json"})
            return s,json.load(urllib.request.urlopen(r,timeout=220))
        except Exception as e: err=str(e)
    return s,[]
out={}
with ThreadPoolExecutor(14) as ex:
    for s,d in ex.map(run,Q):
        c=set()
        for x in d:
            t=(x.get('title') or ''); u=(x.get('contentUrl') or ''); sl=re.sub(r'[-_+]',' ',u.split('?')[0].rstrip('/').split('/')[-1])
            for z in (t,sl):
                if re.search(r'\brow\b|left to right|l to r|l r\b|standing|kneeling|from left|crouch',z.lower()): c.add(z[:520])
        out[s]=sorted(c,key=len,reverse=True)[:7]
json.dump(out,open(B+'/caps2.json','w'),indent=1); print({k:len(v) for k,v in out.items()})
