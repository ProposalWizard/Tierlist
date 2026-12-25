"""Reads FotMob's PUBLIC pages (never /api, which its robots.txt disallows), one at a time with a pause, kept on disk.
lists(): top scorers per league season. player(id): goals per competition per season + this season's matches."""
import json,re,time,os,sys,urllib.request
W='/home/user/Tierlist/.recordings/plscorers/w5/fm/';LG={'PL':47,'ES':87,'DE':54,'IT':55,'FR':53}
def page(u,f):
    p=W+f
    if os.path.exists(p):return json.load(open(p))
    r=urllib.request.Request('https://www.fotmob.com'+u,headers={'User-Agent':'KitLookup/1.0'});s=urllib.request.urlopen(r,timeout=30).read().decode();time.sleep(.7)
    d=json.loads(re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',s,re.S)[1])['props']['pageProps'];json.dump(d,open(p,'w'));return d
def player(i,slug='x'):return page(f'/players/{i}/{slug}',f'p{i}.json')['data']
if __name__=='__main__':
    out={}
    for k,l in LG.items():
        d=page(f'/leagues/{l}/stats/x',f'l{l}.json')
        for s in d['stats']['seasonStatLinks']:
            y=int(s['Name'][:4])
            if y<2016:continue
            q=page(f"/leagues/{l}/stats/season/{s['TournamentId']}/players/goals/x",f'l{l}_{y}.json')['data']['statsData']
            out.setdefault(y,[]).extend([(k,p['id'],p['name'],p['statValue']['value'],p['teamId']) for p in q])
    json.dump(out,open(W+'lists.json','w'))
    for y in sorted(out):print(y,[(a[2],a[3]) for a in sorted(out[y],key=lambda a:-a[3])[:8]])
