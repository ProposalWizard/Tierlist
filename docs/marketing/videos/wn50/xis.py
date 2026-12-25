# the real starting XI and squad numbers of the match each photo is from (ESPN match record)
import json,urllib.request
from concurrent.futures import ThreadPoolExecutor as P
M={k:v.split() for k,v in {
"arsenal18":"uefa.europa 20180412 Arsenal","arsenal21":"uefa.europa 20210408 Arsenal","arsenal19":"uefa.europa 20190529 Arsenal","liverpool14":"uefa.champions 20141209 Liverpool",
"leicester21":"uefa.europa 20201203 Leicester","westham23":"uefa.europa.conf 20230518 West","liverpool22":"uefa.champions 20220528 Liverpool","chelsea19":"uefa.europa 20190529 Chelsea",
"barca18":"uefa.champions 20171205 Barcelona","villarreal22":"uefa.super_cup 20210811 Villarreal","atletico20":"uefa.champions 20200218 Atl","barca20":"uefa.champions 20191105 Barcelona",
"bayern20":"uefa.champions 20200823 Bayern","dortmund16":"uefa.champions 20160914 Dortmund","leverkusen24":"uefa.europa 20240522 Leverkusen","inter21":"ita.1 20201205 Inter",
"roma22":"uefa.europa.conf 20220505 Roma","monaco17":"uefa.champions 20170412 Monaco","psg20":"uefa.champions 20200823 Paris","lille21":"fra.super_cup 20210801 Lille","lyon20":"uefa.champions 20190313 Lyon",
"morocco22":"fifa.world 20221127 Morocco","juve20":"uefa.champions 20200807 Juventus","brazil22":"fifa.worldq.conmebol 20220329 Brazil","united08":"uefa.champions 20080521 Manchester","united11":"uefa.champions 20101207 Manchester",
"chelsea12":"uefa.champions 20120519 Chelsea","leicester16":"uefa.champions 20170418 Leicester","united99":"uefa.champions 19990526 Manchester","arsenal04":"uefa.champions 20040310 Arsenal","liverpool05":"uefa.champions 20050525 Liverpool",
"barca09":"uefa.champions 20090527 Barcelona","barca11":"uefa.champions 20110528 Barcelona","atletico14":"esp.1 20131019 Atl","bayern13":"ger.dfb_pokal 20130601 Bayern","juve15":"uefa.champions 20150606 Juventus","juve17":"uefa.champions 20170503 Juventus",
"milan07":"uefa.champions 20070502 Milan","porto04":"uefa.champions 20040421 Porto"}.items()}
def g(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=30))
def one(k):
    l,d,t=M[k];B=f"https://site.api.espn.com/apis/site/v2/sports/soccer/{l}"
    try:
        for dd in (d,f"{int(d)-1}-{int(d)+1}"):
            for e in g(f"{B}/scoreboard?dates={dd}").get('events',[]):
                if t in e['name']:
                    for r in g(f"{B}/summary?event={e['id']}").get('rosters',[]):
                        if t in r['team']['displayName']:
                            x=[(p.get('jersey'),p['athlete']['displayName'],p['position'].get('abbreviation'),p['athlete']['id']) for p in r.get('roster',[]) if p.get('starter')]
                            if x: return k,e['name'],x
        return k,'none',[]
    except Exception as e: return k,str(e)[:80],[]
if __name__=='__main__':
    with P(8) as p: R=list(p.map(one,M))
    json.dump({k:dict(match=m,xi=x) for k,m,x in R},open('xis.json','w'),indent=1)
    for k,m,x in R: print(k,'|',m,'|',', '.join(f"{a} {b}({c})" for a,b,c,_ in x))
