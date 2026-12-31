import re,json,glob
O=[1467236,1029063,1077894,701154,696679,737066,660301,1253890,654096,1347574,675088,167008,1404415,795179,1089691,194165,352879,1134871,1363660,1152455,534670,1083323,692984,614384,254308,540097,1248482,1021382]
out=[]
for i in O:
    h=open(f'{i}.html').read();d=json.loads(re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',h,re.S)[1])['props']['pageProps']['data']
    y=[x for x in d['recentMatches'] if x['matchDate']['utcTime'][:4]=='2026' and x['playedInMatch'] and x['leagueName']!='Club Friendlies']
    s=[x for x in y if x['matchDate']['utcTime']>='2026-08-01'];f=lambda q:[len(q),sum(x['goals'] or 0 for x in q),sum(x['assists'] or 0 for x in q)]
    r=[float(x['ratingProps']['rating']) for x in s if (x.get('ratingProps') or {}).get('rating') and float(x['ratingProps']['rating'])>0]
    tr=[(l['leagueName'],[z for z in l['seasonsWon'] if '2026' in z]) for q in (d.get('trophies') or {}).get('playerTrophies') or [] for l in q['tournaments'] if any('2026' in z for z in l['seasonsWon'])]
    ap=d['recentMatches'][-1]['matchDate']['utcTime'][:10]
    out.append(dict(id=i,name=d['name'],club=(d['primaryTeam'] or {}).get('teamName'),pos=((d.get('positionDescription') or {}).get('primaryPosition') or {}).get('label'),season=f(s),year=f(y),rating=round(sum(r)/len(r),2) if r else None,injury=(d.get('injuryInformation') or {}).get('name') if d.get('injuryInformation') else None,tr=tr,first=ap))
    o=out[-1];print(o['name'],'|',o['club'],'|',o['pos'],'| S',o['season'],'Y',o['year'],o['rating'],'inj',o['injury'],'from',ap,tr)
json.dump(out,open('../bd.json','w'),ensure_ascii=False)
