import json,math,sys,os,numpy as np
W=os.path.abspath(sys.argv[1]);F='file://'+W+'/';REPO=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../../..');A='file://'+REPO+'/docs/marketing/videos/r01-ballon-ranking-assets/'
# FPL name: (squad value EUR m from FC 27, manager, figure, ESPN badge, flag, first game date)
L={'Arsenal':(1219,'Mikel Arteta','arteta',359,'es'),'Aston Villa':(407,'Unai Emery','emery',362,'es'),'Bournemouth':(377,'Marco Rose','rose',349,'de'),'Brentford':(366,'Keith Andrews','andrews',337,'ie'),'Brighton':(351,'Fabian Hürzeler','hurzeler',331,'de'),'Chelsea':(774,'Xabi Alonso','alonso',363,'es'),'Coventry City':(125,'Frank Lampard','lampard',388,'gb-eng'),'Crystal Palace':(428,'Thomas Frank','frank',384,'dk','2026-11-16'),'Everton':(302,'David Moyes','moyes',368,'gb-sct'),'Fulham':(232,'Álvaro Arbeloa','arbeloa',370,'es'),'Hull City':(171,'Sergej Jakirović','jakirovic',306,'ba'),'Ipswich Town':(207,"Gary O'Neil (sacked)",'oneil',373,'gb-eng'),'Leeds':(243,'Daniel Farke','farke',357,'de'),'Liverpool':(1000,'Andoni Iraola','iraola',364,'es'),'Man City':(1065,'Enzo Maresca','maresca',382,'it'),'Man Utd':(738,'Mauricio Pochettino','pochettino',360,'ar','2026-11-18'),'Newcastle':(421,'Matthias Jaissle','jaissle',361,'de'),"Nott'm Forest":(403,'Oliver Glasner','glasner',393,'at'),'Spurs':(709,'Roberto De Zerbi','dezerbi',367,'it'),'Sunderland':(330,'Régis Le Bris','lebris',366,'fr')}
t={x['id']:x['name'] for x in json.load(open(W+'/fpl.json'))['teams']};R={c:[] for c in L};full=dict.fromkeys(L,0);n_=dict.fromkeys(L,0)
for x in json.load(open(W+'/fx.json')):
    if not x['finished']:continue
    for c,g,k in((t[x['team_h']],x['team_h_score'],x['team_a_score']),(t[x['team_a']],x['team_a_score'],x['team_h_score'])):
        p=3 if g>k else int(g==k);full[c]+=p;n_[c]+=1
        if x['kickoff_time'][:10]>=(L[c][5] if len(L[c])>5 else ''):R[c].append(p)
b,a=np.polyfit([math.log(L[c][0]) for c in L],[full[c]/n_[c] for c in L],1)
O=[(c,len(R[c]),sum(R[c]),sum(R[c])/len(R[c]),a+b*math.log(L[c][0])) for c in L]
P=np.array([o[3] for o in O]);D=P-np.array([o[4] for o in O]);S=(P-P.mean())/P.std()+(D-D.mean())/D.std()
rows=[]
for k,i in enumerate(np.argsort(-S),1):
    c,n,pts,ppg,e=O[i];l=L[c];rows.append(dict(rank=k,name=l[1],cut=F+f'fig/{l[2]}.png',badge=F+f'badge/{l[3]}.png',flag=F+f'flag/{l[4]}.png',pts=pts,games=n,diff=round(float(D[i]*n))));print(k,l[1],c,pts,n,rows[-1]['diff'],round(float(S[i]),2))
B=60/132;T=dict(step=4*B,top5=6*B)
d=dict(mode='managers',title='PL MANAGER RANKING',sub='DEC 2026',top=20,shown=1,step=T['step'],timing=T,duration=15*T['step']+5*T['top5']+3.2,playerH=1300,playerW=1160,playerTop=330,playerX=830,podium=F+'podium_pl.png',panel=A+'gold_panel.png',stadiums=[A+f'stadium/s{i}.jpg' for i in(1,2,3)],note=['RANKED ON: POINTS PER GAME','+ POINTS ABOVE WHAT THE SQUAD VALUE PREDICTS'],credit='',rows=rows)
json.dump(d,open(W+'/managers.json','w'),ensure_ascii=False,indent=1);print('seconds',round(d['duration'],1))
