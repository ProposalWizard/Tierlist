"""The league table all season, week by week, up to today (Mikey, 28 Dec 2026; format from a Premier League Facebook reel, our look).
pl_table.py fetch <work> | data <work> | sound <events.json> <out.wav>      then tally/render2.mjs with HTML=pltable.html
Source: the official Premier League feed (results + badges). `data` stops if a week is part-played or a game was moved out of its week."""
import json,os,subprocess,sys
HERE=os.path.dirname(os.path.abspath(__file__));API='https://fantasy.premierleague.com/api/';BAD='https://resources.premierleague.com/premierleague25/badges-alt/'
# code: name, line colour (bright enough for the purple; clubs in the same red are spread apart)
C={3:('ARSENAL','#ff3b47'),43:('MAN CITY','#7cc7f2'),36:('BRIGHTON','#2f8dff'),14:('LIVERPOOL','#1fc7a5'),7:('ASTON VILLA','#c2557f'),2:('LEEDS','#ffe14d'),94:('BRENTFORD','#ff7a5c'),8:('CHELSEA','#4a6bff'),88:('HULL CITY','#ff9f1c'),
4:('NEWCASTLE','#ffffff'),6:('SPURS','#c9d4ff'),91:('BOURNEMOUTH','#e0506a'),17:('FOREST','#ff5a5a'),11:('EVERTON','#5b8cff'),56:('SUNDERLAND','#ff8f98'),9:('COVENTRY','#8fdcff'),1:('MAN UNITED','#ff2e2e'),54:('FULHAM','#d8d8de'),31:('PALACE','#b08cff'),40:('IPSWICH','#6fa8ff')}
get=lambda u,f:subprocess.run(['curl','-fsS','-m','60','-A','KitLookup/1.0','-o',f,u],check=True)
def fetch(w):
    os.makedirs(w+'/b',exist_ok=True);get(API+'fixtures/',w+'/fx.json');get(API+'bootstrap-static/',w+'/bs.json')
    for t in json.load(open(w+'/bs.json'))['teams']:get(f"{BAD}{t['code']}.svg",f"{w}/b/{t['code']}.svg")
def data(w):
    T={t['id']:t for t in json.load(open(w+'/bs.json'))['teams']};fx=[f for f in json.load(open(w+'/fx.json')) if f['finished_provisional']]
    weeks=sorted({f['event'] for f in fx});last=''
    S={t:[0,0,0,0] for t in T};pos={t:[] for t in T}
    for k in weeks:
        g=[f for f in fx if f['event']==k];d=sorted(f['kickoff_time'] for f in g);assert len(g)==10,(k,'part played',len(g));assert d[0]>last,(k,'out of date order');last=d[-1]
        for f in g:
            for a,x,y in((f['team_h'],f['team_h_score'],f['team_a_score']),(f['team_a'],f['team_a_score'],f['team_h_score'])):
                s=S[a];s[0]+=1;s[1]+=3*(x>y)+(x==y);s[2]+=x-y;s[3]+=x
        o=sorted(T,key=lambda t:(-S[t][1],-S[t][2],-S[t][3],T[t]['name']))
        for i,t in enumerate(o,1):pos[t].append(i)
    fin=[dict(name=C[T[t]['code']][0],color=C[T[t]['code']][1],badge=f"{w}/b/{T[t]['code']}.svg",pos=pos[t],p=S[t][0],pts=S[t][1],gd=S[t][2],feed=T[t].get('position')) for t in o]
    json.dump(dict(title='PREMIER LEAGUE 26/27',big='EVERY WEEK SO FAR',big2='THE TABLE TODAY',sub=f'AFTER {len(weeks)} GAMES',brand=HERE+'/ucl/brand.png',teams=fin,weeks=len(weeks),per=.95,tail=1.2),open(w+'/data.json','w'),indent=1)
    for i,x in enumerate(fin,1):print(i,x['name'],x['p'],x['gd'],x['pts'],x['pos'],'feed',x['feed'])
def sound(ev,out):
    import numpy as np;from scipy.io import wavfile;from scipy.signal import butter,lfilter
    E=json.load(open(ev));sr=44100;N=int(sr*E['dur']);x=np.zeros(N,np.float32);rs=np.random.RandomState(4)
    def add(t,s,g):i=max(0,int(t*sr));j=min(N,i+len(s));x[i:j]+=(s[:j-i]*g).astype(np.float32)
    def tone(f,d):t=np.arange(int(d*sr))/sr;return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(1,t/.004)*np.exp(-t/(d*.3))
    def kick():t=np.arange(int(.12*sr))/sr;return np.sin(2*np.pi*(55*t+3.2*(1-np.exp(-t/.02))))*np.exp(-t/.05)
    def whoosh(d):n=int(d*sr);b,a=butter(2,[500/(sr/2),4000/(sr/2)],'band');return lfilter(b,a,rs.randn(n))*np.sin(np.pi*np.arange(n)/n)
    S=[0,2,4,7,9];f=lambda k:392*2**((S[k%5]+12*(k//5))/12)
    for i,t in enumerate(E['weeks']):
        add(t,kick(),.30);add(t,tone(f(round(i*11/max(1,len(E['weeks'])-1))),.3),.16)
        if i<len(E['weeks'])-1:add(t+.2,whoosh(.55),.05+.05*min(1,E['moves'][i+1]/70))      # more places swapped = louder
    add(E['fly'],whoosh(.7),.16)
    for i,t in enumerate(E['rows']):add(t,tone(f(i//2)/2,.16),.10);add(t,kick(),.10)
    for i,q in enumerate((523.25,659.25,783.99,1046.5)):add(E['rows'][-1]+.05+i*.07,tone(q,.9),.15)
    F=int(.3*sr);x[-F:]*=np.linspace(1,0,F);m=np.tanh(x*2.2)*.85;wavfile.write(out,sr,(np.stack([m,m],1)*32767).astype(np.int16))
def thumb(w,out):   # 20 badges in A to Z order, so no places are given away
    sys.path.insert(0,HERE);import thumbs
    D=json.load(open(w+'/data.json'));T=sorted(D['teams'],key=lambda t:t['name'])
    f=''.join(f'<div style="position:absolute;left:{118+i%5*172}px;top:{730+i//5*172}px;width:156px;height:156px;border-radius:32px;background:rgba(16,8,62,.6);display:flex;align-items:center;justify-content:center"><img src="file://{t["badge"]}" style="width:116px;height:116px;object-fit:contain"></div>' for i,t in enumerate(T))
    L=lambda t,y,z,c='#fff':f'<div style="position:absolute;top:{y}px;width:100%;text-align:center;font-weight:900;font-size:{z}px;line-height:1;letter-spacing:-3px;color:{c};text-shadow:0 8px 26px rgba(0,0,0,.45)">{t}</div>'
    h=f"""<html><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Inter,Montserrat,Arial;background:radial-gradient(circle at 50% 36%,#5a3fd0,#3a2596 55%,#2a1a78)"><div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 40px,transparent 40px 120px)"></div>
{L('PREMIER LEAGUE',215,100)}{L('THE TABLE',345,150,'#ffd65a')}{L('WEEK BY WEEK',525,112)}{f}{L('WHERE IS YOUR CLUB?',1470,78)}<img src="file://{D['brand']}" style="position:absolute;left:270px;width:540px;top:1690px"></div></body></html>"""
    thumbs.shoot(h,w+'/t.png');subprocess.run(['ffmpeg','-v','error','-y','-i',w+'/t.png','-q:v','2',out],check=True)
# ---- "One matchweek: fixtures, results, new table" (Mikey, 28 Dec 2026): week <work> | sound_week <ev> <out> | thumb_week <work> <jpg>, HTML=plweek.html
def week(w):
    import datetime as dt;from zoneinfo import ZoneInfo
    T={t['id']:t for t in json.load(open(w+'/bs.json'))['teams']};fx=[f for f in json.load(open(w+'/fx.json')) if f['finished_provisional']];wk=max(f['event'] for f in fx)
    S={t:[0,0,0,0] for t in T};order=lambda:sorted(T,key=lambda t:(-S[t][1],-S[t][2],-S[t][3],T[t]['name']))
    def play(f):
        r=[]
        for a,x,y in((f['team_h'],f['team_h_score'],f['team_a_score']),(f['team_a'],f['team_a_score'],f['team_h_score'])):
            s=S[a];g=3*(x>y)+(x==y);s[0]+=1;s[1]+=g;s[2]+=x-y;s[3]+=x;r.append(g)
        return r
    old=[f for f in fx if f['event']<wk];new=sorted((f for f in fx if f['event']==wk),key=lambda f:(f['kickoff_time'],T[f['team_h']]['name']));assert len(new)==10 and len(old)==10*(wk-1),(len(new),len(old))
    for f in old:play(f)
    N=list(T);snap=lambda:dict(order=[N.index(t) for t in order()],s=[S[t][:3] for t in N]);states=[snap()];M=[]
    for f in new:
        k=dt.datetime.fromisoformat(f['kickoff_time'].replace('Z','+00:00')).astimezone(ZoneInfo('Europe/London'));g=play(f);states.append(snap())
        M.append(dict(h=N.index(f['team_h']),a=N.index(f['team_a']),hs=f['team_h_score'],as_=f['team_a_score'],g=g,day=k.strftime('%a').upper(),time=k.strftime('%H:%M')))
    json.dump(dict(title='PREMIER LEAGUE 26/27',week=wk,brand=HERE+'/ucl/brand.png',teams=[dict(name=C[T[t]['code']][0],color=C[T[t]['code']][1],badge=f"{w}/b/{T[t]['code']}.svg") for t in N],matches=M,states=states,step=1.5,tail=1.2),open(w+'/week.json','w'),indent=1)
    for m in M:print(m['day'],m['time'],C[T[N[m['h']]]['code']][0],m['hs'],m['as_'],C[T[N[m['a']]]['code']][0],m['g'])
    a,b=states[0]['order'],states[-1]['order'];print([(C[T[N[t]]['code']][0],a.index(t)+1,b.index(t)+1,states[-1]['s'][t]) for t in b])
def sound_week(ev,out):
    import numpy as np;from scipy.io import wavfile;from scipy.signal import butter,lfilter
    E=json.load(open(ev));sr=44100;N=int(sr*E['dur']);x=np.zeros(N,np.float32);rs=np.random.RandomState(4)
    def add(t,s,g):i=max(0,int(t*sr));j=min(N,i+len(s));x[i:j]+=(s[:j-i]*g).astype(np.float32)
    def tone(f,d):t=np.arange(int(d*sr))/sr;return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(1,t/.004)*np.exp(-t/(d*.3))
    def kick():t=np.arange(int(.12*sr))/sr;return np.sin(2*np.pi*(55*t+3.2*(1-np.exp(-t/.02))))*np.exp(-t/.05)
    def whoosh(d):n=int(d*sr);b,a=butter(2,[500/(sr/2),4000/(sr/2)],'band');return lfilter(b,a,rs.randn(n))*np.sin(np.pi*np.arange(n)/n)
    S=[0,2,4,7,9];f=lambda k:392*2**((S[k%5]+12*(k//5))/12)
    for i,t in enumerate(E['cards']):add(t,tone(f(i)/2,.14),.09);add(t,kick(),.12)
    for i,t in enumerate(E['flips']):add(t-.1,whoosh(.26),.13);add(t+.12,tone(f(i),.25),.15);add(t+.12,kick(),.24)
    add(E['swap'],whoosh(.6),.16)
    for i,(t,mv) in enumerate(zip(E['hits'],E['moves'])):
        add(t,kick(),.28);add(t,tone(f(i),.35),.16);add(t+.05,tone(f(i+2),.3),.10)
        if mv:add(t+.16,whoosh(.45),.06+.02*min(5,mv))
    for i,t in enumerate(E['arrows']):add(t,tone(f(i//2)/2,.12),.08)
    for i,q in enumerate((523.25,659.25,783.99,1046.5)):add(E['dur']-1.2+i*.07,tone(q,.9),.15)
    F=int(.3*sr);x[-F:]*=np.linspace(1,0,F);m=np.tanh(x*2.2)*.85;wavfile.write(out,sr,(np.stack([m,m],1)*32767).astype(np.int16))
def thumb_week(w,out):   # fixtures only, no scores
    sys.path.insert(0,HERE);import thumbs
    D=json.load(open(w+'/week.json'));B=lambda i:f'<img src="file://{D["teams"][i]["badge"]}" style="width:112px;height:112px;object-fit:contain">'
    f=''.join(f'<div style="position:absolute;left:{100+i%2*450}px;top:{725+i//2*148}px;width:430px;height:134px;border-radius:32px;background:rgba(16,8,62,.6);display:flex;align-items:center;justify-content:space-evenly">{B(m["h"])}<span style="color:#ffd65a;font-weight:900;font-size:56px">?</span>{B(m["a"])}</div>' for i,m in enumerate(D['matches']))
    L=lambda t,y,z,c='#fff':f'<div style="position:absolute;top:{y}px;width:100%;text-align:center;font-weight:900;font-size:{z}px;line-height:1;letter-spacing:-3px;color:{c};text-shadow:0 8px 26px rgba(0,0,0,.45)">{t}</div>'
    h=f"""<html><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Inter,Montserrat,Arial;background:radial-gradient(circle at 50% 36%,#5a3fd0,#3a2596 55%,#2a1a78)"><div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 40px,transparent 40px 120px)"></div>
{L('PREMIER LEAGUE',215,100)}{L('MATCHWEEK '+str(D['week']),356,110,'#ffd65a')}{L('EVERY RESULT',515,112)}{f}{L('WHO MOVED UP?',1500,84)}<img src="file://{D['brand']}" style="position:absolute;left:270px;width:540px;top:1690px"></div></body></html>"""
    thumbs.shoot(h,w+'/t.png');subprocess.run(['ffmpeg','-v','error','-y','-i',w+'/t.png','-q:v','2',out],check=True)
if __name__=='__main__':globals()[sys.argv[1]](*sys.argv[2:])
