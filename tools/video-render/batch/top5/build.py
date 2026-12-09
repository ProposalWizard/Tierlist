# Champions League top 5 scorers per season 1997/98-2025/26 + current. python3 build.py [stills t1,t2,..]
import json,os,sys,re,subprocess,unicodedata,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../..');T=R+'/tally'
sys.path.insert(0,H+'/../clscorer');from winners import W
def norm(t):return ''.join(c for c in unicodedata.normalize('NFKD',t.lower()) if not unicodedata.combining(c))
def slug(n):return re.sub(r'[^a-z0-9]+','-',norm(n)).strip('-')
BAD={'1992–93':0}
CREST={'Ajax':'ajax','Anderlecht':'anderlecht','Arsenal':'arsenal','Atlético Madrid':'atleticomadrid','Barcelona':'barcelona','Bayern Munich':'bayern','Benfica':'benfica','Borussia Dortmund':'dortmund','Chelsea':'chelsea','Deportivo La Coruña':'deportivo','Dynamo Kyiv':'dynamokyiv','Galatasaray':'galatasaray','IFK Göteborg':'ifkgoteborg','Inter Milan':'inter','Internazionale':'inter','Juventus':'juventus','Lazio':'lazio','Liverpool':'liverpool','Lyon':'lyon','Manchester City':'mancity','Manchester United':'manunited','Marseille':'marseille','Milan':'milan','Monaco':'monaco','Napoli':'napoli','Newcastle United':'newcastle','PSV Eindhoven':'psv','Panathinaikos':'panathinaikos','Paris Saint-Germain':'psg','Porto':'porto','Real Madrid':'realmadrid','Red Bull Salzburg / Borussia Dortmund':'dortmund','Sevilla':'sevilla','Shakhtar Donetsk':'shakhtar','Tottenham Hotspur':'tottenham','Valencia':'valencia','Werder Bremen':'werderbremen','Club Brugge':'clubbrugge'}
SHORT={'Milan':'AC Milan','Internazionale':'Inter','Inter Milan':'Inter','Paris Saint-Germain':'PSG','Manchester United':'Man United','Manchester City':'Man City','Tottenham Hotspur':'Spurs','Borussia Dortmund':'Dortmund','Deportivo La Coruña':'Deportivo','Newcastle United':'Newcastle','Shakhtar Donetsk':'Shakhtar','Red Bull Salzburg / Borussia Dortmund':'Salzburg / Dortmund','PSV Eindhoven':'PSV'}
SPEC={'Ruud van Nistelrooy':'Van Nistelrooy','José Mari Bakero':'Bakero','Alessandro Del Piero':'Del Piero','Wissam Ben Yedder':'Ben Yedder','Marco van Basten':'Van Basten','Ole Gunnar Solskjær':'Solskjær','Zé Carlos':'Zé Carlos','Luiz Adriano':'Luiz Adriano','João Mário':'João Mário','Vinícius Júnior':'Vinícius Júnior','Julián Álvarez':'Julián Álvarez','Julián Alvarez':'Julián Alvarez'}
def disp(n):
    if n in SPEC:return SPEC[n].upper()
    return n.split()[-1].upper()
def crest(c):
    if c=='Como':return H+'/como.png'
    if c=='Sporting CP':return H+'/sportingcp.png'
    if c=='RB Leipzig':return H+'/rbleipzig.png'
    return R+'/batch/badges/'+CREST[c]+'.png'
D0=[s for s in json.load(open(H+'/top5.json')) if s['season']>='1997–98'];seasons=[]
for s in D0:
    k=([w[0] for w in W]+['x']).index(s['season'].replace('1999–00','1999–2000')) if s['season']!='2026–27' else -1;rows=[]
    for p in s['top']:
        ph=f"{H}/photos/{s['season']}_{slug(p['name'])}.jpg"
        fin=f"{R}/batch/clscorer/final/{k:02d}.jpg" if k>=0 else ''
        if k>=0 and p['rank']=='1' and os.path.exists(fin) and norm(p['name'].split()[-1]) in norm(W[k][1]):ph=fin
        ov=H+'/override/'+f"{s['season']}_{slug(p['name'])}.jpg"
        if os.path.exists(ov):ph=ov
        rows.append(dict(rank=p['rank'],name=p['name'],disp=disp(p['name']),club=SHORT.get(p['club'],p['club']),crest=crest(p['club']),photo=ph if os.path.exists(ph) else None,goals=p['goals']))
    seasons.append(dict(y='CURRENT' if s['season']=='2026–27' else s['season'].replace('–','/'),rows=rows))
D=dict(title='CHAMPIONS LEAGUE',title2='TOP 5 SCORERS EVERY SEASON',seasons=seasons,intro=.1,per=2.7,pers=[2.7/1.05 if i<3 else 2.7 for i in range(len(seasons))],endLabel='NOW',stag=.3,outro=3.1,bgImg=R+'/batch/ucl/bg.png',brand=R+'/batch/ucl/brand.png')
json.dump(D,open(T+'/data_top5.json','w'),ensure_ascii=False)
if len(sys.argv)>1:
    subprocess.run(f'cd {T} && HTML=top5.html STILLS={sys.argv[1]} node render2.mjs data_top5.json /tmp/x.mp4',shell=True);sys.exit()
SR=44100;dur=D['intro']+sum(D['pers'])+D['outro'];N=int(dur*SR);y=np.zeros(N);rng=np.random.default_rng(11)
def add(t0,x,v=1.):
    i=int(t0*SR);j=min(N,i+len(x))
    if 0<=i<N:y[i:j]+=v*x[:j-i]
def tone(f,L,v=1,r=.15):
    t=np.arange(int(L*SR))/SR;return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(t/.003,1)*np.exp(-t/r)*v
def lp(x,k):return np.convolve(x,np.ones(k)/k,'same')
def swish(L,v):
    x=lp(rng.standard_normal(int(L*SR)),14);t=np.linspace(0,1,len(x));return x*np.sin(np.pi*t)**1.5*v
t=np.arange(N)/SR
for f,v in((98,.05),(147,.035),(196,.03)):y+=v*np.sin(2*np.pi*f*t)*(0.7+0.3*np.sin(2*np.pi*t/2.7))
for k in range(int(dur/.45)):add(k*.45,tone(49,.22,.09,.1))
for i in range(len(seasons)):
    t0=D['intro']+sum(D['pers'][:i]);add(t0,swish(.35,.3))
    for j,f in enumerate((330,370,415,494,622)):
        add(t0+j*D['stag']+.12,tone(f,.22,.22,.12))
    for f in(523,659,784):add(t0+4*D['stag']+.14,tone(f,.5,.12,.25))
for f in(392,523,659,784):add(dur-D['outro']+.1,tone(f,3.2,.14,1.3))
y=y/np.max(np.abs(y))*.8;w=wave.open('/tmp/t5.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
out=R+'/../../docs/marketing/videos/b-cltop5.mp4'
subprocess.run(f'cd {T} && HTML=top5.html node render2.mjs data_top5.json /tmp/t5_v.mp4 && ffmpeg -v error -y -i /tmp/t5_v.mp4 -i /tmp/t5.wav -c:v copy -c:a aac -b:a 160k -shortest {out}',shell=True,check=True);print(out)
