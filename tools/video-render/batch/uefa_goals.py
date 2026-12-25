"""Every goal in UEFA's public match feed (men, senior): Champions/Europa/Conference League + qualifiers, Super Cup, Euro, Nations League, World Cup, friendlies. -> uefa/<comp>_<year>.json [date,scorer,comp,team type,home,away]"""
import urllib.request,json,os,time,sys
W='/home/user/Tierlist/.recordings/plscorers/w5/uefa/';os.makedirs(W,exist_ok=True)
def g(u):
    for t in range(4):
        try:return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=40))
        except Exception as e:x=e;time.sleep(3)
    raise x
def run(c,a,b,tag):
    p=f'{W}{c}_{tag}.json'
    if os.path.exists(p):return
    o=0;out=[]
    while 1:
        d=g(f'https://match.uefa.com/v5/matches?competitionId={c}&fromDate={a}&toDate={b}&offset={o}&limit=100&order=ASC')
        for m in d:
            k=m['competition']
            if k['sex']!='MALE' or k['age']!='ADULT' or m['status']!='FINISHED':continue
            for s in (m.get('playerEvents')or{}).get('scorers',[]):
                if s.get('goalType')=='OWN' or not s.get('player'):continue
                out.append([m['kickOffTime']['date'],s['player']['internationalName'],k['metaData']['name'],m['homeTeam']['internationalName'],m['awayTeam']['internationalName'],s.get('goalType'),s.get('phase'),s['player']['id']])
        o+=100
        if len(d)<100:break
        time.sleep(.2)
    json.dump(out,open(p,'w'),ensure_ascii=False);print(c,tag,o,len(out),flush=True)
if __name__=='__main__':
    for c in sys.argv[1:]:
        for y in range(2011,2027):run(c,f'{y}-07-01',f'{y+1}-06-30',y)
