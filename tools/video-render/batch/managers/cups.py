# Top 6 English clubs by cup trophies (no league titles), race style (tally/players.html). python3 cups.py [--stills t1,t2]
import json,os,sys,subprocess
H=os.path.dirname(os.path.abspath(__file__));T=os.path.abspath(H+'/../../tally')
CR=H+'/../transfers/v3/crests/'
CL=[('liverpool','LIVERPOOL','#c8102e'),('manunited','MAN UNITED','#c4202c'),('arsenal','ARSENAL','#d4202a'),('manchestercity','MAN CITY','#5aa5de'),('chelsea','CHELSEA','#1c3a8c'),('tottenham','TOTTENHAM','#1b2b5c')]
# Wikipedia lists (checked 2026): FA Cup, League Cup, European Cup/CL, UEFA Cup/EL, Conference, Cup Winners' Cup, UEFA Super Cup, Intercontinental (Man Utd 1999, from memory), Club World Cup, Community Shield (shared ones count)
N={'facup':dict(manunited=13,liverpool=8,arsenal=14,manchestercity=8,chelsea=8,tottenham=8),
 'leaguecup':dict(manunited=6,liverpool=10,arsenal=2,manchestercity=9,chelsea=5,tottenham=4),
 'cl':dict(manunited=3,liverpool=6,manchestercity=1,chelsea=2),
 'uel':dict(manunited=1,liverpool=3,chelsea=2,tottenham=3),
 'conf':dict(chelsea=1),
 'cupwinners':dict(arsenal=1,manchestercity=1,chelsea=2,tottenham=1,manunited=1),
 'uefasuper':dict(manunited=1,liverpool=4,manchestercity=1,chelsea=2),
 'intercontinental':dict(manunited=1),
 'cwc':dict(manunited=1,liverpool=1,manchestercity=1,chelsea=2),
 'shield':dict(manunited=21,liverpool=16,arsenal=18,manchestercity=7,chelsea=4,tottenham=7)}
ORDER=[('facup','FA CUP'),('leaguecup','LEAGUE CUP'),('cl','CHAMPIONS LEAGUE'),('uel','EUROPA LEAGUE'),('conf','CONFERENCE LEAGUE'),('cupwinners',"CUP WINNERS' CUP"),('uefasuper','UEFA SUPER CUP'),('intercontinental','INTERCONTINENTAL CUP'),('cwc','CLUB WORLD CUP'),('shield','COMMUNITY SHIELD')]
clubs=[dict(code=c,name=n,color=col,badge=H+'/cb/'+c+'.png') for c,n,col in CL]
steps=[dict(name=nm,img=k,counts=N[k]) for k,nm in ORDER]
D=dict(brand=H+'/../ucl/brand.png',brandH=104,title='MOST ENGLISH CUP TROPHIES',fx=False,noNames=True,trophyDir=H+'/tdir',logos={},flags={},clubs=clubs,steps=steps,
  step=2.4,intro=.15,outro=1.2,barMax=40,barW=230,barMin=170,tileW=260,tx=835,tw=235,tmax=115,rh=196,pitch=232,row0=360,
  source='Wikipedia, to 2025-26. No league titles. Europa/Conference pics: illustrations.')
os.makedirs(H+'/out',exist_ok=True);dp=H+'/out/cups.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='players.html');a=sys.argv[1:]
if '--stills' in a:
    env['STILLS']=a[a.index('--stills')+1];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/events2.mjs',dp,H+'/out/cups_ev.json'],env=env,check=True)
subprocess.run(['node',T+'/render2.mjs',dp,H+'/out/cups_v.mp4'],env=env,check=True)
subprocess.run(['python3',T+'/players_sfx.py',H+'/out/cups_ev.json',H+'/out/cups.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/out/cups_v.mp4','-i',H+'/out/cups.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/out/b-cups.mp4'],check=True);print('wrote out/b-cups.mp4')
