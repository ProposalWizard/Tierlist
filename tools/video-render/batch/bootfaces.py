"""Premier League top scorers with faces. python3 bootfaces.py [--stills t1,t2]  -> docs/marketing/videos/b-bootfaces.mp4. Winners checked against premierleague.com/en/news/1206108 (24 Dec 2026)."""
import json,os,sys,subprocess
H=os.path.dirname(os.path.abspath(__file__));T=H+'/../tally';V=os.path.abspath(H+'/../../../docs/marketing/videos');F=os.path.abspath(H+'/../../../.recordings/bootfaces/cut')
R="""1992 tottenham shr 22 Teddy Sheringham;1993 newcastle col 34 Andy Cole;1994 blackburn shb1 34 Alan Shearer;1995 blackburn shb2 31 Alan Shearer;1996 newcastle shn 25 Alan Shearer
1997 coventry dub 18 Dion Dublin;1997 blackburn sut 18 Chris Sutton;1997 liverpool ow1 18 Michael Owen;1998 leeds hsl 18 Jimmy Floyd Hasselbaink;1998 manunited yor 18 Dwight Yorke;1998 liverpool ow2 18 Michael Owen
1999 sunderland phi 30 Kevin Phillips;2000 chelsea hsc 23 Jimmy Floyd Hasselbaink;2001 arsenal hen1 24 Thierry Henry;2002 manunited rvn 25 Ruud van Nistelrooy;2003 arsenal hen3 30 Thierry Henry;2004 arsenal hen2 25 Thierry Henry;2005 arsenal hen4 27 Thierry Henry
2006 chelsea dro1 20 Didier Drogba;2007 manunited cr 31 Cristiano Ronaldo;2008 chelsea ane 19 Nicolas Anelka;2009 chelsea dro2 29 Didier Drogba;2010 mancity tev 20 Carlos Tevez;2010 manunited ber 20 Dimitar Berbatov
2011 arsenal rvpa 30 Robin van Persie;2012 manunited rvpu 26 Robin van Persie;2013 liverpool sua 31 Luis Suarez;2014 mancity agu 26 Sergio Aguero;2015 tottenham kan1 25 Harry Kane;2016 tottenham kan2 29 Harry Kane
2017 liverpool sal1 32 Mohamed Salah;2018 arsenal aub 22 Pierre-Emerick Aubameyang;2018 liverpool man 22 Sadio Mane;2018 liverpool sal2 22 Mohamed Salah;2019 leicester var 23 Jamie Vardy;2020 tottenham kan3 23 Harry Kane
2021 tottenham son 23 Son Heung-min;2021 liverpool sal3 23 Mohamed Salah;2022 mancity haa2 36 Erling Haaland;2023 mancity haa1 27 Erling Haaland;2024 liverpool sal4 29 Mohamed Salah;2025 mancity haa4 27 Erling Haaland"""
S=[]
for x in R.replace('\n',';').split(';'):
    y,c,f,g,p=x.split(' ',4);y=int(y);S.append(dict(y=f'{y}/{(y+1)%100:02d}',w=c,p=p,g=int(g),img=f'{F}/{f}.png'))
g=json.load(open(T+'/data_gb.json'));K={'manchesterunited':'manunited','manchestercity':'mancity'};C={K.get(k,k):dict(v,badge=f'{H}/badges/{K.get(k,k)}.png') for k,v in g['clubs'].items()}
D=dict(title='PREMIER LEAGUE TOP SCORERS',titleSize=58,trophy='',bmax=8,endWord='MOST TOP SCORERS',mode='tray',clubs=C,seasons=S,brandImg=H+'/ucl/brand.png',speed=.9,out=1.5)
assert all(s['w'] in C for s in S),set(s['w'] for s in S)-set(C)
os.makedirs(H+'/out',exist_ok=True);dp=H+'/out/bootfaces.json';json.dump(D,open(dp,'w'));E=dict(os.environ,HTML='cl_faces.html')
print({k:sum(s['w']==k for s in S) for k in C},[s['img'][-9:] for s in S if not os.path.exists(s['img'])])
if '--stills' in sys.argv:
    E['STILLS']=sys.argv[-1];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=E,cwd=H+'/out',check=True);sys.exit()
o=H+'/out/bootfaces'
subprocess.run(['node',T+'/ev.mjs',dp,o+'_ev.json'],env=E,check=True);subprocess.run(['python3',T+'/cl_sfx.py',o+'_ev.json',o+'.wav'],check=True)
if '--ev' in sys.argv:sys.exit()
subprocess.run(['node',T+'/render2.mjs',dp,o+'_v.mp4'],env=E,check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',o+'_v.mp4','-i',o+'.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',V+'/b-bootfaces.mp4'],check=True);print('OK')
