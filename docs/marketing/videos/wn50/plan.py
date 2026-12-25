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
OWN={"bayern":"Bayern München","barca":"Barcelona","roma":"AS Roma","inter":"Internazionale","arsenal":"Arsenal","liverpool":"Liverpool","chelsea":"Chelsea","united":"Manchester United","leicester":"Leicester City","westham":"West Ham United","villarreal":"Villarreal","atletico":"Atlético de Madrid","dortmund":"Borussia Dortmund","leverkusen":"Bayer Leverkusen","monaco":"AS Monaco","psg":"Paris Saint-Germain","lille":"Lille","lyon":"Lyon","juve":"Juventus","milan":"AC Milan","porto":"FC Porto"}
FMT={"brazil14":"now","leicester16":"ended","liverpool14":"ended"}
try: HARRY=json.load(open(B+'harry.json'))
except Exception: HARRY={}
def men(k):
    if k in N: return {i:n for i,n in enumerate(N[k][1].split(',')) if n!='-'}
    d={i:n for i,n in K[k].items() if n!='-'};d.update({int(i):n for i,n in HARRY.get(k,{}).items()});return d
FX={f(a):b for a,b in FIXCLUB.items()}
MAN={"federico chiesa":("Liverpool",True),"sergio ramos":("Monterrey",True),"iker casillas":("FC Porto",False),"david villa":("Vissel Kobe",False),"joan capdevila":("Lierse SK",False),"carles puyol":("Barcelona",False),"xabi alonso":("Bayern München",False)} # not in any fetched match record
def club(n):
    a=f(n)
    if a in MAN: return MAN[a]
    c=BY.get(ALIAS.get(a,a));assert c,n
    return FX.get(a) or c.get('team'),bool(c.get('active'))
def plan(k):
    fmt=FMT.get(k,CH[k][3]);own=OWN.get(k.rstrip('0123456789'));o=[]
    for i,n in sorted(men(k).items()):
        c,a=club(n)
        s='same' if c==own and (a or fmt=='ended') else ('grey' if fmt=='now' and not a else 'kit')
        o.append((i,n,c,s,a))
    return fmt,o
GKN=set(map(f,"Manuel Neuer,Marc-Andre ter Stegen,Thibaut Courtois,Jordan Pickford,Gianluigi Donnarumma,Iker Casillas,Julio Cesar,Alisson Becker,Andre Onana,Rui Patricio,Petr Cech".split(',')))
def prompt(k):
    fmt,p=plan(k);L=[]
    for i,n,c,s,a in p:
        if s!='kit': L.append(f"Man {i}: leave him exactly as he is.");continue
        if f(n) in GKN: L.append(f"Man {i}: he is the goalkeeper, {GK[c]} long-sleeved goalkeeper shirt, shorts and socks, all the same colour.")
        else: L.append(f"Man {i}: {KIT[c][1]}.")
    return ("Edit image 1. Image 2 is the same photo with a number drawn on each man, only to show who is who: never draw those numbers. "
     "Change only the football kits (shirt, shorts and socks) of the men listed, each in his own new kit:\n"+"\n".join(L)+
     "\nEvery new kit is clean: no sponsor, no badge, no logo, no writing and no shirt number, with natural folds, shadows and light. Everything else stays exactly as in image 1: the same framing and size, every face, hair, skin, tattoo, arm, hand, pose, glove, boot, anything held, the pitch and the crowd. Keep who stands in front of whom.")
if __name__=='__main__':
    J=json.load(open(B+'master/jobs.json'));G=json.load(open(B+'media.json'));R=[]
    for n,k in enumerate(sys.argv[2:]):
        for x in plan(k)[1]: print(k,x) if sys.argv[1]=='show' else 0
        R.append(dict(index=n,params=dict(model='auto',use_case='edit',aspect_ratio='3:2',resolution='4k',prompt=prompt(k),medias=[dict(role='image_references',value=J[k]['job']),dict(role='image_references',value=G[f'g_{k}.jpg'])])))
    if sys.argv[1]!='show': json.dump(dict(requests=R),open(sys.argv[1],'w'),ensure_ascii=True,separators=(',',':'))
