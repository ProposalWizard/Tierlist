# Per tied season: matches played by each tied player's club and the player's penalty goals, parsed from the Wikipedia season page. python3 ties.py
import re,sys,json,time,urllib.request,urllib.parse
from bs4 import BeautifulSoup
UA='Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Safari/537.36'
TIES={'1963–64':[('Kovačević','Partizan'),('Mazzola','Inter'),('Puskás','Real Madrid')],'1965–66':[('Albert','Ferencváros'),('Eusébio','Benfica')],'1966–67':[('Piepenburg','Vorwärts'),('Van Himst','Anderlecht')],
'1971–72':[('Cruyff','Ajax'),('Dunai','Újpest'),('Macari','Celtic'),('Takač','Standard')],'1974–75':[('Müller','Bayern'),('Markarov','Ararat')],'1976–77':[('Müller','Bayern'),('Cucinotta','Zürich')],
'1980–81':[('McDermott','Liverpool'),('Souness','Liverpool'),('Rummenigge','Bayern')],'1984–85':[('Nilsson','Göteborg'),('Platini','Juventus')],
'1987–88':[('Hagi','Steaua'),('Novák','Sparta'),('van der Gijp','Xamax'),('Madjer','Porto'),('McCoist','Rangers'),('Míchel','Real Madrid'),('Rui Águas','Benfica')],
'1989–90':[('Romário','PSV'),('Papin','Marseille')],'1990–91':[('Pacult','Tirol'),('Papin','Marseille')],'1991–92':[('Yuran','Benfica'),('Papin','Marseille')],
'1993–94':[('Koeman','Barcelona'),('Rufer','Werder')],'1998–99':[('Shevchenko','Dynamo Kyiv'),('Yorke','Manchester United')],'1999–2000':[('Jardel','Porto'),('Rivaldo','Barcelona'),('Raúl','Real Madrid')],
'2014–15':[('Neymar','Barcelona'),('Ronaldo','Real Madrid'),('Messi','Barcelona')],'2023–24':[('Kane','Bayern'),('Mbappé','Paris Saint-Germain')],'2024–25':[('Guirassy','Dortmund'),('Raphinha','Barcelona')]}
def page(season):
    y=season[:4];nm='European_Cup' if int(y)<1992 else 'UEFA_Champions_League'
    u=f'https://en.wikipedia.org/wiki/{y}%E2%80%93{season[5:]}_{nm}'
    for k in range(5):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=40).read().decode()
        except Exception as e:print('retry',season,e);time.sleep(10*(k+1))
out={}
for season,pl in TIES.items():
    html=page(season)
    if not html:continue
    soup=BeautifulSoup(html,'lxml');boxes=soup.select('div.footballbox, table.footballbox')
    games=[]
    for b in boxes:
        t=lambda sel:(b.select_one(sel).get_text(' ',strip=True) if b.select_one(sel) else '')
        games.append(dict(h=t('.fhome'),a=t('.faway'),hg=t('.fhgoal'),ag=t('.fagoal')))
    res={}
    for sur,club in pl:
        key=club.split()[0].lower()
        m=sum(1 for g in games if key in g['h'].lower() or key in g['a'].lower())
        pens=0;tot=0
        for g in games:
            for side,txt in (('h',g['hg']),('a',g['ag'])):
                if sur.lower() not in txt.lower():continue
                for part in re.split(r'\s{2,}|(?<=\))\s(?=[A-ZÀ-Ý])',txt):pass
                tot+=len(re.findall(re.escape(sur)+r'[^|]*?\d+\'?',txt,re.I))
                pens+=len(re.findall(re.escape(sur)+r'[^\d]*\d+(?:\+\d+)?\'?\s*\(pen',txt,re.I))
        res[sur]=dict(club=club,club_matches=m,goals_seen=tot,pens=pens)
    out[season]=dict(boxes=len(games),res=res);print(season,len(games),res,flush=True)
json.dump(out,open('/tmp/claude-0/s/538042242448/scratchpad/wp/ties.json','w'),indent=1,ensure_ascii=False)
