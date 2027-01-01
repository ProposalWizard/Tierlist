import re,json,sys
N=['Raphinha','Lamine Yamal','Kylian Mbappé','Arda Güler','Jude Bellingham','Michael Olise','Donyell Malen','Erling Haaland','Nico Paz','Pascal Groß','Declan Rice','Fermín López','Elliot Anderson','Florian Wirtz','Harry Kane','Pedri','Martin Ødegaard','Gabriel','Adrien Rabiot','Maxim De Cuyper']
old={p['name']:p for p in json.load(open('/home/user/Tierlist/.recordings/bdor/players28.json'))};out={}
for n,i in zip(N,open('bd2/ids').read().split()):
    h=open(f'bd2/{i}.html').read();d=json.loads(re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',h,re.S)[1])['props']['pageProps']['data']
    s=[x for x in d['recentMatches'] if x['matchDate']['utcTime'][:10]>='2026-08-01' and x['playedInMatch'] and x['leagueName']!='Club Friendlies']
    c={}
    for x in s:k=c.setdefault(x['leagueName'],[0,0,0]);k[0]+=1;k[1]+=x['goals'] or 0;k[2]+=x['assists'] or 0
    t=[sum(v[j] for v in c.values()) for j in range(3)];out[n]=dict(g=t[1],a=t[2],n=t[0],comps=c,last=max(x['matchDate']['utcTime'] for x in s)[:10],club=d['primaryTeam']['teamName'])
    print(n,t,'' if t==old[n]['season'] else f"WAS {old[n]['season']}",out[n]['last'],c)
    u=set(re.findall(r'https?://[^"\\ ]+?\.(?:jpg|jpeg|png|webp)[^"\\ ]*',h));u=[q for q in u if 'teamlogo' not in q and 'leaguelogo' not in q]
    if n in('Harry Kane','Erling Haaland','Declan Rice','Donyell Malen'):print('   IMG',len(u),[q[:170] for q in u][:12])
json.dump(out,open('stats.json','w'),ensure_ascii=False,indent=1)
