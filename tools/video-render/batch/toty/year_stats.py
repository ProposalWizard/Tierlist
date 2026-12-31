import re,json,collections as C
out={}
for n in 'kane mbappe haaland raphinha dembele messi lautaro malen alvarez'.split():
    h=open(n+'.html').read();m=re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',h,re.S);d=json.loads(m[1])['props']['pageProps']['data']
    a=d['recentMatches'];y=[x for x in a if x['matchDate']['utcTime'][:4]=='2026' and x['playedInMatch']]
    T=C.OrderedDict()
    for x in y:
        t=T.setdefault((x['teamName'],x['leagueName']),[0,0,0,0]);t[0]+=1;t[1]+=x['goals'] or 0;t[2]+=x['assists'] or 0;t[3]+=x['playerOfTheMatch']
    comp=[v for (k,l),v in T.items() if l!='Club Friendlies'];s=[sum(z) for z in zip(*comp)]
    print('\n##',n,d['name'],'list',len(a),a[-1]['matchDate']['utcTime'][:10],'->',a[0]['matchDate']['utcTime'][:10],'TOTAL (no club friendlies) M/G/A/POTM',s,'next',(d.get('nextMatch') or {}).get('matchDate'))
    for k,v in T.items():print('  ',k,v)
    out[n]=dict(total=s,split={' | '.join(k):v for k,v in T.items()})
    tr=(d.get('trophies') or {}).get('playerTrophies') or []
    print('  TROPHIES',[ (q['teamName'],l['leagueName'],[z for z in l['seasonsWon'] if '2026' in z]) for q in tr for l in q['tournaments'] if any('2026' in z for z in l['seasonsWon'])])
json.dump(out,open('../stats26.json','w'),indent=1)
