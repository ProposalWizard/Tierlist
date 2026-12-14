# Liverpool Premier League finish per year. python3 batch/liverpool/build.py [stills]
import json,os,subprocess,sys,numpy as np,wave
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));HERE=os.path.join(R,'batch','realmadrid');T=os.path.join(R,'tally')
# La Liga finish, season ending in year y (2000/01 = 2001). Source: ESPN standings API 2002-03 to 2025-26 (checked 14 Dec 2026); 2000-01 1st, 2001-02 3rd.
POS={2001:1,2002:3,2003:1,2004:4,2005:2,2006:2,2007:1,2008:1,2009:2,2010:2,2011:2,2012:1,2013:2,2014:3,2015:2,2016:2,2017:1,2018:3,2019:3,2020:1,2021:2,2022:1,2023:2,2024:1,2025:2,2026:2}
rows=[dict(y=y,p=p) for y,p in POS.items()]
D=dict(club='REAL MADRID',league='La Liga',**{'from':2001,'to':2026},maxPos=20,euro=4,rows=rows,t0=1.6,per=2.3,grow=.95,endHold=3.0,
 crest=HERE+'/crest.png',crestBig=HERE+'/crest_big.png',own=True,brand=R+'/batch/ucl/brand.png',title='REAL MADRID',title2='IN LA LIGA')
json.dump(D,open(T+'/data_realmadrid.json','w'))
if len(sys.argv)>1:
    subprocess.run(f'cd {T} && HTML=rows_rm.html STILLS=3,12,25,45,62 node render2.mjs data_realmadrid.json /tmp/x.mp4',shell=True);sys.exit()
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
y=y/np.max(np.abs(y))*.8;w=wave.open('/tmp/rm.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
out='/home/user/Tierlist/.recordings/v58-real-madrid-every-finish/real-madrid-every-finish.mp4';os.makedirs(os.path.dirname(out),exist_ok=True)
subprocess.run(f'cd {T} && HTML=rows_rm.html node render2.mjs data_realmadrid.json /tmp/rm_v.mp4 && ffmpeg -v error -y -i /tmp/rm_v.mp4 -i /tmp/rm.wav -c:v copy -c:a aac -b:a 160k -shortest {out}',shell=True,check=True);print(out)
