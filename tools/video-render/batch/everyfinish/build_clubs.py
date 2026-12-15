# Builds clubs/<slug>.json (positions 2001..2026, lower-division years as [division, position]) from data/ and data2/ tables.
# python3 build_clubs.py [slug ...]   (no slug = every club in SPEC).  Prints any club-year it cannot find so the gap can be chased.
import json,os,re,sys,unicodedata
H=os.path.dirname(os.path.abspath(__file__))
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    s=re.sub(r'\b(fc|afc|cf|sc|sv|vfb|vfl|fk|sk|bk|if|ik|ac|as|ssc|us|rc|ud|cd|ca|kv|ksv|kaa|krc|sporting clube de)\b','',s);return re.sub(r'[^a-z0-9]','',s)
TOP={'eng1':'data/premier.json','ger1':'data/bundesliga.json','esp1':'data/laliga.json','ita1':'data/seriea.json'}
CHAIN={'eng':['eng1','eng2','eng3','eng4','eng5'],'ger':['ger1','ger2','ger3'],'esp':['esp1','esp2','esp3'],'ita':['ita1','ita2','ita3','ita4'],'fra':['fra1','fra2','fra3','fra4','fra5'],'ned':['ned1','ned2'],'por':['por1','por2'],'sco':['sco1','sco2','sco3','sco4'],'tur':['tur1','tur2'],'bel':['bel1','bel2'],'swe':['swe1','swe2'],'bra':['bra1','bra2']}
LEAGUE={'eng':('Premier League','IN THE PREMIER LEAGUE',20,6),'ger':('Bundesliga','IN THE BUNDESLIGA',18,6),'esp':('La Liga','IN LA LIGA',20,6),'ita':('Serie A','IN SERIE A',20,6),'fra':('Ligue 1','IN LIGUE 1',20,6),'ned':('Eredivisie','IN THE EREDIVISIE',18,4),'por':('Primeira Liga','IN THE PRIMEIRA LIGA',18,4),'sco':('Scottish Premiership','IN THE SCOTTISH PREMIERSHIP',12,3),'tur':('Super Lig','IN THE SUPER LIG',18,3),'bel':('Belgian Pro League','IN THE BELGIAN PRO LEAGUE',18,4),'swe':('Allsvenskan','IN THE ALLSVENSKAN',16,3),'bra':('Brasileirao','IN THE BRASILEIRAO',24,6)}
# slug: (country, display name, ESPN id, hue, sat or None, [names as Wikipedia writes them])
SPEC={
'mancity':('eng','MANCHESTER CITY',382,200,None,['Manchester City']),'newcastle':('eng','NEWCASTLE',361,0,0,['Newcastle United']),'astonvilla':('eng','ASTON VILLA',362,350,None,['Aston Villa']),
'westham':('eng','WEST HAM',371,350,None,['West Ham United']),'fulham':('eng','FULHAM',370,0,0,['Fulham']),'sunderland':('eng','SUNDERLAND',366,0,None,['Sunderland']),
'palace':('eng','CRYSTAL PALACE',384,225,None,['Crystal Palace']),'wolves':('eng','WOLVES',380,30,None,['Wolverhampton Wanderers','Wolves']),'burnley':('eng','BURNLEY',379,345,None,['Burnley']),
'bournemouth':('eng','BOURNEMOUTH',349,0,None,['AFC Bournemouth','Bournemouth']),'brighton':('eng','BRIGHTON',331,215,None,['Brighton & Hove Albion','Brighton and Hove Albion']),'leeds':('eng','LEEDS UNITED',357,225,None,['Leeds United']),
'brentford':('eng','BRENTFORD',337,0,None,['Brentford']),'forest':('eng','NOTTINGHAM FOREST',393,0,None,['Nottingham Forest']),
'schalke':('ger','SCHALKE 04',133,225,None,['Schalke 04']),'werder':('ger','WERDER BREMEN',137,130,None,['Werder Bremen']),'gladbach':('ger','BORUSSIA MONCHENGLADBACH',268,140,None,['Borussia Mönchengladbach',"Borussia M'gladbach"]),
'stuttgart':('ger','VFB STUTTGART',134,0,None,['VfB Stuttgart']),'frankfurt':('ger','EINTRACHT FRANKFURT',125,0,0,['Eintracht Frankfurt']),'hamburg':('ger','HAMBURGER SV',127,215,None,['Hamburger SV','Hamburg']),
'hertha':('ger','HERTHA BERLIN',129,220,None,['Hertha BSC','Hertha Berlin']),'koln':('ger','1. FC KOLN',122,0,None,['1. FC Köln','FC Köln','Köln']),
'atletico':('esp','ATLETICO MADRID',1068,355,None,['Atlético Madrid','Atletico Madrid']),'sevilla':('esp','SEVILLA',243,0,None,['Sevilla']),'villarreal':('esp','VILLARREAL',102,50,None,['Villarreal']),
'realsociedad':('esp','REAL SOCIEDAD',89,215,None,['Real Sociedad']),'betis':('esp','REAL BETIS',244,130,None,['Real Betis','Betis']),'deportivo':('esp','DEPORTIVO',90,220,None,['Deportivo La Coruña','Deportivo de La Coruña','Deportivo']),
'juventus':('ita','JUVENTUS',111,0,0,['Juventus']),'napoli':('ita','NAPOLI',114,200,None,['Napoli']),'atalanta':('ita','ATALANTA',105,220,None,['Atalanta']),'fiorentina':('ita','FIORENTINA',109,280,None,['Fiorentina','Florentia Viola','ACF Fiorentina']),'udinese':('ita','UDINESE',118,0,0,['Udinese']),
'psg':('fra','PARIS SAINT-GERMAIN',160,225,None,['Paris Saint-Germain','Paris SG']),'marseille':('fra','MARSEILLE',176,195,None,['Marseille','Olympique de Marseille']),'lyon':('fra','LYON',167,225,None,['Lyon','Olympique Lyonnais']),
'monaco':('fra','AS MONACO',174,0,None,['Monaco','AS Monaco']),'lille':('fra','LILLE',166,0,None,['Lille']),'bordeaux':('fra','BORDEAUX',159,230,None,['Bordeaux','Girondins de Bordeaux']),'nice':('fra','NICE',2502,0,None,['Nice','OGC Nice']),'lens':('fra','LENS',175,50,None,['Lens','RC Lens']),
'ajax':('ned','AJAX',139,0,None,['Ajax','AFC Ajax']),'psv':('ned','PSV EINDHOVEN',148,0,None,['PSV Eindhoven','PSV']),'feyenoord':('ned','FEYENOORD',142,0,None,['Feyenoord']),
'benfica':('por','BENFICA',1929,0,None,['Benfica','S.L. Benfica']),'porto':('por','FC PORTO',437,220,None,['Porto','FC Porto']),'sporting':('por','SPORTING CP',2250,135,None,['Sporting CP','Sporting']),
'celtic':('sco','CELTIC',256,130,None,['Celtic']),'rangers':('sco','RANGERS',257,225,None,['Rangers']),
'galatasaray':('tur','GALATASARAY',432,40,None,['Galatasaray']),'fenerbahce':('tur','FENERBAHCE',436,235,None,['Fenerbahçe','Fenerbahce']),'besiktas':('tur','BESIKTAS',1895,0,0,['Beşiktaş','Besiktas']),
'brugge':('bel','CLUB BRUGGE',570,225,None,['Club Brugge']),'anderlecht':('bel','ANDERLECHT',441,275,None,['Anderlecht','R.S.C. Anderlecht']),
'malmo':('swe','MALMO FF',2720,205,None,['Malmö FF','Malmo FF']),
'santos':('bra','SANTOS',2674,0,0,['Santos']),'flamengo':('bra','FLAMENGO',819,0,None,['Flamengo']),'palmeiras':('bra','PALMEIRAS',2029,130,None,['Palmeiras']),'corinthians':('bra','CORINTHIANS',874,0,0,['Corinthians']),
}
# hand-found results (source in comment)
OVR={'fiorentina':{'2003':[4,1]}}  # Florentia Viola won Serie C2 group B 2002-03 (it.wikipedia 'Serie C2 2002-2003')
def load(key):
    p=H+'/'+TOP.get(key,f'data2/{key}.json')
    return {int(k):v for k,v in json.load(open(p)).items()} if os.path.exists(p) else {}
def build(slug):
    cc,name,espn,hue,sat,names=SPEC[slug];al={norm(n) for n in names};pos={};miss=[]
    tabs={k:load(k) for k in CHAIN[cc]}
    for y in range(2001,2027):
        for d,k in enumerate(CHAIN[cc],1):
            hit=[p for p,t in tabs[k].get(y,[]) if norm(t) in al]
            if hit:pos[str(y)]=hit[0] if d==1 else [d,hit[0]];break
        else:miss.append(y)
    for yy,v in OVR.get(slug,{}).items():
        pos[yy]=v;miss=[m for m in miss if str(m)!=yy]
    return dict(name=name,league=LEAGUE[cc][0],title2=LEAGUE[cc][1],maxPos=LEAGUE[cc][2],euro=LEAGUE[cc][3],hue=hue,sat=sat,espn=espn,positions=pos),miss,{k:sorted(set(tabs[k]))==list(range(2001,2027)) or 'gaps:'+str([y for y in range(2001,2027) if y not in tabs[k]]) for k in CHAIN[cc]}
if __name__=='__main__':
    for s in (sys.argv[1:] or SPEC):
        c,miss,tb=build(s);print(s,'OK' if not miss else f'MISSING {miss}','' if not miss else {k:v for k,v in tb.items() if v is not True})
        if not miss:json.dump(c,open(f'{H}/clubs/{s}.json','w'),indent=1)
