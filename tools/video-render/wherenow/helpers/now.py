"""now.py "Name" ... : current club from FotMob's public player page (name -> search -> page)"""
import urllib.request,urllib.parse,json,re,sys,time
G=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=20).read().decode('utf8','ignore')
for n in sys.argv[1:]:
    try:
        i=n.split('#')[1] if '#' in n else None
        if not i:
            d=json.loads(G('https://apigw.fotmob.com/searchapi/suggest?lang=en&term='+urllib.parse.quote(n)));o=[x for g in d.get('squadMemberSuggest',[]) for x in g['options']]
            i=o[0]['payload']['id']
        s=G(f'https://www.fotmob.com/players/{i}');j=json.loads(re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',s,re.S)[1]);P=j['props']['pageProps'];p=P.get('data') or P.get('player') or next(v for v in P.get('fallback',{}).values() if isinstance(v,dict) and 'primaryTeam' in v)
        t=p.get('primaryTeam') or {};r=(p.get('recentMatches') or [{}])[:1];m=r[0] if r else {}
        print(n,'|',i,p.get('name'),((p.get('birthDate') or {}).get('utcTime') or '')[:10],'|',t.get('teamName'),t.get('teamId'),'loan' if t.get('onLoan') else '','| last',(m.get('matchDate') or {}).get('utcTime','')[:10],m.get('teamName'),'| end',(p.get('contractEnd') or {}).get('utcTime','')[:10])
    except Exception as e:print(n,'ERR',repr(e)[:120])
    time.sleep(1)
