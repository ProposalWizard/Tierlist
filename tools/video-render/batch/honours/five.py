# Per-season senior trophies for the five players (2003/04 .. 2025/26), from Wikipedia honours lists (fetched 8 Dec 2026):
#  Messi + Ronaldo: "List of career achievements by ..." main-trophies tables (raw_messi_ronaldo.json);
#  Neymar, Benzema, Iniesta: the Honours section of each player's article (typed below).
# Only trophies WON (no runner-up / third place). Youth teams are left out. Messi's 2005 Supercopa (not in the matchday squad) is left out, as Wikipedia does.
# Season rule: a labelled season ("2008-09") is used as written. A year-only label:
#   summer tournaments (World Cup, Euros, Copa America, Olympics, Finalissima, Confederations Cup, Brazilian summer finals) -> the season that just ended;
#   World Cup 2022 (Nov-Dec) -> 2022/23; Spanish Supercopa played in January (2020 to 2023) -> the season that is running;
#   everything else (August super cups, Club World Cup, calendar-year leagues by their final date) -> the season that starts that year.
import json,os,re
HERE=os.path.dirname(os.path.abspath(__file__))
SEAS=[f'{y}/{(y+1)%100:02d}' for y in range(2003,2026)]
KEY={'La Liga':'liga','Copa del Rey':'copadelrey','Supercopa de España':'supercopa','UEFA Champions League':'ucl','UEFA Super Cup':'uefasuper','FIFA Club World Cup':'cwc',
 'Summer Olympics Gold Medal':'olympic','Copa América':'copaam','FIFA World Cup':'worldcup','UEFA European Championship':'euros','UEFA Nations League':'nations','Finalissima':'finalissima',
 'Ligue 1':'ligue1','Trophée des Champions':'tdc','Coupe de France':'coupefrance','Coupe de la Ligue':'coupeligue','Leagues Cup':'leaguescup',"Supporters' Shield":'supporters','MLS Cup':'mlscup','Campeones Cup':'campeones',
 'FA Cup':'facup','Football League Cup':'leaguecup','Premier League':'pl','FA Community Shield':'shield','Serie A':'seriea','Supercoppa Italiana':'supercoppa','Coppa Italia':'coppaitalia',
 'Arab Club Champions Cup':'arabclub','Saudi Pro League':'spl',"King's Cup":'kingscup','Copa do Brasil':'copadobrasil','Copa Libertadores':'libert','Recopa Sudamericana':'recopa','Campeonato Paulista':'paulista',
 'FIFA Confederations Cup':'confed',"Emperor's Cup":'emperors','Japanese Super Cup':'jsuper','J1 League':'j1'}
SUMMER={'olympic','copaam','worldcup','euros','finalissima','confed','copadobrasil','libert','recopa','paulista'}
def season(label,key,extra=None):
    m=re.match(r'^(\d{4})[–-](\d{2})$',label)
    if m:return int(m.group(1))-2003
    y=int(label)
    if key=='worldcup' and y==2022:s=y
    elif key=='supercopa' and 2020<=y<=2023:s=y-1
    elif key in SUMMER:s=y-1
    elif extra=='yminus1':s=y-1
    else:s=y
    return s-2003
def add(T,label,comp,extra=None):
    k=KEY[comp];i=season(label,k,extra)
    if 0<=i<23:T[i].append(k)
def table_player(rows,skipcomp=()):
    T=[[] for _ in range(23)]
    for lab,comp,club in rows:
        if re.search(r'runner|third|fourth|fifth|bronze|silver|place|semi|quarter|U20|U-20',comp+club,re.I):continue
        comp=re.sub(r'\s+(Gold Medal)$','',comp) if 'Olympics' not in comp else comp
        if comp in ('Supertaça Cândido de Oliveira',):continue
        if (lab,comp) in skipcomp:continue
        add(T,lab,comp)
    return T
raw=json.load(open(os.path.join(HERE,'raw_messi_ronaldo.json')))
MES=table_player(raw['messi'])
RON=table_player(raw['ronaldo'])
def lists(d):
    T=[[] for _ in range(23)]
    for comp,years in d.items():
        for y in years:
            extra='yminus1' if comp in ('J1 League','Japanese Super Cup') else None
            add(T,y,comp,extra)
    return T
NEY=lists({'Copa do Brasil':['2010'],'Copa Libertadores':['2011'],'Recopa Sudamericana':['2012'],'Campeonato Paulista':['2010','2011','2012'],
 'La Liga':['2014–15','2015–16'],'Copa del Rey':['2014–15','2015–16','2016–17'],'Supercopa de España':['2013'],'UEFA Champions League':['2014–15'],'FIFA Club World Cup':['2015'],
 'Ligue 1':['2017–18','2018–19','2019–20','2021–22','2022–23'],'Coupe de France':['2017–18','2019–20','2020–21'],'Coupe de la Ligue':['2017–18','2019–20'],'Trophée des Champions':['2018','2020','2022'],
 'Saudi Pro League':['2023–24'],'Summer Olympics Gold Medal':['2016'],'FIFA Confederations Cup':['2013']})
BEN=lists({'Ligue 1':['2004–05','2005–06','2006–07','2007–08'],'Coupe de France':['2007–08'],'Trophée des Champions':['2006','2007'],
 'La Liga':['2011–12','2016–17','2019–20','2021–22'],'Copa del Rey':['2010–11','2013–14','2022–23'],'Supercopa de España':['2012','2017','2020','2022'],
 'UEFA Champions League':['2013–14','2015–16','2016–17','2017–18','2021–22'],'UEFA Super Cup':['2014','2016','2017','2022'],'FIFA Club World Cup':['2014','2016','2017','2018','2022'],
 'Saudi Pro League':['2024–25'],"King's Cup":['2024–25','2025–26'],'UEFA Nations League':['2020–21']})
INI=lists({'La Liga':['2004–05','2005–06','2008–09','2009–10','2010–11','2012–13','2014–15','2015–16','2017–18'],'Copa del Rey':['2008–09','2011–12','2014–15','2015–16','2016–17','2017–18'],
 'Supercopa de España':['2005','2006','2010','2011','2013','2016'],'UEFA Champions League':['2005–06','2008–09','2010–11','2014–15'],'UEFA Super Cup':['2011','2015'],'FIFA Club World Cup':['2009','2011','2015'],
 "Emperor's Cup":['2019'],'Japanese Super Cup':['2020'],'J1 League':['2023'],'FIFA World Cup':['2010'],'UEFA European Championship':['2008','2012']})
# which club the player is at in each season (logo key); None = no club shown
def span(*parts):
    o=[]
    for n,c in parts:o+= [c]*n
    return o
CLUBS={'MES':span((18,'fcbarcelona'),(2,'parissaintgermain'),(3,'intermiami')),
 'RON':span((6,'manchesterunited'),(9,'realmadrid'),(3,'juventus'),(1,'manchesterunited'),(4,'alnassr')),
 'NEY':span((10,'santos'),(4,'fcbarcelona'),(0,'x'),(6,'parissaintgermain'),(1,'alhilal'),(2,'santos')),
 'BEN':span((6,'olympiquelyonnais'),(14,'realmadrid'),(2,'alittihad'),(1,'alhilal')),
 'INI':span((15,'fcbarcelona'),(5,'visselkobe'),(1,'emiratesclub'),(2,None))}
# Neymar: Barcelona 2013/14..2016/17 = idx 10..13, PSG 2017/18..2022/23 = idx 14..19
CLUBS['NEY']=span((10,'santos'),(4,'fcbarcelona'),(6,'parissaintgermain'),(1,'alhilal'),(2,'santos'))
ALL={'MES':MES,'RON':RON,'NEY':NEY,'BEN':BEN,'INI':INI}
for k,v in CLUBS.items():assert len(v)==23,(k,len(v))
if __name__=='__main__':
    for k,T in ALL.items():
        print(k,sum(map(len,T)),[len(x) for x in T])
        for i,x in enumerate(T):
            if x:print('  ',SEAS[i],CLUBS[k][i],x)
