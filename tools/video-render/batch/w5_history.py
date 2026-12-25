#!/usr/bin/env python3
"""Big five leagues top-scorer races: calendar weeks, league goals or all competitions. (Mikey, 25 Dec 2026)
python3 w5_history.py plan            -> which face each player needs (faces.json for season_faces.py)
python3 w5_history.py build <year> <lg|all> <out dir>
work dir: seasons.json (w5_final.py), up/ (UEFA season portraits <uid>_<season end>_<comp>.jpg), og/ (club news photos), face/, b/ (sharp badges)"""
import json,sys,os,datetime as dt,glob
HERE=os.path.dirname(os.path.abspath(__file__));W='/home/user/Tierlist/.recordings/plscorers/w5';COL=json.load(open(HERE+'/colours.json'));COL.update(bayern='#dc052d',liverpool='#c8102e');S=json.load(open(W+'/seasons.json'));U=json.load(open(W+'/uid.json'))
CL={1041:'lyon',24:'eintrachtfrankfurt',12321:'girona',398:'lazio',418:'realmadrid',506:'juventus',79:'stuttgart',16:'dortmund',13:'atleticomadrid',12:'roma',800:'atalanta',46:'inter',583:'psg',6195:'napoli',281:'mancity',1038:'sampdoria',148:'tottenham',27:'bayern',1148:'brentford',33:'schalke',252:'genoa',5:'milan',131:'barcelona',23826:'rbleipzig',276:'verona',31:'liverpool',681:'realsociedad',15:'leverkusen',244:'marseille',11:'arsenal',237:'mallorca',162:'monaco'}
FM={'Barcelona':'barcelona','Real Madrid':'realmadrid','Manchester City':'mancity','Man City':'mancity','Bayer Leverkusen':'leverkusen','Leverkusen':'leverkusen','Roma':'roma','Bayern München':'bayern','Bayern Munich':'bayern'}
SHOW={'zlatan ibrahimovic':'ZLATAN IBRAHIMOVIĆ','edin dzeko':'EDIN DŽEKO','kylian mbappe':'KYLIAN MBAPPÉ','luis suarez':'LUIS SUÁREZ','sergio aguero':'SERGIO AGÜERO','mario gomez':'MARIO GÓMEZ','andre silva':'ANDRÉ SILVA','lautaro martinez':'LAUTARO MARTÍNEZ','duvan zapata':'DUVÁN ZAPATA','krzysztof piatek':'KRZYSZTOF PIĄTEK','gonzalo higuain':'GONZALO HIGUAÍN','klaas jan huntelaar':'KLAAS-JAN HUNTELAAR','pierre emerick aubameyang':'PIERRE-EMERICK AUBAMEYANG','lois openda':'LOÏS OPENDA'}
OG={('serhou guirassy','stuttgart'):('guirassy2_1_1',[478,70,100]),('andre silva','eintrachtfrankfurt'):('silva_2_2',[852,372,410]),('luca toni','verona'):('toni2_4_7',[380,150,280]),('fabio quagliarella','sampdoria'):('quagliarella_0_1',[225,5,180]),('krzysztof piatek','genoa'):('piatekg_1_1',[1130,40,400]),('krzysztof piatek','milan'):('piatekm_0_1',[182,18,105]),('artem dovbyk','girona'):('dovbyk_2_1',[945,8,370])}
FIX={('luis suarez',2013):'2013_14',('alexandre lacazette',2014):'2014_1',('alexandre lacazette',2022):'2016_1',('vedat muriqi',2025):'2027_1',('mauro icardi',2017):'2017_14',('mikel oyarzabal',2025):'2025_14'}
def src(p,c,y):
    if (p,c) in OG:k,h=OG[p,c];return k,dict(src=f'{W}/og/{k}.jpg',head=h,solo=p=='andre silva')
    if p=='igor thiago':return 'igorthiago',None
    for t in ([FIX[p,y]] if (p,y) in FIX else [f'{y+1}_{k}' for k in(1,14,2019)]):
        f=f'{W}/up/{U[p]}_{t}.jpg'
        if os.path.exists(f):return f'{U[p]}_{t}',dict(src=f)
    raise SystemExit(f'no portrait {p} {c} {y} '+str([os.path.basename(f) for f in glob.glob(f'{W}/up/{U[p]}_*')]))
def clubs(r):
    o=[]
    for e in sorted(r['ev'],key=lambda e:e[0]):
        c=FM.get(e[5]) if len(e)>5 and e[5] in FM else CL.get(int(e[2])) if str(e[2]).isdigit() else None
        if c and (not o or o[-1][1]!=c):o.append((e[0],c))
    if not o:raise SystemExit(f'no club {r["p"]} {r["ev"][:2]}')
    return o
def wk(d):d=dt.date.fromisoformat(d[:10]);return d-dt.timedelta(d.weekday())
def build(y,kind,out):
    R=S[str(y)][kind];n=len(R);used=sorted({wk(e[0]) for r in R for e in r['ev']});pl=[]
    for r in R:
        assert sum(e[3] for e in r['ev'])==r['goals'],r['p'];cs=clubs(r);mk=lambda c:dict(color=COL[c],badge=f'{W}/b/{c}.png',face=f'{W}/face/{src(r["p"],c,y)[0]}.png')
        q=dict(name=SHOW.get(r['p'],r['p'].upper()),**mk(cs[0][1]));assert len(cs)<3,(r['p'],cs)
        if len(cs)==2:q['move']=dict(i=used.index(wk(cs[1][0])),**mk(cs[1][1]))
        q['w']={}
        for e in r['ev']:q['w'][wk(e[0])]=q['w'].get(wk(e[0]),0)+e[3]
        pl.append(q)
    o={4:(2,1,3,0),5:(3,2,4,1,0),6:(3,5,2,4,1,0),7:(4,2,6,3,5,1,0)}[n];s=f'{y%100:02d}/{(y+1)%100:02d}'   # neutral start: the winner starts at the bottom
    D=dict(title=f'BIG 5 LEAGUES {s}' if kind=='lg' else f'ALL COMPETITIONS {s}',big='TOP SCORERS' if kind=='lg' else 'BIG 5 TOP SCORERS',brand=f'{HERE}/ucl/brand.png',tail=1.2,per=.75 if kind=='lg' else .62,gap=540 if kind=='lg' else 446,
        dates=[dict(label=f'{w.day} {w:%b}'.upper(),goals=[pl[i]['w'].get(w,0) for i in o]) for w in used],players=[{k:v for k,v in pl[i].items() if k!='w'} for i in o])
    os.makedirs(out,exist_ok=True);json.dump(D,open(f'{out}/data.json','w'),indent=1,ensure_ascii=False);print(y,kind,n,'men',len(used),'weeks',[r['goals'] for r in R])
if __name__=='__main__':
    if sys.argv[1]=='plan':
        J={}
        for y in S:
            for k in('lg','all'):
                for r in S[y][k]:
                    for _,c in clubs(r):
                        try:src(r['p'],c,int(y))
                        except SystemExit as e:print(e);continue
                        a,j=src(r['p'],c,int(y));assert os.path.exists(f'{W}/b/{c}.png'),c
                        if j:J[a]=j
                        if c not in COL:print('colour?',c)
        json.dump(J,open(W+'/faces.json','w'));print(len(J))
    else:build(int(sys.argv[2]),sys.argv[3],sys.argv[4])
