#!/usr/bin/env python3
"""World Cup / Euros top-scorer races, one line per match day. (Mikey, 25 Dec 2026)
python3 tour_history.py plan | build <WC1966|EU2024> <out dir>     data: tour_seasons.py. Flags: flag-icons (MIT) + own Soviet and Yugoslav flags.
Portraits: UEFA tournament portrait of the nearest year (national shirt first), else pick.json (og/ photo from an article about him)."""
import json,sys,os,datetime as dt
HERE=os.path.dirname(os.path.abspath(__file__));W='/home/user/Tierlist/.recordings/plscorers/tour';S=json.load(open(W+'/seasons.json'));H=json.load(open(W+'/have.json'));PK=json.load(open(W+'/pick.json'))
import re
SL=lambda s:re.sub('[^a-z]','',s.lower())[:14]
FL={'Czechoslovakia':'czech','Czech Republic':'czech','Yugoslavia':'yugoslavia','Serbia':'fryugoslavia'}
COL=dict(germany='#3a3a42',portugal='#b3202c',hungary='#c0283c',russia='#c8202c',ussr='#c8202c',england='#3d6fd6',brazil='#e0b400',peru='#d62a34',poland='#d8263e',netherlands='#f07a14',sweden='#e8b800',argentina='#5aa9e0',austria='#d42a34',italy='#1f66d0',cameroon='#12935a',czech='#d0283a',spain='#d2202c',bulgaria='#189a5a',croatia='#e02a36',chile='#d42a30',mexico='#0f8a50',denmark='#d01f38',uruguay='#58b0e8',slovakia='#2a62c8',colombia='#e8b400',belgium='#d8202e',france='#2348b8',norway='#d02a3a',yugoslavia='#2450b8',fryugoslavia='#2450b8',slovenia='#159a6a',switzerland='#dc2430',turkey='#d8202c',wales='#d0242e',georgia='#d42a34')
def flag(t,y):return 'ussr' if t=='Russia' and y<1992 else FL.get(t,t.lower())
def port(p,y):
    c=[]
    for f in H[p]:
        _,k,a=os.path.basename(f)[:-4].split('_');k,a=int(k),int(a);c.append((abs(a-y)+(0 if k in(3,17) else 2.5)+(.3 if a<y else 0),f))
    return min(c)[1] if c else None
FIX={'Valeriy Porkuyan':('pork','og/pork.jpg',[320,-2,640]),'Emilio Butragueño':('butra','up/776_1_1986.jpg',[162,7,285])} # framed by hand
def src(p,y):
    if p in FIX:a,b,h=FIX[p];return a,dict(src=f'{W}/{b}',head=h)
    if p in PK and not (H.get(p) and p not in FORCE):
        t=PK[p];f=f'{W}/og/{SL(p)}_{t}.jpg'
        for q in 'abcd':
            fn=f'{W}/og_{q}.json'
            if os.path.exists(fn):
                for _,_,o in json.load(open(fn)):
                    for r in o if isinstance(o,list) else []:
                        if r[0]=='og/'+os.path.basename(f):x,yy,w,_=r[3];return SL(p)+'_'+t,dict(src=f,head=[x+w/2,yy-.27*w,1.36*w])
        raise SystemExit('pick? '+f)
    f=port(p,y)
    if not f:raise SystemExit(f'no photo {p} {y}')
    return os.path.basename(f)[:-4],dict(src=f'{W}/{f}')
FORCE={'Dragan Džajić','Hakan Yakin'} # poor UEFA picture
def build(k,out):
    R=S[k];y=int(k[2:]);days=sorted({e[0] for r in R for e in r['ev']});nd=len(days);per=1.3 if k=='EU1976' else min(1.5,max(.75,8.5/nd));m=len(R);pl=[]
    for r in R:
        f=flag(r['team'],y);pl.append(dict(name=NAME.get(r['p'],r['p']).upper(),color=COL[f],badge=f'{W}/fl/{f}.png',face=f'{W}/face/{src(r["p"],y)[0]}.png'));assert os.path.exists(pl[-1]['face']) and os.path.exists(pl[-1]['badge']),pl[-1]
        assert sum(g for _,g in r['ev'])==r['goals']
    o={4:(2,1,3,0),5:(3,2,4,1,0),6:(3,5,2,4,1,0),7:(4,2,6,3,5,1,0)}[m];D=lambda d:dt.date.fromisoformat(d)
    os.makedirs(out,exist_ok=True);json.dump(dict(title=('WORLD CUP ' if k[0]=='W' else 'EURO ')+str(y),big='TOP SCORERS',brand=f'{HERE}/ucl/brand.png',tail=1.2,per=per,gap=round(min(760,720*per)),
        dates=[dict(label=f'{D(d).day} {D(d):%b}'.upper(),goals=[dict(R[i]['ev']).get(d,0) for i in o]) for d in days],players=[pl[i] for i in o]),open(f'{out}/data.json','w'),indent=1,ensure_ascii=False)
    print(k,m,'men',nd,'days',[(r['p'],r['goals']) for r in R])
NAME={'Míchel':'Míchel','Rui Jordão':'Jordão'}
if __name__=='__main__':
    if sys.argv[1]=='plan':
        J={}
        for k,R in S.items():
            for r in R:a,j=src(r['p'],int(k[2:]));J[a]=j;assert flag(r['team'],int(k[2:])) in COL,r
        json.dump(J,open(W+'/faces.json','w'));print(len(J))
    else:build(sys.argv[2],sys.argv[3])
