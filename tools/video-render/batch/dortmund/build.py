# Dortmund Bundesliga finishing position per year (format of a Barcelona La Liga reel). python3 batch/dortmund/build.py [stills]
import json,os,subprocess,sys,numpy as np,wave
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));HERE=os.path.join(R,'batch','dortmund');T=os.path.join(R,'tally')
# Bundesliga finish, season ending in year y (2000/01 = 2001). Source: en.wikipedia List of Borussia Dortmund seasons.
POS={2001:3,2002:1,2003:3,2004:6,2005:7,2006:7,2007:9,2008:13,2009:6,2010:5,2011:1,2012:1,2013:2,2014:2,2015:7,2016:2,2017:3,2018:4,2019:2,2020:2,2021:3,2022:2,2023:2,2024:5,2025:4,2026:2}
rows=[dict(y=y,p=p) for y,p in POS.items()]
D=dict(club='BORUSSIA DORTMUND',league='Bundesliga',**{'from':2001,'to':2026},maxPos=18,euro=6,rows=rows,t0=1.6,per=2.3,grow=.95,endHold=3.0,
 crest=HERE+'/crest.png',crestBig=HERE+'/crest.png',leagueLogo=HERE+'/bundesliga.png',brand=R+'/batch/ucl/brand.png',bgImg=R+'/batch/ucl/bg.png',title='BORUSSIA DORTMUND',title2='BUNDESLIGA FINISH EVERY YEAR')
json.dump(D,open(T+'/data_dortmund.json','w'))
if len(sys.argv)>1:
    subprocess.run(f'cd {T} && HTML=rows.html STILLS=3,12,25,45,62 node render2.mjs data_dortmund.json /tmp/x.mp4',shell=True);sys.exit()
# ---- sound (own): soft pad bed + per-row swish/thump/ding + winner chord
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
# bed: A minor pad pulsing at 120bpm-ish
t=np.arange(N)/SR
for f,v in((110,.05),(164.8,.035),(220,.03)):y+=v*np.sin(2*np.pi*f*t)*(0.7+0.3*np.sin(2*np.pi*t/2.3))
for k in range(int(dur/.575)):add(k*.575,tone(55,.3,.10,.12))
for i,r in enumerate(rows):
    t0=D['t0']+i*D['per'];p=r['p']
    add(t0,swish(D['grow']*.9,.35));add(t0+D['grow'],thump(.6))
    n=[0,392,330,294,262,247,220,196,185,175,165,156,147,139,131,124,117,110,104][min(p,18)]
    add(t0+D['grow']+.02,tone(n*2,.5,.30,.16))
    if p==1:
        for f in(523,659,784,1047):add(t0+D['grow']+.05,tone(f,1.2,.16,.5))
        add(t0+D['grow'],swish(.5,.5))
for f in(392,523,659,784):add(D['t0']+len(rows)*D['per']+.1,tone(f,2.6,.14,1.2))
y=y/np.max(np.abs(y))*.8;w=wave.open('/tmp/dm.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
out=R+'/../../docs/marketing/videos/b-dortmund.mp4'
subprocess.run(f'cd {T} && HTML=rows.html node render2.mjs data_dortmund.json /tmp/dm_v.mp4 && ffmpeg -v error -y -i /tmp/dm_v.mp4 -i /tmp/dm.wav -c:v copy -c:a aac -b:a 160k -shortest {out}',shell=True,check=True);print(out)
