# who goes into which kit: plan(team) -> [(face index, name, club key|None, state)]; reqs -> Higgsfield requests
import json,sys,unicodedata as u
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50')
from names import N
from known import K,FIX
from kits import KIT,GK,FIXCLUB
from choose import CH
B='/home/user/Tierlist/.recordings/wn50/'
C=json.load(open(B+'clubs.json'))
f=lambda s:''.join(c for c in u.normalize('NFD',s.replace('ø','o')) if not u.combining(c)).lower()
ALIAS={"emerson palmieri":"emerson","pedro rodriguez":"pedro","xavi hernandez":"xavi","cedric soares":"cedric","julio cesar":"julio cesar de leon"}
BY={f(FIX.get(c['name'],c['name'])):c for c in C.values()}
OWN={"madrid":"Real Madrid","bayern":"Bayern München","barca":"Barcelona","roma":"AS Roma","inter":"Internazionale","arsenal":"Arsenal","liverpool":"Liverpool","chelsea":"Chelsea","united":"Manchester United","leicester":"Leicester City","westham":"West Ham United","villarreal":"Villarreal","atletico":"Atlético de Madrid","dortmund":"Borussia Dortmund","leverkusen":"Bayer Leverkusen","monaco":"AS Monaco","psg":"Paris Saint-Germain","lille":"Lille","lyon":"Lyon","juve":"Juventus","milan":"AC Milan","porto":"FC Porto"}
FMT={"barca15":"now","bayern13":"now","barca09":"only","arsenal18":"now","brazil14":"now","leicester16":"ended","liverpool14":"ended"}
try: HARRY=json.load(open(B+'harry.json'))
except Exception: HARRY={}
def men(k):
    if k in N: return {i:n for i,n in enumerate(N[k][1].split(',')) if n!='-'}
    d={int(i):n for i,n in HARRY.get(k,{}).items()};d.update({i:n for i,n in K[k].items() if n!="-"});return d
FX={f(FIX.get(a,a)):b for a,b in FIXCLUB.items()}
MAN={"peter schmeichel":("Manchester City",False),"gary neville":("Manchester United",False),"denis irwin":("Wolverhampton Wanderers",False),"ronny johnsen":("Vålerenga",False),"jaap stam":("Ajax Amsterdam",False),"david beckham":("Paris Saint-Germain",False),"nicky butt":("South China",False),"andy cole":("Nottingham Forest",False),"ryan giggs":("Manchester United",False),"jesper blomqvist":("Hammarby",False),"dwight yorke":("Sunderland",False),"julio cesar":("Flamengo",False),"oscar":("São Paulo",False),"paul pogba":("AS Monaco",False),"nemanja vidic":("Internazionale",False),"samuel eto'o":("Qatar SC",False),"ricardo carvalho":("Shanghai Port",False),"federico chiesa":("Liverpool",True),"sergio ramos":("Monterrey",False),"iker casillas":("FC Porto",False),"david villa":("Vissel Kobe",False),"joan capdevila":("FC Santa Coloma",False),"carles puyol":("Barcelona",False),"xabi alonso":("Bayern München",False)} # not in any fetched match record
# Transfermarkt check, 25 Dec 2026 (tm.py): newer than the match records
UPD={"moussa sissoko":("Panathinaikos",True),"hugo lloris":("LAFC",False),"danny rose":("Watford",False),"harry winks":("Cagliari",True),"christian eriksen":("VfL Wolfsburg",False),"son heung-min":("LAFC",True),"dante":("Nice",False),"javi martinez":("Al Bidda",False),"danny simpson":("Arabian Falcons",True),"kasper schmeichel":("Celtic",False),"aaron ramsey":("Pumas UNAM",False),"willian":("Grêmio",False),"raheem sterling":("Feyenoord Rotterdam",False),"dejan lovren":("PAOK",False),"simon mignolet":("Club Brugge",False),"ricardo pereira":("Leicester City",False),
 "cesar azpilicueta":("Sevilla",False),"manu trigueros":("Granada",False),"raul albiol":("Pisa",False),"raphael guerreiro":("Bayern München",False),"francesco acerbi":("Internazionale",False),"radamel falcao":("Millonarios",False),
 "jose fonte":("Casa Pia",False),"tanguy ndombele":("Nice",False),"ashley young":("Ipswich Town",False),"ciro immobile":("Paris FC",False),"romain saiss":("Al Sadd",False),"juan mata":("Melbourne Victory",False),"pedro":("Lazio",False),"pedro rodriguez":("Lazio",False),
 "stefan savic":("Trabzonspor",True),"kurt zouma":("Palm City",True),"almamy toure":("Bordeaux",True),"douglas costa":("Al Ittifaq Dubai",True),"presnel kimpembe":("Al Kharaitiyat",True),"sofiane boufal":("Al Ittihad Tripoli",True),"selim amallah":("Khor Fakkan",True),"andres iniesta":("Emirates Club",False)}
# the four swapped-in teams, 25 Dec 2026 (Transfermarkt)
UPD.update({k:(v,False) for k,v in {"lucio": "Brasiliense", "ronaldo nazario": "Corinthians", "edmilson": "Ceará", "kleberson": "Fort Lauderdale Strikers", "roque junior": "Ituano", "roberto carlos": "Delhi Dynamos", "gilberto silva": "Atlético-MG", "rivaldo": "Mogi Mirim", "marcos": "Palmeiras", "edilson": "Taboão da Serra", "cafu": "AC Milan", "william gallas": "Perth Glory", "claude makelele": "Paris Saint-Germain", "zinedine zidane": "Real Madrid", "florent malouda": "Differdange 03", "thierry henry": "Red Bull New York", "fabien barthez": "Nantes", "lilian thuram": "Barcelona", "willy sagnol": "Bayern München", "patrick vieira": "Manchester City", "franck ribery": "Salernitana", "eric abidal": "Olympiacos", "johann gudmundsson": "Al-Dhafra", "ragnar sigurdsson": "Fylkir", "kolbeinn sigthorsson": "IFK Göteborg", "ari skulason": "IF Sylvia", "jon dadi bodvarsson": "Selfoss", "birkir bjarnason": "Brescia", "hannes halldorsson": "Víkingur", "kari arnason": "Víkingur", "cesar sanchez": "Villarreal", "fernando hierro": "Bolton Wanderers", "michel salgado": "Independiente", "ivan helguera": "Valencia", "santiago solari": "Peñarol", "luis figo": "Internazionale", "raul": "New York Cosmos", "fernando morientes": "Marseille"}.items()})
UPD.update({k:(v,True) for k,v in {"birkir saevarsson": "Afturelding", "gylfi sigurdsson": "Víkingur", "aron gunnarsson": "Qatar SC"}.items()})
UPD.update({"cristian romero":("Atlético de Madrid",True),"emiliano martinez":("Chelsea",True),"nicolas otamendi":("River Plate",True),"alexis mac allister":("Liverpool",True),"nahuel molina":("AS Roma",True),"lionel messi":("Inter Miami CF",True),"angel di maria":("Rosario Central",True),"rodrigo de paul":("Inter Miami CF",True),"julian alvarez":("Atlético de Madrid",True),"nicolas tagliafico":("Lyon",True),"enzo fernandez":("Manchester City",True)})
UPD.update({"georginio wijnaldum":("Al Ittihad",True),"loris karius":("Schalke 04",True),"james milner":("Brighton & Hove Albion",False),"roberto firmino":("Al Sadd",True),"dejan lovren":("PAOK",False),"andrew robertson":("Tottenham Hotspur",True),"sadio mane":("Al Nassr",True)}) # 31 Dec 2026, Transfermarkt
# no club but not retired -> the no-entry shield; everyone else in grey = the boots
FREE={"dejan lovren","willian","raheem sterling","ricardo pereira","raphael guerreiro","radamel falcao","tanguy ndombele","romain saiss","sergio oliveira","dele alli","jason denayer"}
def club(n):
    a=f(n)
    if a in UPD: return UPD[a]
    if a in MAN: return MAN[a]
    c=BY.get(ALIAS.get(a,a));assert c,n
    return FX.get(a) or c.get('team'),bool(c.get('active'))
def plan(k):
    fmt=FMT.get(k,CH[k][3]);own=OWN.get(k.rstrip('0123456789'));o=[]
    for i,n in sorted(men(k).items()):
        c,a=club(n)
        s='kit' if fmt=='only' and a else 'grey' if fmt=='only' else 'same' if c==own and (a or fmt=='ended') else ('grey' if fmt=='now' and not a else 'kit')
        o.append((i,n,c,s,a))
    return fmt,o
GKN=set(map(f,"Loris Karius,Emiliano Martínez,Marcos,Fabien Barthez,Hannes Halldórsson,César Sánchez,Simon Mignolet,Danny Ward,Alphonse Areola,Kepa Arrizabalaga,Jasper Cillessen,Sergio Asenjo,Jan Oblak,Roman Bürki,Matej Kovár,Samir Handanovic,Danijel Subasic,Keylor Navas,Léo Jardim,Anthony Lopes,Munir El Kajoui,Wojciech Szczesny,Edwin van der Sar,Ben Amos,Kasper Schmeichel,Peter Schmeichel,Jens Lehmann,Jerzy Dudek,Víctor Valdés,Gianluigi Buffon,Dida,Vítor Baía,Bernd Leno,Manuel Neuer,Marc-Andre ter Stegen,Thibaut Courtois,Jordan Pickford,Gianluigi Donnarumma,Iker Casillas,Julio Cesar,Alisson Becker,Andre Onana,Rui Patricio,Petr Cech".split(',')))
BACK={'barca09':{0,2,4,6,8,9},'barca11':{1,3,4,6,8,10}} # who stands at the back, where height alone gets it wrong
def rows(k):
    F=(json.load(open(B+'master/faces.json')).get(k) or json.load(open(B+'photos.json'))[k])['faces'];M=men(k);P=[(F[i][1]+F[i][3]/2,F[i][0]+F[i][2]/2,i) for i in M if F[i]];ys=sorted(p[0] for p in P)
    g=max(range(3,len(ys)-3),key=lambda i:ys[i]-ys[i-1]);cut=(ys[g]+ys[g-1])/2;W={}
    for nm,R in (('back',[p for p in P if (p[2] in BACK[k] if k in BACK else p[0]<cut)]),('front',[p for p in P if not (p[2] in BACK[k] if k in BACK else p[0]<cut)])):
        R.sort(key=lambda p:p[1])
        for j,(_,_,i) in enumerate(R): W[i]=f"{nm} row, {j+1} of {len(R)} from the left"
    return W
ORD='First,Second,Third,Fourth,Fifth,Sixth,Seventh'.split(',')
def prompt(k,only=None):
    fmt,p=plan(k);D={i:(n,c,s) for i,n,c,s,_ in p};W=rows(k);T=[]
    for r in ('back','front'):
        o=sorted((i for i in W if W[i].startswith(r)),key=lambda i:int(W[i].split(', ')[1].split()[0]));L=[]
        for j,i in enumerate(o):
            n,c,s=D[i]
            if s!='kit' or (only and i not in only): t="no change, he keeps the kit he is wearing"
            elif f(n) in GKN: t=f"goalkeeper, all in {GK.get(c,'plain bright orange')}: long-sleeved shirt, shorts and socks"
            else: t=KIT[c][1]
            L.append(f"{ORD[j]} man: {t}")
        T.append(f"{r.upper()} ROW, {len(o)} men, from left to right:\n"+"\n".join(L))
    return ("Change the football kits (shirt, shorts and socks) in this team photo. Every man gets his own new kit, in this exact order.\n"+"\n".join(T)+
     "\nEach changed kit is completely plain apart from its colours: no crest, no sponsor, no maker's logo, no number and no writing on the shirt, shorts or socks. Natural folds, shadows and light. "
     "Everything else stays exactly the same: the framing, every face, hair, skin, tattoo, arm, hand, pose, glove, boot, anything held, the pitch and the crowd. Keep who stands in front of whom.")
if __name__=='__main__':
    J=json.load(open(B+'master/jobs.json'));G=json.load(open(B+'media.json'));R=[]
    for n,k in enumerate(sys.argv[2:]):
        k,_,o=k.partition(':');o=[int(x) for x in o.split(',')] if o else None
        for x in plan(k)[1]: print(k,x) if sys.argv[1]=='show' else 0
        R.append(dict(index=n,params=dict(model='auto',use_case='edit',aspect_ratio='3:2',resolution='4k',prompt=prompt(k,o),medias=[dict(role='image_references',value=J[k]['job'] if J.get(k,{}).get('url') or k in('brazil14','barca09') else G[k])])))
    if sys.argv[1]!='show': json.dump(dict(requests=R),open(sys.argv[1],'w'),ensure_ascii=True,separators=(',',':'))
