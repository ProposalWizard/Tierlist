# Mbappé v2 (Harry 14 Dec): every season = league goals (white) + league assists (gold) + team trophies + individual awards (trophy pictures).
# Sources (14 Dec 2026): goals/assists ESPN athlete 231388 league stats per club per season; trophies + awards: en.wikipedia "Kylian Mbappé" Honours.
# Team trophies are put in the season they were played for (Trophée des Champions 2020 = Jan 2021 -> 20/21; Nations League 2020-21 -> 20/21).
# Awards = individual honours that come with a physical trophy (Ligue 1 top scorer has none, so it is not shown).
import json,os,subprocess,sys,numpy as np,wave
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));HERE=os.path.join(R,'batch','mbappe');T=os.path.join(R,'tally')
TR='/home/user/Tierlist/.recordings/last-to-win/assets/trophies/';t_=lambda *s:[TR+x+'.png' for x in s]
H1='ligue-1-hexagoal';CDF='coupe-de-france';CDL='coupe-de-la-ligue';TDC='trophee-des-champions'
S=[('15/16',1,1,'monaco',[],[]),
   ('16/17',15,8,'monaco',[H1],[]),
   ('17/18',13,8,'psg',[H1,CDF,CDL,'world-cup'],['golden-boy','wc-young-player','kopa-trophy']),
   ('18/19',33,7,'psg',[H1],['ligue-1-poty']),
   ('19/20',18,5,'psg',[H1,CDF,CDL,TDC],[]),
   ('20/21',27,7,'psg',[CDF,TDC,'nations-league'],['ligue-1-poty']),
   ('21/22',28,17,'psg',[H1],['ligue-1-poty']),
   ('22/23',29,6,'psg',[H1],['ligue-1-poty','wc-golden-boot','wc-silver-ball']),
   ('23/24',27,7,'psg',[H1,CDF,TDC],['ligue-1-poty','ucl-top-scorer']),
   ('24/25',31,3,'realmadrid',['uefa-super-cup','intercontinental-cup'],['golden-boot','pichichi']),
   ('25/26',25,5,'realmadrid',[],['pichichi','ucl-top-scorer','wc-golden-boot','wc-bronze-ball']),
   ('26/27',15,3,'realmadrid',[],[])]
best=max(g+a for _,g,a,*_ in S)
rows=[dict(y=y,g=g,a=a,club=c,crest=f'{HERE}/{c}.png',tro=t_(*tr),ind=t_(*ind),best=g+a==best,sofar=y=='26/27') for y,g,a,c,tr,ind in S]
D=dict(title='KYLIAN MBAPPÉ',title2='EVERY SEASON',maxV=46,rows=rows,t0=1.4,per=2.6,grow=.85,endHold=3.4,foot='LEAGUE GOALS + ASSISTS · TROPHIES · AWARDS',
 clubs=dict(monaco=['#e2122d','#a50d20'],psg=['#0e2f78','#061a45'],realmadrid=['#e0b73c','#a8841a']),
 crestBig=R+'/batch/realmadrid/crest_big.png',brand=R+'/batch/ucl/brand.png')
json.dump(D,open(T+'/data_mbappe2.json','w'))
if len(sys.argv)>1:
    subprocess.run(f'cd {T} && HTML=rows_stack.html STILLS={sys.argv[1]} node render2.mjs data_mbappe2.json /tmp/claude-0/s/650697823598/x.mp4',shell=True);sys.exit()
SR=44100;dur=D['t0']+len(rows)*D['per']+D['endHold'];N=int(dur*SR);y=np.zeros(N);rng=np.random.default_rng(5)
def add(t0,x,v=1.):
    i=int(t0*SR);j=min(N,i+len(x))
    if 0<=i<N:y[i:j]+=v*x[:j-i]
def tone(f,L,v=1,r=.2):
    t=np.arange(int(L*SR))/SR;return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(t/.004,1)*np.exp(-t/r)*v
def lp(x,k):return np.convolve(x,np.ones(k)/k,'same')
def swish(L,v):
    x=lp(rng.standard_normal(int(L*SR)),12);t=np.linspace(0,1,len(x));return x*np.sin(np.pi*t)**1.5*v
def thump(v):
    t=np.arange(int(.3*SR))/SR;f=130*np.exp(-t*14)+50;return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.09)*v
t=np.arange(N)/SR
for f,v in((110,.05),(164.8,.035),(220,.03)):y+=v*np.sin(2*np.pi*f*t)*(0.7+0.3*np.sin(2*np.pi*t/2.3))
for k in range(int(dur/.65)):add(k*.65,tone(55,.3,.10,.12))
for i,r in enumerate(rows):
    t0=D['t0']+i*D['per'];v=r['g']+r['a']
    add(t0,swish(D['grow']*.9,.35));add(t0+D['grow'],thump(.6))
    add(t0+D['grow']+.02,tone(196*2**(v/12/1.8),.5,.30,.16))
    for k,_ in enumerate(r['tro']+r['ind']):                      # a bell as each trophy lands (awards higher)
        add(t0+D['grow']*1.05+k*.14,tone(784 if k>=len(r['tro']) else 659,.6,.12,.25))
    if r['best']:
        for f in(523,659,784,1047):add(t0+D['grow']+.05,tone(f,1.2,.16,.5))
for f in(392,523,659,784):add(D['t0']+len(rows)*D['per']+.1,tone(f,2.6,.14,1.2))
y=y/np.max(np.abs(y))*.8;w=wave.open('/tmp/claude-0/s/650697823598/mb2.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
out='/home/user/Tierlist/.recordings/v59-mbappe-every-season/mbappe-every-season-v2.mp4'
subprocess.run(f'cd {T} && HTML=rows_stack.html node render2.mjs data_mbappe2.json /tmp/claude-0/s/650697823598/mb2_v.mp4 && ffmpeg -v error -y -i /tmp/claude-0/s/650697823598/mb2_v.mp4 -i /tmp/claude-0/s/650697823598/mb2.wav -c:v copy -c:a aac -b:a 160k -shortest {out}',shell=True,check=True);print(out)
