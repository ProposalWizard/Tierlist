#!/usr/bin/env python3
"""One league, one season top-scorer race: La Liga, Serie A, Bundesliga, Ligue 1. (Mikey, 25 Dec 2026)
python3 lg_history.py plan | build <ES1|IT1|L1|FR1> <year> <out dir>       data: lg_seasons.py. Portraits: UEFA season portrait in the right shirt (up/), else FotMob headshot (fmi/, head and neck only), else a w5 cut."""
import json,sys,os,datetime as dt
HERE=os.path.dirname(os.path.abspath(__file__));W='/home/user/Tierlist/.recordings/plscorers/lg';D=json.load(open(W+'/seasons.json'));S=D['s'];SL=json.load(open(W+'/slug.json'));U=json.load(open(W+'/ids.json'))
COL=json.load(open(HERE+'/colours.json'));COL.update(bayern='#dc052d')
LG={'ES1':('LA LIGA','laliga'),'IT1':('SERIE A','seriea'),'L1':('BUNDESLIGA','bundesliga'),'FR1':('LIGUE 1','ligue1')}
SHOW={k:v for k,v in (l.split('=') for l in '''zlatan ibrahimovic=ZLATAN IBRAHIMOVIĆ;edin dzeko=EDIN DŽEKO;kylian mbappe=KYLIAN MBAPPÉ;luis suarez=LUIS SUÁREZ;mario gomez=MARIO GÓMEZ;andre silva=ANDRÉ SILVA;lautaro martinez=LAUTARO MARTÍNEZ;duvan zapata=DUVÁN ZAPATA;krzysztof piatek=KRZYSZTOF PIĄTEK;gonzalo higuain=GONZALO HIGUAÍN;pierre emerick aubameyang=PIERRE-EMERICK AUBAMEYANG;lois openda=LOÏS OPENDA;stefan kießling=STEFAN KIESSLING;javier hernandez=JAVIER HERNÁNDEZ;alexis sanchez=ALEXIS SÁNCHEZ;alvaro negredo=ÁLVARO NEGREDO;ayoze perez=AYOZE PÉREZ;bafetimbi gomis=BAFÉTIMBI GOMIS;burak yilmaz=BURAK YILMAZ;carlos tevez=CARLOS TEVEZ;enes unal=ENES ÜNAL;fermin lopez=FERMÍN LÓPEZ;francesco pio esposito=PIO ESPOSITO;jeremie aliadiere=JÉRÉMIE ALIADIÈRE;jeremy menez=JÉRÉMY MÉNEZ;josip drmic=JOSIP DRMIĆ;joao pedro=JOÃO PEDRO;luka jovic=LUKA JOVIĆ;luis diaz=LUIS DÍAZ;m'bala nzola=M'BALA NZOLA;mario mandzukic=MARIO MANDŽUKIĆ;maximilian beier=MAXIMILIAN BEIER;moussa dembele=MOUSSA DEMBÉLÉ;ousmane dembele=OUSMANE DEMBÉLÉ;niclas fullkrug=NICLAS FÜLLKRUG;nicolas pepe=NICOLAS PÉPÉ;nikola krstovic=NIKOLA KRSTOVIĆ;odsonne edouard=ODSONNE ÉDOUARD;paco alcacer=PACO ALCÁCER;rafael leao=RAFAEL LEÃO;rasmus hojlund=RASMUS HØJLUND;raul de tomas=RAÚL DE TOMÁS;raul garcia=RAÚL GARCÍA;thomas muller=THOMAS MÜLLER;vedad ibisevic=VEDAD IBIŠEVIĆ;vinicius junior=VINÍCIUS JÚNIOR;youssef en nesyri=YOUSSEF EN-NESYRI;albert gudmundsson=ALBERT GUDMUNDSSON;alexander sorloth=ALEXANDER SØRLOTH;adrian ramos=ADRIÁN RAMOS;andre pierre gignac=ANDRÉ-PIERRE GIGNAC;andrej kramaric=ANDREJ KRAMARIĆ;claudio beauvue=CLAUDIO BEAUVUE;dusan vlahovic=DUŠAN VLAHOVIĆ;gaetan laborde=GAËTAN LABORDE;igor matanovic=IGOR MATANOVIĆ;ludovic ajorque=LUDOVIC AJORQUE;joaquin panichelli=JOAQUÍN PANICHELLI;moise kean=MOISE KEAN;anastasios douvikas=TASOS DOUVIKAS;neymar=NEYMAR'''.split(';'))}
W5={('serhou guirassy','stuttgart'):'guirassy2_1_1',('andre silva','eintrachtfrankfurt'):'silva_2_2',('luca toni','verona'):'toni2_4_7',('fabio quagliarella','sampdoria'):'quagliarella_0_1',('krzysztof piatek','genoa'):'piatekg_1_1',('krzysztof piatek','milan'):'piatekm_0_1',('artem dovbyk','girona'):'dovbyk_2_1'}
FMP=set('cameron archer;antonio raimondo;francesco pio esposito;gustavo varela;lassine sinayoko;michael gregoritsch;niclas fullkrug;yassir zabiri;younes ebnoutalib;cristhian stuani;enes unal;francesco caputo;jeremie aliadiere;jeremy menez;raul de tomas;raul garcia;roberto firmino;rouwen hennings;simy;stefan kießling;tim kleindienst;anthony modeste;nils petersen;ludovic ajorque;antonio di natale;dario cvitanich;joao pedro;vedat muriqi;andrea belotti;albert gudmundsson;andy delort;gaetan laborde;giovanni simeone;hatem ben arfa;jonathan burkardt;joselu;leonardo pavoletti;m\'bala nzola;mario gomez;maximilian beier;nicolas pepe;vincent aboubakar'.split(';'))
FMC={('bafetimbi gomis','marseille'),('boulaye dia','salernitana'),('carlos bacca','milan'),('dusan vlahovic','fiorentina'),('folarin balogun','reims'),('lois openda','lens'),('wissam ben yedder','toulouse'),('pierre emerick aubameyang','saintetienne')}
FIX={('alexandre lacazette',2014):'2014',('alexandre lacazette',2022):'2025',('alexandre lacazette',2023):'2025',('ademola lookman',2022):'2024',('gerard moreno',2019):'2021',('alexander sorloth',2024):'2026',('ante budimir',2025):'2025',('ante budimir',2026):'2025',('alexander meier',2012):'2014',('andrej kramaric',2020):'2021',('moussa dembele',2018):'2020',('tammy abraham',2021):'2023',('radamel falcao',2012):'2013',('romelu lukaku',2024):'2026',('wout weghorst',2018):'2020',('wout weghorst',2020):'2022',('mauro icardi',2015):'2017',('mauro icardi',2017):'2019',('marco reus',2013):'2014',('nikola krstovic',2026):'2027',('rodrigo palacio',2013):'2015',('mason greenwood',2024):'2026',('raphinha',2026):'2027',('iago aspas',2017):'2017'}
def src(p,c,y):
    if (p,c) in W5:return W5[p,c],None
    if p in FMP or (p,c) in FMC:k=p.replace(' ','_').replace("'",'_').replace('ß','_');f=next(f for f in os.listdir(W+'/fmi') if n(f[:-4].replace('_',' '))==n(p));return 'fm_'+k,dict(src=f'{W}/fmi/{f}')
    ys=[FIX[p,y]] if (p,y) in FIX else sorted(range(2012,2028),key=lambda a:(abs(a-y-1),-a))
    for a in ys:
        for t in(1,14,2019):
            f=f'{W}/up/{U[p]}_{a}_{t}.jpg'
            if os.path.exists(f) and not blank(f):return f'{U[p]}_{a}_{t}',dict(src=f)
    raise SystemExit(f'no portrait {p} {c} {y}')
def n(s):
    import re,unicodedata as u;return re.sub('[^a-z]','',u.normalize('NFKD',s.lower().replace('ß','ss')).encode('ascii','ignore').decode())
def blank(f):
    import numpy as np
    from PIL import Image
    a=np.asarray(Image.open(f).convert('RGB'),int);return a.std()<20 and a.min()>150
def clubs(r):
    o=[]
    for d,c,_ in sorted(r['ev']):
        if not o or o[-1][1]!=SL[c]:o.append((d,SL[c]))
    return o
def wk(d):d=dt.date.fromisoformat(d[:10]);return d-dt.timedelta(d.weekday())
def build(l,y,out):
    R=S[f'{l}|{y}'];m=len(R);used=sorted({wk(e[0]) for r in R for e in r['ev']});pl=[]
    for r in R:
        assert sum(e[2] for e in r['ev'])==r['goals'],r['p'];cs=clubs(r);assert len(cs)<3,(r['p'],cs)
        mk=lambda c:dict(color=COL[c],badge=f'{W}/b/{c}.png',face=f'{W}/face/{src(r["p"],c,y)[0]}.png')
        q=dict(name=SHOW.get(r['p'],r['p'].upper()),**mk(cs[0][1]))
        if len(cs)==2:q['move']=dict(i=used.index(wk(cs[1][0])),**mk(cs[1][1]))
        q['w']={}
        for d,_,g in r['ev']:q['w'][wk(d)]=q['w'].get(wk(d),0)+g
        assert os.path.exists(q['face']),q['face'];pl.append(q)
    o={4:(2,1,3,0),5:(3,2,4,1,0),6:(3,5,2,4,1,0),7:(4,2,6,3,5,1,0)}[m];s=f'{y%100:02d}/{(y+1)%100:02d}'
    os.makedirs(out,exist_ok=True);json.dump(dict(title=f'{LG[l][0]} {s}',big='TOP SCORERS',brand=f'{HERE}/ucl/brand.png',tail=1.2,per=.75,gap=540,
        dates=[dict(label=f'{w.day} {w:%b}'.upper(),goals=[pl[i]['w'].get(w,0) for i in o]) for w in used],players=[{k:v for k,v in pl[i].items() if k!='w'} for i in o]),open(f'{out}/data.json','w'),indent=1,ensure_ascii=False)
    print(l,y,m,'men',len(used),'weeks',[r['goals'] for r in R])
if __name__=='__main__':
    if sys.argv[1]=='plan':
        J={};no=set()
        for k,v in S.items():
            for r in v:
                for _,c in clubs(r):
                    a,j=src(r['p'],c,int(k[-4:]));J.update({a:j} if j else {})
                    if c not in COL:no.add(c)
        json.dump(J,open(W+'/faces.json','w'));print(len(J),'colour?',no)
    else:build(sys.argv[2],int(sys.argv[3]),sys.argv[4])
