# Generic final-table fetcher: python3 fetch2.py <key> [<key>...]  -> data2/<key>.json {year:[[pos,team],..]} (year = season END year; calendar-year leagues use that year)
# Tries several Wikipedia page titles per season, retries on 429, polite 1.5 s spacing. Tables from groups (Segunda B, Serie C...) are merged (position is within the group).
import sys,json,os,time,subprocess,re,io
import pandas as pd
H=os.path.dirname(os.path.abspath(__file__));C=H+'/work/wp2';os.makedirs(C,exist_ok=True);os.makedirs(H+'/data2',exist_ok=True)
def S(y):return f'{y-1}–{y%100:02d}'
def pick(y,*rules):  # rules: (last_year,title_pattern)
    for last,pat in rules:
        if y<=last:return pat
    return rules[-1][1]
K={}
def eu(*pats):return lambda y:[p.format(s=S(y)) for p in pats]
def cal(*pats):return lambda y:[p.format(y=y) for p in pats]
K['eng2']=lambda y:[pick(y,(2004,'{s} Football League First Division'),(2016,'{s} Football League Championship'),(9999,'{s} EFL Championship')).format(s=S(y))]
K['eng3']=lambda y:[pick(y,(2004,'{s} Football League Second Division'),(2016,'{s} Football League One'),(9999,'{s} EFL League One')).format(s=S(y))]
K['eng4']=lambda y:[pick(y,(2004,'{s} Football League Third Division'),(2016,'{s} Football League Two'),(9999,'{s} EFL League Two')).format(s=S(y))]
K['eng5']=lambda y:[pick(y,(2004,'{s} Football Conference'),(2015,'{s} Conference Premier'),(9999,'{s} National League (English football)')).format(s=S(y)),'{s} National League'.format(s=S(y))]
K['ger2']=eu('{s} 2. Bundesliga')
K['ger3']=lambda y:['{s} 3. Liga'.format(s=S(y))] if y>=2009 else ['{s} Regionalliga'.format(s=S(y)),'{s} Regionalliga Nord'.format(s=S(y)),'{s} Regionalliga Süd'.format(s=S(y))]
K['esp2']=eu('{s} Segunda División')
K['esp3']=eu('{s} Segunda División B','{s} Primera Federación','{s} Primera División RFEF')
K['ita2']=eu('{s} Serie B')
K['ita3']=eu('{s} Serie C1','{s} Lega Pro Prima Divisione','{s} Serie C')
K['fra1']=lambda y:{2001:['2000–01 Division 1'],2002:['2001–02 French Division 1','2001–02 Division 1']}.get(y,['{s} Ligue 1'.format(s=S(y))])
K['fra2']=lambda y:['{s} Ligue 2'.format(s=S(y)),'{s} French Division 2'.format(s=S(y)),'{s} Division 2'.format(s=S(y))]
K['fra3']=eu('{s} Championnat National','{s} Championnat National 1')
K['fra5']=eu('{s} Championnat National 3');K['fra4']=eu('{s} Championnat National 2','{s} Championnat de France Amateur');K['ita4']=eu('{s} Serie C2','Serie C2 {s}','{s} Serie D');K['arg1']=lambda y:['{s} Argentine Primera División'.format(s=S(y)),'{y} Argentine Primera División'.format(y=y),'{y} Copa de la Liga Profesional'.format(y=y),'{s} Argentine Primera División season'.format(s=S(y)),'{y} Argentine Primera División season'.format(y=y)]
K['ned1']=eu('{s} Eredivisie');K['ned2']=eu('{s} Eerste Divisie')
K['por1']=eu('{s} Primeira Liga','{s} Primeira Divisão');K['por2']=eu('{s} Liga Portugal 2','{s} Segunda Liga','{s} LigaPro','{s} Liga de Honra')
K['sco1']=eu('{s} Scottish Premiership','{s} Scottish Premier League');K['sco2']=eu('{s} Scottish Championship','{s} Scottish First Division')
K['sco3']=eu('{s} Scottish League One','{s} Scottish Second Division');K['sco4']=eu('{s} Scottish League Two','{s} Scottish Third Division')
K['tur1']=eu('{s} Süper Lig','{s} Turkish First Football League','{s} Turkish Super League');K['tur2']=eu('{s} TFF First League','{s} TFF 1. Lig','{s} 1. Lig','{s} Turkish Second Football League','{s} Turkish Second League')
K['bel1']=eu('{s} Belgian Pro League','{s} Belgian First Division A','{s} Belgian First Division');K['bel2']=eu('{s} Belgian First Division B','{s} Belgian Second Division','{s} Challenger Pro League')
K['swe1']=cal('{y} Allsvenskan');K['swe2']=cal('{y} Superettan')
K['bra1']=cal('{y} Campeonato Brasileiro Série A');K['bra2']=cal('{y} Campeonato Brasileiro Série B')
K['aut1']=eu('{s} Austrian Football Bundesliga','{s} Austrian Bundesliga')
K['gre1']=eu('{s} Super League Greece','{s} Greek Super League','{s} Alpha Ethniki')
K['ukr1']=eu('{s} Ukrainian Premier League');K['ukr2']=eu('{s} Ukrainian First League')
def get(t):
    f=C+'/'+re.sub(r'\W','_',t)+'.html'
    if os.path.exists(f) and os.path.getsize(f)>20000:return f
    for a in range(6):
        url='https://en.wikipedia.org/wiki/'+t.replace(' ','_')
        r=subprocess.run(['curl','-s','-m','40','-A','KnowitballResearch/1.0 (football video tables)','-o',f,'-w','%{http_code}',url],capture_output=True,text=True);time.sleep(1.5)
        if r.stdout.strip()=='200' and os.path.getsize(f)>20000:return f
        if r.stdout.strip()=='404':break
        time.sleep(6*(a+1))
    if os.path.exists(f):os.remove(f)
def parse(f):
    try:tabs=pd.read_html(io.StringIO(re.sub(r'(colspan|rowspan)="(\d+)\.\d+"',r'\1="\2"',open(f,encoding='utf-8',errors='ignore').read())))
    except Exception:return []
    res=[]
    for d in tabs:
        cols=[str(c) for c in d.columns]
        pc=[c for c in d.columns if str(c) in('Pos','Pos.','Rank','#')]
        tc=[c for c in d.columns if str(c).startswith(('Team','Club','Squad'))]
        if not pc or not tc or len(d)<8 or not any(c in('Pts','Pld','Pts.','P','GP','Pld.','Pt','PTS','W') for c in cols):continue
        pc,tc=pc[0],tc[0];dd=d[d[pc].astype(str).str.match(r'^\d+(\.\d+)?$')]
        if len(dd)<8:continue
        res.append([[int(float(r[pc])),re.sub(r'\s*\([A-Z](,\s*[A-Z])*\)|\[.*?\]|\s*\(.{1,12}\)$','',str(r[tc])).strip()] for _,r in dd.iterrows()])
    return res
if __name__=='__main__':
  for key in sys.argv[1:]:
    out={};p=H+f'/data2/{key}.json'
    if os.path.exists(p):out={int(k):v for k,v in json.load(open(p)).items()}
    for y in range(2001,2027):
        if y in out:continue
        got=None
        for t in K[key](y):
            f=get(t)
            if not f:continue
            ts=parse(f)
            if ts:
                if key=='arg1':got=ts[-1]  # end-of-season tournament (Clausura) table
                elif key[-1] in '345' and key!='sco3x':got=[row for g in ts for row in g]
                else:got=ts[0]
                break
        if got:out[y]=got;print(key,y,len(got),flush=True)
        else:print(key,y,'MISSING',flush=True)
        json.dump(out,open(p,'w'),ensure_ascii=False)
