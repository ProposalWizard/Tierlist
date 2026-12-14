# Mbappé league goals per season, in the "every finish" format (rows_val.html). python3 batch/mbappe/build.py [stills]
# Source: ESPN athlete stats (id 231388), league goals per season per club, pulled 14 Dec 2026. 2017-18: 0 for Monaco + 13 for PSG.
import json,os,subprocess,sys,numpy as np,wave
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));HERE=os.path.join(R,'batch','mbappe');T=os.path.join(R,'tally')
S=[('15/16',1,'monaco'),('16/17',15,'monaco'),('17/18',13,'psg'),('18/19',33,'psg'),('19/20',18,'psg'),('20/21',27,'psg'),('21/22',28,'psg'),
   ('22/23',29,'psg'),('23/24',27,'psg'),('24/25',31,'realmadrid'),('25/26',25,'realmadrid'),('26/27',15,'realmadrid')]
best=max(v for _,v,_ in S)
rows=[dict(y=y,p=v,crest=f'{HERE}/{c}.png',best=v==best) for y,v,c in S]
D=dict(club='MBAPPÉ',league='League goals',**{'from':2015,'to':'NOW'},maxV=35,maxPos=20,euro=4,rows=rows,t0=1.6,per=2.3,grow=.95,endHold=3.0,
 crestBig=R+'/batch/realmadrid/crest_big.png',own=True,RY=440,RH=86,brand=R+'/batch/ucl/brand.png',title='KYLIAN MBAPPÉ',title2='LEAGUE GOALS EVERY SEASON')
json.dump(D,open(T+'/data_mbappe.json','w'))
if len(sys.argv)>1:
    subprocess.run(f'cd {T} && HTML=rows_val.html STILLS=3,12,30 node render2.mjs data_mbappe.json /tmp/x.mp4',shell=True);sys.exit()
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
for k in range(int(dur/.575)):add(k*.575,tone(55,.3,.10,.12))
for i,r in enumerate(rows):
    t0=D['t0']+i*D['per'];v=r['p']
    add(t0,swish(D['grow']*.9,.35));add(t0+D['grow'],thump(.6))
    add(t0+D['grow']+.02,tone(196*2**(v/12/1.6),.5,.30,.16))      # more goals, a higher note
    if r['best']:
        for f in(523,659,784,1047):add(t0+D['grow']+.05,tone(f,1.2,.16,.5))
for f in(392,523,659,784):add(D['t0']+len(rows)*D['per']+.1,tone(f,2.6,.14,1.2))
y=y/np.max(np.abs(y))*.8;w=wave.open('/tmp/claude-0/s/650697823598/mb.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
out='/home/user/Tierlist/.recordings/v59-mbappe-every-season/mbappe-every-season.mp4';os.makedirs(os.path.dirname(out),exist_ok=True)
subprocess.run(f'cd {T} && HTML=rows_val.html node render2.mjs data_mbappe.json /tmp/claude-0/s/650697823598/mb_v.mp4 && ffmpeg -v error -y -i /tmp/claude-0/s/650697823598/mb_v.mp4 -i /tmp/claude-0/s/650697823598/mb.wav -c:v copy -c:a aac -b:a 160k -shortest {out}',shell=True,check=True);print(out)
