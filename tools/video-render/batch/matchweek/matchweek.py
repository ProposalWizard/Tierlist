"""Matchweek simulator: ten games on one 90-minute clock (Mikey, 29 Dec 2026; perfected type 31 Dec 2026). Read README.md first.
matchweek.py new [week] [list.txt]      that week's real fixtures as a blank list (no week = the next one to start); prints them and the deadline
matchweek.py world <list.txt> "Espanyol v Barcelona" ...   big games around the world: finds who is home, the days and times, writes the blank list in that order
matchweek.py data <list.txt> <work>     read the list, simulate every "?-?", fill in anything left out -> <work>/data.json
matchweek.py sound <work> <out.wav>     our own crowd, whistles and goal cheers, timed to data.json
matchweek.py ship <list.txt> <work>     board preview, card, Cloudflare, board page
The list: "Home 2-1 Away" (or ?-?), then optional "Team: goal 23, goal 1-5, pen 40, og 61, yellow 55, red ?, sub 70" lines. A range or ? = anywhere in there."""
import json,os,re,sys,random,subprocess
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../../../..');sys.path.insert(0,HERE+'/..')
from pl_table import C,API,BAD,get
from world import W,games,badge
C=dict(C,**{k:v[:2] for k,v in W.items()})
SHOW={6:'TOTTENHAM'}
ALIAS={'tottenham':6,'spurs':6,'hull':88,'hull city':88,'forest':17,'nottingham forest':17,"nott'm forest":17,'palace':31,'crystal palace':31,'villa':7,'aston villa':7,'man utd':1,'manchester united':1,'man united':1,'united':1,'manchester city':43,'man city':43,'city':43,'leeds united':2,'newcastle united':4,'ipswich town':40,'wolves':39,'coventry city':9,'afc bournemouth':91}
for k,(n,_) in C.items():ALIAS.setdefault(n.lower(),k)
for k,v in W.items():
    for n in v[3]:ALIAS.setdefault(n,k)
KIND={'goal':'goal','pen':'pen','penalty':'pen','og':'og','own goal':'og','yellow':'yellow','red':'red','sub':'sub'};SCORE={'goal','pen','og'}
T0,RATE,HT,END=.5,2.13,2.0,3.2      # clock start (s), match minutes per second, half-time (s), after the whistle (s)
def club(s):
    s=s.strip().lower()
    if s not in ALIAS:raise SystemExit(f'I do not know the club "{s}". Known: '+', '.join(sorted(ALIAS)))
    return ALIAS[s]
def feed():
    w='/tmp/mwfeed';os.makedirs(w,exist_ok=True);get(API+'fixtures/',w+'/fx.json');get(API+'bootstrap-static/',w+'/bs.json')
    return {t['id']:t['code'] for t in json.load(open(w+'/bs.json'))['teams']},json.load(open(w+'/fx.json'))
def new(week=None,out=None):
    import datetime as dt;from zoneinfo import ZoneInfo
    T,A=feed();begun={f['event'] for f in A if f['started']}
    if week is None:week=min(f['event'] for f in A if f['event'] and f['event'] not in begun)
    week=int(week);F=sorted((f for f in A if f['event']==week),key=lambda f:(f['kickoff_time'] or '9',f['id']));out=out or f'{HERE}/lists/mw{week}.txt'
    if not F:raise SystemExit(f'STOP: there is no matchweek {week}')
    if week in begun:print(f'NOTE: matchweek {week} has already started, so these would not be predictions any more. Tell Mikey.')
    no=[f for f in F if not f['kickoff_time']];K=[dt.datetime.fromisoformat(f['kickoff_time'].replace('Z','+00:00')).astimezone(ZoneInfo('Europe/London')) for f in F if f['kickoff_time']];a,b=K[0],K[-1]
    ds=a.strftime('%-d %b').upper() if a.date()==b.date() else (f"{a.day} - {b.strftime('%-d %b').upper()}" if a.month==b.month else f"{a.strftime('%-d %b').upper()} - {b.strftime('%-d %b').upper()}")
    n=lambda t:C[T[t]][0].title()
    if len(F)!=10:print(f'NOTE: {len(F)} games this week, not ten (games were moved). The video holds ten at most: ask Mikey which to leave out if there are more.')
    if os.path.exists(out):print('NOTE: there is already a list, left as it is:',out)
    else:open(out,'w').write(f'Matchweek {week}\nDates {ds}\n\n'+'\n'.join(f"{n(f['team_h'])} ?-? {n(f['team_a'])}" for f in F)+'\n')
    for f,k in zip(F,K):print(k.strftime('%a %-d %b %H:%M'),n(f['team_h']),'v',n(f['team_a']))
    print('Post before',a.strftime('%A %-d %B, %H:%M'),'UK time\nList:',out)
def world(out,*pairs):
    import datetime as dt;from zoneinfo import ZoneInfo
    now=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M');R=[];P=lambda t:dt.datetime.fromisoformat(t.replace('Z','+00:00')).astimezone(ZoneInfo('Europe/London'))
    for q in pairs:
        a,b=(club(x) for x in re.split(r'\s+vs?\s+',q,flags=re.I))
        if isinstance(a,int)!=isinstance(b,int):raise SystemExit(f'"{q}": those two are not in one league, look it up by hand')
        if isinstance(a,int):T,A=feed();G=[(f['kickoff_time'] or '9',T[f['team_h']],T[f['team_a']]) for f in A]
        else:G=[g[:3] for g in games(W[a][2])]
        g=sorted(g for g in G if {g[1],g[2]}=={a,b} and now<g[0]<'9')
        if not g:raise SystemExit(f'"{q}": no game left this season')
        R.append(g[0])
    K=sorted(P(g[0]) for g in R);a,b=K[0],K[-1];n=lambda c:C[c][0].title() if c!='f9847' else 'PSG'
    if (b-a).days>4:print('NOTE: these games are more than five days apart. Tell Mikey.')
    ds=a.strftime('%-d %b').upper() if a.date()==b.date() else (f"{a.day} - {b.strftime('%-d %b').upper()}" if a.month==b.month else f"{a.strftime('%-d %b').upper()} - {b.strftime('%-d %b').upper()}")
    if os.path.exists(out):print('NOTE: there is already a list, left as it is:',out)
    else:open(out,'w').write(f"Matchweek world-{a.strftime('%Y-%m-%d')}\nLeague WORLD FOOTBALL\nWeek BIG GAMES\nDates {ds}\n\n"+'\n'.join(f'{n(g[1])} ?-? {n(g[2])}' for g in R)+'\n')
    for g in R:print(P(g[0]).strftime('%a %-d %b %H:%M'),n(g[1]),'v',n(g[2]))
    print('Post before',a.strftime('%A %-d %B, %H:%M'),'UK time\nList:',out)
def simulate(M,week):      # every ?-? gets a score from this season's results: goals for and against, newer games count more, home edge; a likely score, not always the same one
    import math
    po=lambda l,k:math.exp(-l)*l**k/math.factorial(k);todo=[];Z={}
    def league(lg):      # each league by its own results only
        if lg not in Z:
            if lg=='pl':T,A=feed();P=[(T[f['team_h']],T[f['team_a']],f['team_h_score'],f['team_a_score']) for f in sorted((f for f in A if f['finished_provisional']),key=lambda f:f['kickoff_time'])];cl=list(T.values())
            else:P=[(h,a,*z) for _,h,a,z in games(lg) if z];cl={c for g in games(lg) for c in g[1:3]}
            S={c:[1.5*4,1.5*4,4] for c in cl};hg=ag=n=0
            for i,(h,a,x,y) in enumerate(P):
                q=.985**((len(P)-1-i)/len(S)*4)
                for c,u,v in((h,x,y),(a,y,x)):S[c][0]+=q*u;S[c][1]+=q*v;S[c][2]+=q
                hg+=x;ag+=y;n+=1
            Z[lg]=S,((hg+ag)/2/n if n>=20 else 1.45),((hg/max(1,ag))**.5 if n>=20 else 1.1)
        return Z[lg]
    for g in M:
        if g['hs'] is not None:continue
        S,m,e=league('pl' if isinstance(g['h'],int) else W[g['h']][2]);(fa,ga,na),(fb,gb,nb)=S[g['h']],S[g['a']];lh=fa/na*gb/nb/m*e;la=fb/nb*ga/na/m/e;G={(x,y):po(lh,x)*po(la,y) for x in range(7) for y in range(7)}
        # whatever Mikey did say about goals must fit
        for sd in(0,1):
            k=len([v for v in g['ev'] if v['side']==sd and v['k'] in SCORE]);G={s_:v for s_,v in G.items() if s_[sd]>=k}
        t=sum(G.values());G={k:v/t for k,v in G.items()};res=lambda k:(k[0]>k[1])-(k[0]<k[1]);O={o:sum(v for k,v in G.items() if res(k)==o) for o in(1,0,-1)}
        top=max(G.values());K={k:v for k,v in G.items() if v>=.22*top and (O[res(k)]>=.2 or O[res(k)]==max(O.values()))};todo.append((g,K,O,sum(v*(k[0]+k[1]) for k,v in G.items())))
    if not todo:return
    # the whole week has to look like a real week: about the expected home wins, draws and goals, or it is drawn again
    want=[sum(x[2][1] for x in todo),sum(x[2][0] for x in todo),sum(x[3] for x in todo)];r=random.Random(f'sim-{week}');best=None
    for _ in range(400):
        d=[r.choices(list(K),list(K.values()))[0] for _,K,_,_ in todo];got=[sum(a>b for a,b in d),sum(a==b for a,b in d),sum(a+b for a,b in d)];miss=abs(got[0]-want[0])/1.5+abs(got[1]-want[1])/1.5+abs(got[2]-want[2])/4
        if best is None or miss<best[0]:best=(miss,d)
        if miss<=1.5:break
    for (g,*_),(x,y) in zip(todo,best[1]):g['hs'],g['as_'],g['sim']=x,y,1
def spread(M,U,sec,week):      # goals without a fixed minute: one about every second over the whole video, never two at once, never close together in one game
    free=[(m,e) for m in M for e in m['ev'] if e['k'] in SCORE and e.get('w')]
    if not free:return
    r=random.Random(f'spread-{week}')
    for m,e in free:e['n']=r.randint(*e['w'])
    al=[(m,e) for m in M for e in m['ev'] if e['k'] in SCORE];end=sec(U(dict(n=90,p=0)));ideal=end/(len(al)+1)
    def cost():
        t=sorted([(0.,None)]+[(sec(U(e)),id(m)) for m,e in al]+[(end+ideal/2,None)]);c=sum((b[0]-a[0]-ideal)**2+(60*(.95-b[0]+a[0]) if b[0]-a[0]<.95 else 0) for a,b in zip(t,t[1:]))
        for m in {id(m):m for m,_ in al}.values():
            g=sorted(U(e) for e in m['ev'] if e['k'] in SCORE);c+=sum(4*(9-(b-a)) for a,b in zip(g,g[1:]) if b-a<9)
        return c
    c=cost();N=min(9000,1500*len(free))
    for i in range(N):
        m,e=r.choice(free);o=e['n'];z=r.random();lo,hi=e['w'];e['n']=r.randint(lo,hi) if z<.5 else max(lo,min(hi,o+r.choice([-3,-2,-1,1,2,3])));k=cost()
        if k<=c or r.random()<2.718281828**((c-k)/max(1e-6,6*(1-i/N)**2)):c=k
        else:e['n']=o
def data(lst,w):
    D=dict(week='',dates='',theme='',year='',league='PREMIER LEAGUE',weekline='',title='SCORE PREDICTIONS');M=[]
    for ln in open(lst,encoding='utf8'):
        s=ln.split('#')[0].strip()
        if not s:continue
        h=re.match(r'(matchweek|week|league|dates|theme|year|title)\s+(.+)$',s,re.I);g=re.match(r'(.+?)\s+(\d+|\?)\s*-\s*(\d+|\?)\s+(.+)$',s);e=re.match(r'([^:]+):\s*(.*)$',s)
        if h:D[{'matchweek':'week','week':'weekline'}.get(h[1].lower(),h[1].lower())]=h[2]
        elif g:M.append(dict(h=club(g[1]),a=club(g[4]),hs=None if '?' in g[2]+g[3] else int(g[2]),as_=None if '?' in g[2]+g[3] else int(g[3]),ev=[],made=[]))
        elif e:
            c=club(e[1]);m=M[-1]
            if c not in(m['h'],m['a']):raise SystemExit(f'{e[1]} is not in the game above that line')
            for it in filter(None,(x.strip().lower() for x in e[2].split(','))):
                z=re.match(r"([a-z ]+?)\s*(?:(\d+)\s*-\s*(\d+)|\?)$",it)
                if z and z[1] in KIND:      # a stretch of the game, or ? for any time
                    lo,hi=(int(z[2]),int(z[3])) if z[2] else (3,90) if KIND[z[1]] in SCORE else (20,88)
                    if not 1<=lo<=hi<=90:raise SystemExit(f'"{it}" is not a stretch of the match')
                    m['ev'].append(dict(k=KIND[z[1]],side=0 if c==m['h'] else 1,n=random.Random(s+it).randint(lo,hi),p=0,w=[lo,hi]));continue
                q=re.match(r"([a-z ]+?)\s*(\d+)(?:\+(\d+))?'?$",it)
                if not q or q[1] not in KIND:raise SystemExit(f'I cannot read "{it}" ({s})')
                n,p=int(q[2]),int(q[3] or 0)
                if not 1<=n<=90 or(p and n not in(45,90)):raise SystemExit(f'"{it}" is not a minute of the match')
                m['ev'].append(dict(k=KIND[q[1]],side=0 if c==m['h'] else 1,n=n,p=p))
        else:raise SystemExit('I cannot read this line: '+s)
    used=[c for m in M for c in(m['h'],m['a'])];assert len(set(used))==len(used),'a club is in two games'
    if len(M)>10:raise SystemExit(f'STOP: {len(M)} games, the video holds ten')
    if any(m['hs'] is None for m in M):simulate(M,D['week'])
    for m in M:
        for sd,n in((0,m['hs']),(1,m['as_'])):
            have=len([e for e in m['ev'] if e['side']==sd and e['k'] in SCORE])
            if have>n:raise SystemExit(f"{C[m[('h','a')[sd]]][0]}: {have} goals listed but the score says {n}")
            m['ev']+=[dict(k='goal',side=sd,n=45,p=0,made=1,w=[3,90]) for _ in range(n-have)]
    a1=max([2]+[e['p'] for m in M for e in m['ev'] if e['n']==45]);a2=max([4]+[e['p']+2 for m in M for e in m['ev'] if e['n']==90]);L=90+a1+a2
    U=lambda e:(e['n']-.5 if e['n']<=45 and not e['p'] else 45+e['p']-.5 if e['n']==45 else a1+e['n']-.5 if not e['p'] else 90+a1+e['p']-.5)
    spread(M,U,lambda u:tm(dict(T0=T0,rate=RATE,ht=HT,a1=a1),u),D['week'])
    for i,m in enumerate(M):
        r=random.Random(f"{D['week']}-{m['h']}-{m['a']}-{m['hs']}{m['as_']}");given=bool([e for e in m['ev'] if e['k'] not in SCORE])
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
        if isinstance(c,str):
            if not os.path.exists(f'{w}/b/{c}.png'):badge(c,f'{w}/b/{c}.png')
        elif not os.path.exists(f'{w}/b/{c}.svg'):get(f'{BAD}{c}.svg',f'{w}/b/{c}.svg')
    club_=lambda c:dict(name=SHOW.get(c,C[c][0]),color=C[c][1],badge=f"{w}/b/{c}.{'png' if isinstance(c,str) else 'svg'}")
    th=D['theme'].lower()
    if th not in('','xmas','newyear'):raise SystemExit(f'I do not know the theme "{th}". Known: xmas, newyear')
    D['weekline']=D['weekline'] or f"MATCHWEEK {D['week']}";out=dict(D,xmas=th=='xmas',ny=th=='newyear',brand=HERE+'/../ucl/brand.png',a1=a1,a2=a2,L=L,T0=T0,rate=RATE,ht=HT,end=END,matches=[dict(m,h=club_(m['h']),a=club_(m['a'])) for m in M]);json.dump(out,open(w+'/data.json','w'))
    lab=lambda e:f"{e['n']}{'+'+str(e['p']) if e['p'] else ''}'"
    for m in out['matches']:
        print(f"{m['h']['name']} {m['hs']}-{m['as_']} {m['a']['name']}{'   (simulated)' if m.get('sim') else ''}")
        for sd in(0,1):print('    ',m['ha'[sd]]['name'],', '.join(f"{e['k']} {lab(e)}{' (made up)' if e.get('made') else ''}" for e in m['ev'] if e['side']==sd))
def tm(D,u):return D['T0']+u/D['rate']+(D['ht'] if u>45+D['a1'] else 0)
def sheet(w):      # stills to look at: start, first goals, half time, late on, the last goal, full time; and the goal spacing
    D=json.load(open(w+'/data.json'));g=sorted(tm(D,e['u']) for m in D['matches'] for e in m['ev'] if e['k'] in SCORE);ft=tm(D,D['L']);h=tm(D,45+D['a1']);d=[b-a for a,b in zip(g,g[1:])] or [0]
    print(f'{len(g)} goals; closest two {min(d):.1f} s apart, longest wait {max(d):.1f} s (half time is in one of them)');pick=[g[int(k*(len(g)-1)/6)]+.4 for k in range(7)] if g else [5,10,15,20,30,35,40]
    t=sorted({int(x*30) for x in[.45,1.6]+pick+[h+1,ft+1,ft+D['end']]});subprocess.run(['ffmpeg','-v','error','-y','-i',w+'/video.mp4','-vf','select='+'+'.join(f'eq(n\\,{x})' for x in t)+',scale=400:-1,crop=400:640:0:40,tile=6x2','-fps_mode','passthrough','-frames:v','1',w+'/sheet.jpg'],check=True)
def ship(lst,w):
    sys.path.insert(0,HERE+'/../matchresults');from matchresults import put
    D=json.load(open(w+'/data.json'));s=[m for m in D['matches'] if m.get('sim')];who='simulated scores' if len(s)==len(D['matches']) else "Mikey's scores" if not s else "Mikey's scores and simulated ones"
    put(f"b-mwsim{D['week']}",f"{'World big games, '+D['dates'].title() if D['week'].startswith('world') else 'Matchweek '+D['week']} score predictions, ten games at once ({who})",'Matchweek simulator',os.path.abspath(w+'/video.mp4'),os.path.abspath(w+'/thumb.jpg'),os.path.abspath(w))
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
    if D.get('ny'):      # quiet fireworks made here: a few at kick-off, a show after full time
        rs=np.random.RandomState(7)
        def boom(g):
            t=np.arange(int(1.1*sr))/sr;b=np.sin(2*np.pi*(48*t+2.2*(1-np.exp(-t/.03))))*np.exp(-t/.13);c=rs.randn(len(t))*(rs.rand(len(t))>.985)*np.exp(-((t-.45)/.22)**2)*1.6;y=(b+.25*rs.randn(len(t))*np.exp(-t/.05)+c)*g;return np.stack([y,y],1).astype(np.float32)
        for t in(.1,.75,1.4,*[ft+.5+i*.33 for i in range(8)]):add(t,boom(.10+.05*rs.rand()))
    ks,kh,kf=(nz(ld(f'whistle-{q}.mp3'),-15) for q in('start','half','full'));add(D['T0'],ks);add(tm(D,45+D['a1']),kh);add(tm(D,45+D['a1'])+D['ht']-.05,ks);add(ft+.1,kf)
    x[-int(.35*sr):]*=np.linspace(1,0,int(.35*sr))[:,None];wavfile.write(w+'/raw.wav',sr,(np.tanh(x*1.4)*.8*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',w+'/raw.wav','-af','loudnorm=I=-15:TP=-1.5:LRA=14','-ar','44100',out],check=True);print('sound',round(dur,2))
if __name__=='__main__':globals()[sys.argv[1]](*sys.argv[2:])
