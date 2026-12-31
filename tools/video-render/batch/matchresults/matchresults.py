"""Matchweek: fixtures -> results -> new table (Mikey, 31 Dec 2026: "a perfected type"). Read README.md first.
matchresults.py data <work> [week]   fetch both sources, check them against each other, write <work>/week.json (no week given = the newest finished one)
matchresults.py ship <work>          board preview, card, thumbnail sheet, Cloudflare, board page; prints what is left to do by hand
Stops with "STOP: ..." in plain words when something is wrong. Never work round a STOP: tell Mikey."""
import datetime as dt,hashlib,json,os,re,subprocess,sys,time
from zoneinfo import ZoneInfo
HERE=os.path.dirname(os.path.abspath(__file__));BATCH=os.path.dirname(HERE);VR=os.path.dirname(BATCH);sys.path.insert(0,BATCH)
import pl_table as P
FM='https://www.fotmob.com/leagues/47/table/premier-league'      # public page only; robots.txt refuses /api
ALIAS={'MAN CITY':'manchestercity','MAN UNITED':'manchesterunited','SPURS':'tottenhamhotspur','FOREST':'nottinghamforest','PALACE':'crystalpalace','HULL CITY':'hullcity','LEEDS':'leedsunited','NEWCASTLE':'newcastleunited','BRIGHTON':'brightonhovealbion','BOURNEMOUTH':'afcbournemouth','COVENTRY':'coventrycity','IPSWICH':'ipswichtown'}
norm=lambda s:re.sub('[^a-z]','',s.lower().replace('&',''))
def stop(m):sys.exit('STOP: '+m)
def fetch(w):
    os.makedirs(w+'/b',exist_ok=True);P.get(P.API+'fixtures/',w+'/fx.json');P.get(P.API+'bootstrap-static/',w+'/bs.json');P.get(FM,w+'/fm.html')
    m=re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',open(w+'/fm.html',encoding='utf8').read(),re.S)
    if not m:stop('the FotMob page has changed, so there is no second check. Look at the page by hand.')
    d=json.loads(m[1])['props']['pageProps'];json.dump(dict(table=d['table'][0]['data']['table']['all'],matches=d['fixtures']['allMatches']),open(w+'/fm.json','w'));os.remove(w+'/fm.html')
    for t in json.load(open(w+'/bs.json'))['teams']:
        f=f"{w}/b/{t['code']}.svg"
        if not os.path.exists(f):P.get(f"{P.BAD}{t['code']}.svg",f);time.sleep(.2)
def build(fx,teams,fm,week=None):
    """official fixtures + teams, FotMob table + matches -> (video data, notes). Pure: tests/test_matchresults.py runs it on made-up trouble."""
    T={t['id']:t for t in teams};new=[t['name'] for t in teams if t['code'] not in P.C]
    if new:stop('no short name and line colour yet for '+', '.join(new)+'. Add them to C in pl_table.py.')
    nm=lambda t:P.C[T[t]['code']][0];at=lambda f:f['kickoff_time'];notes=[]
    ids={norm(r['name']):r['id'] for r in fm['table']};F={}
    for t in T:
        k=ids.get(ALIAS.get(nm(t),norm(nm(t)))) or ids.get(norm(nm(t)))
        if not k:stop(f'{nm(t)} was not found on FotMob. Add its full name to ALIAS.')
        F[t]=str(k)
    done=[f for f in fx if f['finished_provisional']];left={f['event'] for f in fx if f['event'] and not f['finished_provisional']}
    if week is None:
        full=[k for k in {f['event'] for f in done if f['event']} if k not in left]
        if not full:stop('no finished matchweek yet.')
        week=max(full);part={f['event'] for f in done if f['event']}&left
        if part and max(part)>week:notes.append(f'matchweek {max(part)} has started but is not finished, so this is matchweek {week}')
    week=int(week);wk=[f for f in fx if f['event']==week];todo=[f for f in wk if not f['finished_provisional']]
    if not wk:stop(f'there is no matchweek {week}.')
    if todo:stop(f'matchweek {week} is not finished. Still to play: '+', '.join(f"{nm(f['team_h'])} v {nm(f['team_a'])} ({f['kickoff_time'] or 'no date'})" for f in todo))
    if len(wk)>12:stop(f'matchweek {week} has {len(wk)} games; the cards only fit 12.')
    # second source: every score played so far, both ways
    M={(str(m['home']['id']),str(m['away']['id'])):m for m in fm['matches']};bad=[]
    for f in done:
        m=M.get((F[f['team_h']],F[f['team_a']]));s=(m or {}).get('status',{}).get('scoreStr','').replace(' ','');o=f"{f['team_h_score']}-{f['team_a_score']}"
        if s!=o:bad.append(f"{nm(f['team_h'])} v {nm(f['team_a'])}: official {o}, FotMob {s or 'nothing'}")
    if bad:stop('the two sources do not agree: '+'; '.join(bad))
    pair={(F[f['team_h']],F[f['team_a']]):f for f in fx};inwk={(F[f['team_h']],F[f['team_a']]) for f in wk}
    for k,m in M.items():
        if str(m.get('round'))==str(week) and k not in inwk:g=pair[k];notes.append(f"{nm(g['team_h'])} v {nm(g['team_a'])} was moved out of this week and is not in the video")
    for f in wk:
        r=str(M[(F[f['team_h']],F[f['team_a']])].get('round'))
        if r!=str(week):notes.append(f"{nm(f['team_h'])} v {nm(f['team_a'])} is a moved game from matchweek {r}")
    # tables
    ded={t:0 for t in T}
    for r in fm['table']:
        if r.get('deduction'):
            t=next(t for t in T if F[t]==str(r['id']));ded[t]=abs(int(r['deduction']));notes.append(f'{nm(t)} has {ded[t]} points taken off, counted in both tables')
    start=lambda:{t:[0,-ded[t],0,0] for t in T};order=lambda S:sorted(T,key=lambda t:(-S[t][1],-S[t][2],-S[t][3],T[t]['name']))
    def play(S,f):
        r=[]
        for a,x,y in((f['team_h'],f['team_h_score'],f['team_a_score']),(f['team_a'],f['team_a_score'],f['team_h_score'])):s=S[a];g=3*(x>y)+(x==y);s[0]+=1;s[1]+=g;s[2]+=x-y;s[3]+=x;r.append(g)
        return r
    A=start();[play(A,f) for f in done];Q={str(r['id']):r for r in fm['table']}
    bad=[f"{nm(t)}: ours {A[t][:3]}, FotMob {[Q[F[t]][k] for k in('played','pts','goalConDiff')]}" for t in T if A[t][:3]!=[Q[F[t]][k] for k in('played','pts','goalConDiff')]]
    if bad:stop('the finished table does not match FotMob: '+'; '.join(bad))
    a,b=[nm(t) for t in order(A)],[nm(next(t for t in T if F[t]==str(r['id']))) for r in fm['table']]
    if a!=b:stop('same points but a different order from FotMob (a tie-break): '+', '.join(f'{i+1} {x}/{y}' for i,(x,y) in enumerate(zip(a,b)) if x!=y))
    first,last=min(map(at,wk)),max(map(at,wk));old=[f for f in done if f['event']!=week and at(f)<last]
    mid=[f for f in old if at(f)>first]
    if mid:notes.append('played during this week but part of another one, already counted in the first table: '+', '.join(f"{nm(f['team_h'])} v {nm(f['team_a'])}" for f in mid))
    S=start();[play(S,f) for f in old];N=list(T);snap=lambda:dict(order=[N.index(t) for t in order(S)],s=[S[t][:3] for t in N]);states=[snap()];ms=[]
    lab=lambda k:f'AFTER {S[N[0]][0]} GAMES' if len({S[t][0] for t in N})==1 else f'AFTER MATCHWEEK {k}'
    l0=lab(week-1) if week>1 else 'BEFORE THE FIRST GAME'
    for f in sorted(wk,key=lambda f:(at(f),T[f['team_h']]['name'])):
        k=dt.datetime.fromisoformat(at(f).replace('Z','+00:00')).astimezone(ZoneInfo('Europe/London'));g=play(S,f);states.append(snap())
        ms.append(dict(h=N.index(f['team_h']),a=N.index(f['team_a']),hs=f['team_h_score'],as_=f['team_a_score'],g=g,day=k.strftime('%a').upper(),time=k.strftime('%H:%M'),date=k.strftime('%Y-%m-%d')))
    y=int(min(at(f) for f in fx if at(f))[:4])%100
    return dict(title=f'PREMIER LEAGUE {y:02d}/{y+1:02d}',week=week,labels=[l0,lab(week)],brand=BATCH+'/ucl/brand.png',teams=[dict(name=nm(t),color=P.C[T[t]['code']][1],badge=f"b/{T[t]['code']}.svg") for t in N],matches=ms,states=states,step=1.5,tail=1.2),notes
def data(w,week=None):
    w=os.path.abspath(w);fetch(w);D,notes=build(json.load(open(w+'/fx.json')),json.load(open(w+'/bs.json'))['teams'],json.load(open(w+'/fm.json')),week)
    for t in D['teams']:t['badge']=w+'/'+t['badge']
    json.dump(D,open(w+'/week.json','w'),indent=1);n=[t['name'] for t in D['teams']];a,b=D['states'][0]['order'],D['states'][-1]['order']
    print(f"MATCHWEEK {D['week']}: both sources agree on every score and the whole table");[print(' ',m['day'],m['time'],n[m['h']],f"{m['hs']}-{m['as_']}",n[m['a']]) for m in D['matches']]
    [print(f"{i:3} {n[t]:12} {D['states'][-1]['s'][t][1]:3} pts  {a.index(t)+1-i:+d}") for i,t in enumerate(b,1)];[print('NOTE:',x) for x in notes]
def put(n,title,tag,mp4,jpg,w):      # one finished video -> board preview, card, thumbnail sheet, Cloudflare, board page (used by ../matchweek too)
    B=VR+'/idea-board/'
    run=lambda *c:subprocess.run(c,check=True);sec=round(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp4])))
    run('ffmpeg','-v','error','-y','-i',mp4,'-vf','scale=360:640','-crf','33','-preset','veryslow','-c:a','aac','-ac','1','-b:a','32k','-movflags','+faststart',B+f'clips/{n}.mp4')
    from PIL import Image;im=B+f'img/{n}.jpg';was=open(im,'rb').read() if os.path.exists(im) else b'';Image.open(jpg).resize((540,960),Image.LANCZOS).save(im,quality=88)
    if open(im,'rb').read()!=was:
        th=json.load(open(B+'thumbs.json'));q=[x for x in th if n+'.jpg' in x or x==n]
        for x in q:del th[x]
        json.dump(th,open(B+'thumbs.json','w'))
    I=json.load(open(B+'ideas.json'));c=dict(title=title,len=f'{sec} s',video=f'clips/{n}.mp4',thumb=f'img/{n}.jpg',tag=tag)
    at=next((i for i,x in enumerate(I['made']) if x.get('video')==c['video']),None)
    if at is None:I['made'].insert(0,c)
    else:I['made'][at]=c
    json.dump(I,open(B+'ideas.json','w'),indent=1,ensure_ascii=False)
    plan={f'board/{n}.mp4':mp4,f'thumbnails/board/{n}.jpg':jpg};mf=B+'r2_manifest.json';man=json.load(open(mf))
    for key,f in plan.items():
        if key in man and man[key].get('sha256')!=hashlib.sha256(open(f,'rb').read()).hexdigest()[:16]:man[key]['ok']=False
    json.dump(man,open(mf,'w'),indent=1);json.dump(plan,open(w+'/plan.json','w'));os.chdir(B);run(sys.executable,'upload_r2.py',w+'/plan.json');run(sys.executable,'thumb_sheets.py');run(sys.executable,'-W','ignore','build_board.py')
    print('SHIPPED to Cloudflare and the board folder. Still by hand (README step 5): the live board, the Hub, commit.\nCard:',c['title'],'\nBoard files: index.html,',f'clips/{n}.mp4, and any new sheets/ file')
def ship(w):
    w=os.path.abspath(w);D=json.load(open(w+'/week.json'));k=D['week'];y=D['title'][-5:].replace('/','');n=f'b-plweek{k}' if y=='2627' else f'b-plweek{k}-{y}';mp4,jpg=w+'/video.mp4',w+'/thumb.jpg'
    d0,d1=[dt.date.fromisoformat(f(m['date'] for m in D['matches'])) for f in(min,max)];when=f'{d1.day} {d1:%B %Y}' if d0==d1 else f'{d0.day}-{d1.day} {d1:%B %Y}' if d0.month==d1.month else f'{d0.day} {d0:%B} - {d1.day} {d1:%B %Y}'
    put(n,f'Premier League matchweek {k}: fixtures, results and the new table ({when})','Matchweek: results to new table',mp4,jpg,w)
if __name__=='__main__':{'data':data,'ship':ship}[sys.argv[1]](*sys.argv[2:])
