"""python3 test_matchresults.py <work> : takes real data already fetched in <work>, breaks it on purpose, checks the right answer or a plain STOP comes back. Offline, about a second."""
import copy,json,sys
import matchresults as R
w=sys.argv[1];X=json.load(open(w+'/fx.json'));T=json.load(open(w+'/bs.json'))['teams'];M=json.load(open(w+'/fm.json'));ok=0
def run(week=None,edit=None):
    x,t,m=map(copy.deepcopy,(X,T,M))
    if edit:edit(x,t,m)
    try:return R.build(x,t,m,week)
    except SystemExit as e:return str(e)
def check(n,c):
    global ok
    print('ok  ' if c else 'FAIL',n);ok+=not c
D,N=run();k=D['week'];wk=lambda x:[f for f in x if f['event']==k]
fin=lambda f,m:next(q for q in m['matches'] if q['status'].get('scoreStr') and q['id']==f)
check('newest finished week, ten games, clean',len(D['matches'])==10 and not N)
for j in range(1,k+1):
    a=run(j)
    if j>1:check(f'week {j} starts from the table week {j-1} ended with',a[0]['states'][0]==b[0]['states'][-1])
    b=a
def unplayed(x,t,m):wk(x)[0]['finished_provisional']=False
r=run(k,unplayed);check('asked for a part-played week: STOP and names the game',r.startswith('STOP') and 'Still to play' in r)
def badscore(x,t,m):next(q for q in m['matches'] if q['status'].get('scoreStr'))['status']['scoreStr']='9 - 9'
check('sources disagree on a score: STOP',run(None,badscore).startswith('STOP: the two sources'))
def ded(x,t,m):r=m['table'][0];r['deduction']=-3;r['pts']-=3;m['table'].sort(key=lambda r:(-r['pts'],-r['goalConDiff']))
r=run(None,ded);check('points deduction: counted in the table, with a note',not isinstance(r,str) and 'points taken off' in r[1][0])
def ded2(x,t,m):m['table'][5]['pts']-=6
check('table differs with no reason given: STOP',run(None,ded2).startswith('STOP: the finished table'))
def move(x,t,m):wk(x)[0]['event']=k+3 if k<35 else None
def moved(x,t,m):   # postponed: not played, gone from the week and from FotMob's table
    f=wk(x)[0];f['event']=None;f['finished_provisional']=False;f['kickoff_time']=None;h,a=f['team_h_score'],f['team_a_score'];C={R.norm(r['name']):r for r in m['table']}
    for t_,p,q in((f['team_h'],h,a),(f['team_a'],a,h)):
        n=R.P.C[next(z for z in t if z['id']==t_)['code']][0];r=C.get(R.ALIAS.get(n,R.norm(n))) or C[R.norm(n)];r['played']-=1;r['pts']-=3*(p>q)+(p==q);r['goalConDiff']-=p-q;s=r['scoresStr'].split('-');r['scoresStr']=f'{int(s[0])-p}-{int(s[1])-q}'
    m['table'].sort(key=lambda r:(-r['pts'],-r['goalConDiff'],-int(r['scoresStr'].split('-')[0]),r['name']))
r=run(k,moved);check('postponed game: nine games, a note, honest table label',not isinstance(r,str) and len(r[0]['matches'])==9 and 'moved out' in r[1][0] and r[0]['labels'][1]==f'AFTER MATCHWEEK {k}');print('    ',r if isinstance(r,str) else r[1])
def extra(x,t,m):[f for f in x if f['event']==k-1][0]['event']=k
r=run(k,extra);check('a moved game added: eleven games and a note',not isinstance(r,str) and len(r[0]['matches'])==11 and 'moved game' in r[1][0])
def newclub(x,t,m):t[0]['code']=999
check('promoted club with no colour yet: STOP',run(None,newclub).startswith('STOP: no short name'))
check('a week that is not finished: STOP',run(38).startswith('STOP'))
sys.exit(f'{ok} FAILED' if ok else print('ALL PASS'))
