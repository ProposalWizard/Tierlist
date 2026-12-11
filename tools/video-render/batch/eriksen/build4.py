# v3 (satellite stadium + season photos). Christian Eriksen: goals + assists every season, with a map of where he played. python3 batch/eriksen/build.py [stills]
import json,os,subprocess,sys,numpy as np,wave
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));H=os.path.join(R,'batch','eriksen');T=os.path.join(R,'tally')
# Goals: en.wikipedia Christian Eriksen career statistics (all competitions, club). Assists: VAVEL career table (all competitions, club). 121 goals / 157 assists.
AGE={'2009/10':17,'2010/11':18,'2011/12':19,'2012/13':20,'2013/14':21,'2014/15':22,'2015/16':23,'2016/17':24,'2017/18':25,'2018/19':26,'2019/20':27,'2020/21':28,'2021/22':29,'2022/23':30,'2023/24':31,'2024/25':32,'2025/26':33}
# Trophies: FotMob/Wikipedia honours. Cruyff Shield Aug 2013 = Ajax 2013/14 row. EFL Cup 22/23 (injured for the final, still in the honours list).
TR={('ajax','2009/10'):['KNVB CUP'],('ajax','2010/11'):['EREDIVISIE'],('ajax','2011/12'):['EREDIVISIE'],('ajax','2012/13'):['EREDIVISIE'],('ajax','2013/14'):['CRUYFF SHIELD'],('inter','2020/21'):['SERIE A'],('manutd','2022/23'):['EFL CUP'],('manutd','2023/24'):['FA CUP']}
def S(y,g,a,club=None):return dict(y=y,g=g,a=a,age=AGE[y])
STAD={'ajax':'Johan Cruyff Arena','spurs':'Tottenham Hotspur Stadium','inter':'San Siro','brentford':'Gtech Community Stadium','manutd':'Old Trafford','wolfsburg':'Volkswagen Arena'}
SATK={'ajax':'ajax','spurs':'tottenham','inter':'inter','brentford':'brentford','manutd':'manunited','wolfsburg':'wolfsburg'}
stops=[
 dict(name='AJAX',club='ajax',crest=H+'/ajax.png',city=[4.90,52.37],seasons=[S('2009/10',1,0),S('2010/11',8,9),S('2011/12',8,19),S('2012/13',13,8),S('2013/14',2,3)]),
 dict(name='TOTTENHAM',club='spurs',crest=H+'/tottenham.png',city=[-0.12,51.5],seasons=[S('2013/14',10,10),S('2014/15',12,5),S('2015/16',8,14),S('2016/17',12,23),S('2017/18',14,12),S('2018/19',10,17),S('2019/20',3,3)]),
 dict(name='INTER',club='inter',crest=H+'/inter.png',city=[9.19,45.46],seasons=[S('2019/20',4,3),S('2020/21',4,0)]),
 dict(name='BRENTFORD',club='brentford',crest=H+'/brentford.png',city=[-0.30,51.49],seasons=[S('2021/22',1,4)]),
 dict(name='MAN UNITED',club='manutd',crest=H+'/manunited.png',city=[-2.24,53.48],seasons=[S('2022/23',2,10),S('2023/24',1,3),S('2024/25',5,5)]),
 dict(name='WOLFSBURG',club='wolfsburg',crest=H+'/wolfsburg.png',city=[10.79,52.42],seasons=[S('2025/26',3,9)])]
PH=json.load(open(H+'/photos.json'))
OV={'ajax|2010/11':(.2,.3),'ajax|2011/12':(.62,.45),'spurs|2014/15':(.45,.6),'spurs|2017/18':(.65,.5),'inter|2020/21':(.45,.3),'inter|2019/20':(.5,.25),'brentford|2021/22':(.5,.22),'wolfsburg|2025/26':(.5,.3)}
for st in stops:
    st['stadium']=STAD[st['club']];st['sat']=H+'/map/sat/'+SATK[st['club']]+'.jpg'
    for se in st['seasons']:
        p=PH.get(st['club']+'|'+se['y'])
        if p:
            se['photo']=p['path'];se['fx'],se['fy']=OV.get(st['club']+'|'+se['y'],(p['fx'],p['fy']))
        t=TR.get((st['club'],se['y']))
        if t:se['tr']=t
assert sum(s['g'] for st in stops for s in st['seasons'])==121 and sum(s['a'] for st in stops for s in st['seasons'])==157
TL=[t for st in stops for se in st['seasons'] for t in se.get('tr',[])]
TLIST=[('3× EREDIVISIE' if t=='EREDIVISIE' else t) for t in dict.fromkeys(TL)]
D=dict(title='CHRISTIAN ERIKSEN',title2='GOALS · ASSISTS · TROPHIES',world=json.load(open(H+'/world.json')),stops=stops,start=dict(city=[9.73,55.50],name='MIDDELFART'),
 face=H+'/face.jpg',brand=R+'/batch/ucl/brand.png',trophyList=TLIST,years='2009 – 2026',endView=[6,51],
 intro=2.2,travel=2.4,per=1.6,outro=6.0,zoomDur=1.8,zoomIn=1000,zoomOut=1000,zoomEnd=700)
json.dump(D,open(T+'/data_eriksen.json','w'))
if len(sys.argv)>1:
    subprocess.run(f'cd {T} && HTML=career4.html STILLS={sys.argv[1]} node render2.mjs data_eriksen.json /tmp/x.mp4',shell=True);sys.exit()
# ---- sound
SR=44100;dur=D['intro']+len(stops)*(D['travel']+D['zoomDur'])+sum(len(s['seasons']) for s in stops)*D['per']+D['outro'];N=int(dur*SR);y=np.zeros(N);rng=np.random.default_rng(7)
def add(t0,x,v=1.):
    i=int(t0*SR);j=min(N,i+len(x))
    if 0<=i<N:y[i:j]+=v*x[:j-i]
def tone(f,L,v=1,r=.15):
    t=np.arange(int(L*SR))/SR;return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(t/.003,1)*np.exp(-t/r)*v
def lp(x,k):return np.convolve(x,np.ones(k)/k,'same')
def whoosh(L,v):
    x=lp(rng.standard_normal(int(L*SR)),20)-lp(rng.standard_normal(int(L*SR)),4);t=np.linspace(0,1,len(x));return x*np.sin(np.pi*t)**1.5*v
t=np.arange(N)/SR
for f,v in((98,.05),(147,.035),(196,.03)):y+=v*np.sin(2*np.pi*f*t)*(0.7+0.3*np.sin(2*np.pi*t/3))
for k in range(int(dur/.5)):add(k*.5,tone(49,.25,.09,.1))
tt=D['intro']
for st in stops:
    add(tt,whoosh(D['travel'],.45));add(tt+D['travel']-.2,tone(660,.4,.2,.2));tt+=D['travel'];add(tt,whoosh(D['zoomDur'],.6));add(tt+D['zoomDur']*.8,tone(880,.5,.18,.25));tt+=D['zoomDur']
    for se in st['seasons']:
        add(tt,tone(330,.2,.2));n=se['g']+se['a']
        if se.get('tr'):[add(tt+.35+i*.12,tone(f,1.2,.16,.5)) for i,f in enumerate((784,988,1175))]
        for k in range(min(n,14)):add(tt+.08+k*(D['per']*.55/max(n,1)),tone(500+k*35,.07,.12,.03))
        tt+=D['per']
for f in(392,494,587,784):add(tt+.1,tone(f,3.5,.14,1.4))
y=y/np.max(np.abs(y))*.8;w=wave.open('/tmp/er4.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
out=H+'/b-eriksen4.mp4'
subprocess.run(f'cd {T} && HTML=career4.html node render2.mjs data_eriksen.json /tmp/er4_v.mp4 && ffmpeg -v error -y -i /tmp/er4_v.mp4 -i /tmp/er4.wav -c:v copy -c:a aac -b:a 160k -shortest {out}',shell=True,check=True);print(out)
