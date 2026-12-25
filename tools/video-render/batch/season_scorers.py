#!/usr/bin/env python3
"""Season top-scorer race, goal by goal, from the public Fantasy Premier League feed (goals per match, official Premier League data).
python3 season_scorers.py fetch <dir>        download the feed and the current top five (needs a clear top five)
python3 season_scorers.py data  <dir> <out>  write the data for tally/season.html
python3 season_scorers.py sound <events.json> <out.wav>     our own sounds only"""
import json,sys,os,subprocess
HERE=os.path.dirname(os.path.abspath(__file__));API='https://fantasy.premierleague.com/api/';IMG='https://resources.premierleague.com/premierleague25/photos/players/110x140/'
TITLE='PREMIER LEAGUE 26/27';BIG='TOP SCORERS'   # one step per matchweek; weeks where none of the five scored are skipped
BADGE={'Man City':'mancity','Aston Villa':'astonvilla','Leeds':'leeds','Newcastle':'newcastle'}   # add a club here when it gets a scorer
SHORT={'Alysson Edward Franco da Rocha dos Santos':'ALYSSON'}
def get(u,f):subprocess.run(['curl','-fsS','-m','40','-A','KitLookup/1.0','-o',f,u],check=True)
def top(d,n=5):
    b=json.load(open(f'{d}/b.json'));e=sorted(b['elements'],key=lambda p:-p['goals_scored']);assert e[n-1]['goals_scored']>e[n]['goals_scored'],'tie for last place'
    return e[:n],{t['id']:t['name'] for t in b['teams']}
def fetch(d):
    os.makedirs(d,exist_ok=True);get(API+'bootstrap-static/',f'{d}/b.json')
    for p in top(d)[0]:get(API+f"element-summary/{p['id']}/",f"{d}/e{p['id']}.json");get(IMG+f"{p['code']}.png",f"{d}/{p['code']}.png")
def data(d,out):
    from PIL import Image
    COL=json.load(open(HERE+'/colours.json'));P,T=top(d);P=[P[i] for i in (3,2,4,1,0)] ;days={};players=[]        # neutral start order: the leader starts at the bottom
    for i,p in enumerate(P):
        n=0
        for m in json.load(open(f"{d}/e{p['id']}.json"))['history']:
            if m['goals_scored']:days.setdefault(m['round'],[0]*len(P))[i]+=m['goals_scored'];n+=m['goals_scored']
        assert n==p['goals_scored'],p
        im=Image.open(f"{d}/{p['code']}.png").convert('RGBA');a=im.getchannel('A').point(lambda v:255 if v>128 else 0);top_=a.getbbox()[1]
        row=a.crop((0,top_+38,im.width,top_+40)).getbbox();cx=(row[0]+row[2])/2;s=98;im=im.crop((int(cx-s/2),top_-6,int(cx+s/2),top_-6+s)).resize((456,456),Image.LANCZOS);f=f"{out}/face{p['code']}.png";im.save(f)
        full=p['first_name']+' '+p['second_name'];players.append(dict(name=SHORT.get(full,full).upper(),color=COL[BADGE[T[p['team']]]],badge=f"{HERE}/badges/{BADGE[T[p['team']]]}.png",face=f))
    D=dict(title=TITLE,big=BIG,brand=f'{HERE}/ucl/brand.png',tail=1.2,players=players,dates=[dict(label=f'MW{k}',goals=days[k]) for k in sorted(days)])
    json.dump(D,open(f'{out}/data.json','w'),indent=1,ensure_ascii=False)
def sound(ev,out):
    import numpy as np;from scipy.io import wavfile;from scipy.signal import butter,lfilter
    E=json.load(open(ev));sr=44100;N=int(sr*E['dur']);x=np.zeros(N,np.float32);rs=np.random.RandomState(4)
    def add(t,s,g):
        i=max(0,int(t*sr));j=min(N,i+len(s));x[i:j]+=(s[:j-i]*g).astype(np.float32)
    def tone(f,d):t=np.arange(int(d*sr))/sr;return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(1,t/.004)*np.exp(-t/(d*.3))
    def kick():t=np.arange(int(.12*sr))/sr;return np.sin(2*np.pi*(55*t+3.2*(1-np.exp(-t/.02))))*np.exp(-t/.05)
    def hat(d=.03):t=np.arange(int(d*sr))/sr;b,a=butter(2,7000/(sr/2),'high');return lfilter(b,a,rs.randn(len(t)))*np.exp(-t/.008)
    S=[0,2,4,7,9]
    for t in E['dates']:add(t,kick(),.30);add(t+E['per']/2,hat(),.10)
    mxn=max(h['n'] for h in E['hits'])
    for h in E['hits']:
        k=round((h['n']-1)*min(1,15/max(1,mxn-1)));f=392*2**((S[k%5]+12*(k//5))/12);add(h['t'],tone(f,.28),.20);add(h['t'],kick(),.22)
    b,a=butter(2,[500/(sr/2),4000/(sr/2)],'band')
    for t in E['swaps']:n=int(.32*sr);add(t,lfilter(b,a,rs.randn(n))*np.sin(np.pi*np.arange(n)/n),.12)
    t0=E['dur']-1.2
    for i,f in enumerate((523.25,659.25,783.99,1046.5)):add(t0+i*.07,tone(f,.9),.15)
    F=int(.3*sr);x[-F:]*=np.linspace(1,0,F);m=np.tanh(x*2.2)*.85;wavfile.write(out,sr,(np.stack([m,m],1)*32767).astype(np.int16))
if __name__=='__main__':globals()[sys.argv[1]](*sys.argv[2:])
