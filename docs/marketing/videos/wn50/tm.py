# latest move of every man from Transfermarkt's transfer history -> .recordings/wn50/tm.json, prints where it disagrees with plan.py
import sys,json,re,os,time,html,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor as P
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50');import plan
B='/home/user/Tierlist/.recordings/wn50/tm.json';T=json.load(open(B)) if os.path.exists(B) else {}
def get(u):
    for a in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u),timeout=25).read().decode('utf8','ignore')
        except Exception as e: err=e;time.sleep(2)
    raise err
FIXQ={'Fred':'Fred Fluminense 1983','Felipe':'Felipe 156501','Oscar':'Oscar São Paulo','Hulk':'Hulk Zenit','Pedro Rodriguez':'Pedro Lazio'}
def one(n):
    if n in T and T[n].get('last'): return
    try:
        h=get('https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query='+urllib.parse.quote(n))
        c=re.findall(r'<a title="([^"]+)" href="/([^/"]+)/profil/spieler/(\d+)"',h)[:1]
        if not c: T[n]={'err':'no hit'};return
        j=json.loads(get('https://www.transfermarkt.com/ceapi/transferHistory/list/'+c[0][2]));x=[t for t in j['transfers'] if not t.get('upcoming')]
        T[n]={'tm':html.unescape(c[0][0]),'id':c[0][2],'last':[(t['date'],t['from']['clubName'],t['to']['clubName'],t.get('fee')) for t in x[:3]]}
    except Exception as e: T[n]={'err':repr(e)[:80]}
if __name__=='__main__':
    S=[n for k in open('/tmp/teams36').read().split() for n in plan.men(k).values()];S=list(dict.fromkeys(S));print(len(S))
    with P(4) as p: list(p.map(one,S))
    json.dump(T,open(B,'w'),ensure_ascii=False,indent=0);print(sum('last' in v for v in T.values()),'ok',[n for n in S if 'last' not in T[n]][:20])
