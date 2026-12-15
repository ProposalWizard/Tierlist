# Fetch the final league tables of top leagues from Wikipedia season pages into data/<league>.json: {year: [[pos,team],...]}  (year = season END year)
# python3 fetch_tables.py premier bundesliga ...   (slow on purpose: 1.2 s between pages)
import sys,json,os,time,subprocess,io,re
import pandas as pd
H=os.path.dirname(os.path.abspath(__file__));C=H+'/work/wp';os.makedirs(C,exist_ok=True)
NAME=dict(premier='Premier League',bundesliga='Bundesliga',laliga='La Liga',seriea='Serie A',ligue1='Ligue 1')
for lg in sys.argv[1:]:
    out={}
    for y in range(2001,2027):
        t=f'{y-1}–{str(y)[2:]} {NAME[lg]}';f=f'{C}/{lg}{y}.html'
        if not os.path.exists(f):
            url='https://en.wikipedia.org/wiki/'+t.replace(' ','_')
            subprocess.run(['curl','-s','-m','40','-A','KnowitballResearch/1.0 (football video tables)','-o',f,url]);time.sleep(1.2)
        try:tabs=pd.read_html(f,match='Pld')
        except Exception as e:print(lg,y,'NO TABLE',e);continue
        d=tabs[0];d=d[pd.to_numeric(d['Pos'],errors='coerce').notna()]
        out[y]=[[int(r['Pos']),re.sub(r'\s*\((C|R|O|P|T|Q|X|D|E|A|S|V)(,\s*\w)*\)|\[.*?\]','',str(r['Team'])).strip()] for _,r in d.iterrows()]
        print(lg,y,len(out[y]),out[y][0][1],'|',out[y][-1][1],flush=True)
    json.dump(out,open(f'{H}/data/{lg}.json','w'),ensure_ascii=False)
