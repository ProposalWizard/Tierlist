"""Matchweek simulator: ten games on one 90-minute clock (Mikey, 29 Dec 2026; format from a TikTok, our look and sound).
matchweek.py new <week> <list.txt>      write a blank list with that week's real fixtures (official Premier League feed)
matchweek.py data <list.txt> <work>     read the list, check it, fill in anything left out -> <work>/data.json
matchweek.py sound <work> <out.wav>     our own crowd, whistles and goal cheers, timed to data.json
The list (see README.md): "Home 2-1 Away", then optional "Team: goal 23, pen 40, og 61, yellow 55, red 90+2, sub 70" lines."""
import json,os,re,sys,random,subprocess
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../../../..');sys.path.insert(0,HERE+'/..')
from pl_table import C,API,BAD,get
SHOW={6:'TOTTENHAM'}
ALIAS={'tottenham':6,'spurs':6,'hull':88,'hull city':88,'forest':17,'nottingham forest':17,"nott'm forest":17,'palace':31,'crystal palace':31,'villa':7,'aston villa':7,'man utd':1,'manchester united':1,'man united':1,'united':1,'manchester city':43,'man city':43,'city':43,'leeds united':2,'newcastle united':4,'ipswich town':40,'wolves':39,'coventry city':9,'afc bournemouth':91}
for k,(n,_) in C.items():ALIAS.setdefault(n.lower(),k)
KIND={'goal':'goal','pen':'pen','penalty':'pen','og':'og','own goal':'og','yellow':'yellow','red':'red','sub':'sub'};SCORE={'goal','pen','og'}
T0,RATE,HT,END=.5,2.13,2.0,3.2      # clock start (s), match minutes per second, half-time (s), after the whistle (s)
def club(s):
    s=s.strip().lower()
    if s not in ALIAS:raise SystemExit(f'I do not know the club "{s}". Known: '+', '.join(sorted(ALIAS)))
    return ALIAS[s]
def new(week,out):
    import datetime as dt;from zoneinfo import ZoneInfo
    w='/tmp/mwfeed';os.makedirs(w,exist_ok=True);get(API+'fixtures/',w+'/fx.json');get(API+'bootstrap-static/',w+'/bs.json')
    T={t['id']:t['code'] for t in json.load(open(w+'/bs.json'))['teams']};F=sorted((f for f in json.load(open(w+'/fx.json')) if f['event']==int(week)),key=lambda f:(f['kickoff_time'],f['id']))
    D=[dt.datetime.fromisoformat(f['kickoff_time'].replace('Z','+00:00')).astimezone(ZoneInfo('Europe/London')) for f in F];a,b=D[0],D[-1]
    ds=a.strftime('%-d %b').upper() if a.date()==b.date() else (f"{a.day} - {b.strftime('%-d %b').upper()}" if a.month==b.month else f"{a.strftime('%-d %b').upper()} - {b.strftime('%-d %b').upper()}")
    if os.path.exists(out):raise SystemExit(out+' exists already')
    open(out,'w').write(f'Matchweek {week}\nDates {ds}\n\n'+'\n'.join(f"{C[T[f['team_h']]][0].title()} ?-? {C[T[f['team_a']]][0].title()}" for f in F)+'\n');print(open(out).read())
def data(lst,w):
    D=dict(week='',dates='',theme='',title='SCORE PREDICTIONS');M=[]
    for ln in open(lst,encoding='utf8'):
        s=ln.split('#')[0].strip()
        if not s:continue
        h=re.match(r'(matchweek|dates|theme|title)\s+(.+)$',s,re.I);g=re.match(r'(.+?)\s+(\d+)\s*-\s*(\d+)\s+(.+)$',s);e=re.match(r'([^:]+):\s*(.*)$',s)
        if h:D[{'matchweek':'week'}.get(h[1].lower(),h[1].lower())]=h[2]
        elif g:M.append(dict(h=club(g[1]),a=club(g[4]),hs=int(g[2]),as_=int(g[3]),ev=[],made=[]))
        elif e:
            c=club(e[1]);m=M[-1]
            if c not in(m['h'],m['a']):raise SystemExit(f'{e[1]} is not in the game above that line')
            for it in filter(None,(x.strip().lower() for x in e[2].split(','))):
                q=re.match(r"([a-z ]+?)\s*(\d+)(?:\+(\d+))?'?$",it)
                if not q or q[1] not in KIND:raise SystemExit(f'I cannot read "{it}" ({s})')
                n,p=int(q[2]),int(q[3] or 0)
                if not 1<=n<=90 or(p and n not in(45,90)):raise SystemExit(f'"{it}" is not a minute of the match')
                m['ev'].append(dict(k=KIND[q[1]],side=0 if c==m['h'] else 1,n=n,p=p))
        else:raise SystemExit('I cannot read this line: '+s)
    used=[c for m in M for c in(m['h'],m['a'])];assert len(set(used))==len(used),'a club is in two games'
    a1=max([2]+[e['p'] for m in M for e in m['ev'] if e['n']==45]);a2=max([4]+[e['p']+2 for m in M for e in m['ev'] if e['n']==90]);L=90+a1+a2
    U=lambda e:(e['n']-.5 if e['n']<=45 and not e['p'] else 45+e['p']-.5 if e['n']==45 else a1+e['n']-.5 if not e['p'] else 90+a1+e['p']-.5)
    goalsU=[U(e) for m in M for e in m['ev'] if e['k'] in SCORE]
    for i,m in enumerate(M):
        r=random.Random(f"{D['week']}-{m['h']}-{m['a']}-{m['hs']}{m['as_']}");given=bool([e for e in m['ev'] if e['k'] not in SCORE])
        for sd,n in((0,m['hs']),(1,m['as_'])):
            have=len([e for e in m['ev'] if e['side']==sd and e['k'] in SCORE])
            if have>n:raise SystemExit(f"{C[m[('h','a')[sd]]][0]}: {have} goals listed but the score says {n}")
            for _ in range(n-have):
                best=None
                for _ in range(60):      # a free minute, away from this game's other goals and not on top of lots of others
                    x=dict(k='goal',side=sd,n=r.choice(range(3,91)),p=0,made=1);u=U(x);c=min([99]+[abs(u-U(e)) for e in m['ev'] if e['k'] in SCORE]);k=sum(abs(u-g)<2 for g in goalsU);s=(c<4)*10+k
                    if best is None or s<best[0]:best=(s,x)
                m['ev'].append(best[1]);goalsU.append(U(best[1]))
        if not given:
            for sd in(0,1):
                for _ in range(r.choice([0,1,1,2,2,3])):m['ev'].append(dict(k='yellow',side=sd,n=r.randint(12,89),p=0,made=1))
                for _ in range(r.choice([1,2,2])):m['ev'].append(dict(k='sub',side=sd,n=r.randint(58,85),p=0,made=1))
        for e in m['ev']:e['u']=U(e)
        m['ev'].sort(key=lambda e:e['u']);N=2*L+1;v=0;b=max(-.4,min(.4,(m['hs']-m['as_'])*.11));mom=[];red=[e for e in m['ev'] if e['k']=='red']
        for j in range(N):      # who is on top: wanders, leans to the better side, builds up to every goal and drops after it
            bb=b+sum(.35*(1 if e['side'] else -1) for e in red if e['u']<j/2);v=.9*v+r.gauss(0,.2)+.1*bb;x=max(-.72,min(.72,v))*(.84+.16*r.random())
            for e in m['ev']:
                if e['k'] in SCORE:
                    d=e['u']-j/2;s=-1 if e['side'] else 1
                    if 0<=d<=5:q=(1-d/5)**1.3;x=x*(1-q)+s*q*(.92 if d==0 else .8+.1*r.random())
                    elif -1.5<d<0:x*=.25;v=-s*.2
            mom.append(round(x,3))
        m['mom']=mom
    if len(M)!=10:print('NOTE: ten games expected, got',len(M))
    os.makedirs(w+'/b',exist_ok=True)
    for c in used:
        if not os.path.exists(f'{w}/b/{c}.svg'):get(f'{BAD}{c}.svg',f'{w}/b/{c}.svg')
    club_=lambda c:dict(name=SHOW.get(c,C[c][0]),color=C[c][1],badge=f'{w}/b/{c}.svg')
    out=dict(D,xmas=D['theme'].lower()=='xmas',brand=HERE+'/../ucl/brand.png',a1=a1,a2=a2,L=L,T0=T0,rate=RATE,ht=HT,end=END,matches=[dict(m,h=club_(m['h']),a=club_(m['a'])) for m in M]);json.dump(out,open(w+'/data.json','w'))
    lab=lambda e:f"{e['n']}{'+'+str(e['p']) if e['p'] else ''}'"
    for m in out['matches']:
        print(f"{m['h']['name']} {m['hs']}-{m['as_']} {m['a']['name']}")
        for sd in(0,1):print('    ',m['ha'[sd]]['name'],', '.join(f"{e['k']} {lab(e)}{' (made up)' if e.get('made') else ''}" for e in m['ev'] if e['side']==sd))
def tm(D,u):return D['T0']+u/D['rate']+(D['ht'] if u>45+D['a1'] else 0)
def sound(w,out):
    import numpy as np;from scipy.io import wavfile
    D=json.load(open(w+'/data.json'));sr=44100;S=ROOT+'/public/sfx/';ft=tm(D,D['L']);dur=ft+.4+D['end'];N=int(sr*dur);x=np.zeros((N,2),np.float32)
    def ld(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',S+f,'-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
    nz=lambda s,db:s*(10**(db/20)/max(1e-6,np.sqrt((s**2).mean())))
    def add(t,s,g=1.,mx=9):s=s[:int(mx*sr)].copy();f=min(len(s),int(.5*sr));s[-f:]*=np.linspace(1,0,f)[:,None] if mx<9 else 1;i=max(0,int(t*sr));j=min(N,i+len(s));x[i:j]+=s[:j-i]*g
    bed=nz(ld('match-crowd.mp3'),-24);f=int(.6*sr);p=0
    while p<N:      # crowd bed, cross-faded loop
        s=bed.copy();s[:f]*=np.linspace(0,1,f)[:,None];s[-f:]*=np.linspace(1,0,f)[:,None];add(p/sr,s);p+=len(bed)-f
    ch=nz(ld('crowd-cheer-stadium.mp3'),-17);net=nz(ld('goal-net.mp3'),-20);gr=nz(ld('crowd-groan.mp3'),-20);last=-9
    for t,k in sorted((tm(D,e['u']),e['k']) for m in D['matches'] for e in m['ev']):
        if k in SCORE:add(t,net);add(t-.05,ch,1 if t-last>1.2 else .45,2.8);last=t
        elif k=='red':add(t,gr,1,2)
    ks,kh,kf=(nz(ld(f'whistle-{q}.mp3'),-15) for q in('start','half','full'));add(D['T0'],ks);add(tm(D,45+D['a1']),kh);add(tm(D,45+D['a1'])+D['ht']-.05,ks);add(ft+.1,kf)
    x[-int(.35*sr):]*=np.linspace(1,0,int(.35*sr))[:,None];wavfile.write(w+'/raw.wav',sr,(np.tanh(x*1.4)*.8*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',w+'/raw.wav','-af','loudnorm=I=-15:TP=-1.5:LRA=14','-ar','44100',out],check=True);print('sound',round(dur,2))
if __name__=='__main__':globals()[sys.argv[1]](*sys.argv[2:])
