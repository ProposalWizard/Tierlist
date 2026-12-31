"""Ballon d'Or ranking page: Mikey's 28 (31 Dec 2026). Run: python3 build.py"""
import json,io,base64,glob
from PIL import Image
S=json.load(open('players28.json'));T='../toty26/'
CUT={1467236:'cut/lamineyamal',1029063:'cut/michaelolise',1077894:'cut/judebellingham',701154:'cut/kylianmbappe',696679:'cut/raphinha',737066:'cut/erlinghaaland',660301:'cut/donyellmalen',1253890:'cut/ardaguler',654096:'cut/declanrice',1347574:'cut/nicopaz',675088:'cut/rodri',167008:'cand/pascalgross_1_2026_250029535',1404415:'cut/ferminlopez',795179:'cut/gabrielmagalhaes',1089691:'cut/elliotanderson',194165:'cut/harrykane',352879:'cand/h_14_2027_250053905.jpg',1134871:'cand/h_2019_2027_250123695.jpg',1363660:'cand/gianlucaprestianni_1_2026_250197866',1152455:'cut/florianwirtz',534670:'cut/martindegaard',1083323:'cut/pedri',692984:'cut/ousmanedembele',614384:'cand/maximilianmittelstadt_1_2027_250090766',254308:'cand/h_1_2027_250050319.jpg',540097:'cand/patrikschick_1_2026_250055110',1248482:'cand/antonionusa_1_2027_250163400',1021382:'cand/joaopedro_1_2026_250188541'}
CL={'Bayern München':'Bayern Munich','Brighton & Hove Albion':'Brighton','Manchester City':'Man City','Paris Saint-Germain':'PSG','Milan':'AC Milan','VfB Stuttgart':'Stuttgart','Bayer Leverkusen':'Leverkusen'}
# trophies won in calendar 2026, from each man's FotMob honours; only cups whose final was in 2026
TN={'World Cup':'World Cup','Champions League':'Champions League','Premier League':'Premier League','LaLiga':'La Liga','Bundesliga':'Bundesliga','Ligue 1':'Ligue 1','DFB Pokal':'German Cup','FA Cup':'FA Cup','EFL Cup':'League Cup','Coupe de France':'French Cup','Super Cup':'German Super Cup','Supercopa de España':'Spanish Super Cup','Community Shield':'Community Shield','UEFA Super Cup':'UEFA Super Cup','FIFA Intercontinental Cup':'Intercontinental Cup','Trophée des Champions':'French Super Cup'};OR=list(TN)
import cv2,numpy as np
P={};I={};L=[]
for o in S:
    k='p%d'%o['id'];L.append(k);t=sorted({n for n,_ in o['tr'] if n in TN},key=OR.index)
    P[k]=dict(n=o['name'],c=CL.get(o['club'],o['club']),s=o['season'],y=o['year'],t=[TN[x] for x in t],i=o['injury'] or '')
    f=T+CUT[o['id']];f=f if f.endswith('.jpg') else f+'.webp';a=Image.open(f).convert('RGBA')
    if f.endswith('.webp'):
        a=a.crop(a.getbbox());b=Image.new('RGB',a.size,'white');b.paste(a,(0,0),a);m=cv2.cvtColor(np.array(b),cv2.COLOR_RGB2BGR);d=cv2.FaceDetectorYN.create('../wn/yunet.onnx','',(m.shape[1],m.shape[0]),.5)
        q=d.detect(m)[1];x,y,w,h=max(q,key=lambda r:r[14])[:4];z=h*1.75;X=x+w/2-z/2;Y=max(0,y-h*.42);c=Image.new('RGBA',(int(z),int(z)),'white');c.paste(a,(int(-X),int(-Y)),a)
    else:
        c=Image.new('RGBA',a.size,'white');c.alpha_composite(a);w=c.width;m=int(w*.08);c=c.crop((m,0,w-m,w-2*m))
    q=io.BytesIO();c.convert('RGB').resize((176,176),Image.LANCZOS).save(q,'WEBP',quality=82);I[k]='data:image/webp;base64,'+base64.b64encode(q.getvalue()).decode()
s=open(T+'page.html').read()
def r(a,b,n=1):
    global s;assert s.count(a)>=1,a;s=s.replace(a,b)
r('Team of the Year 2026',"Ballon d'Or top 20")
a=s.index('<meta name="claude:search"');b=s.index('>',a)+1
s=s[:a]+'<meta name="claude:search" content="A football ranking board with 28 players to drag into order. The first 20 are highlighted in gold and the rest sit below a cut-off line. Each row shows the player photo, club, goals and assists this season and in 2026, and trophies. Also called a power ranking, player ranker or tier list.">'+s[b:]
r('--bg:#1d1166;--panel:#2a1c80;--row:#36279a','--bg:#0a2a9c;--panel:#0a2a9c;--row:#1c48cf');r('--mut:#c9c1f5','--mut:#d3e0ff');r('--dark:#24145c','--dark:#0b1b52')
r('Montserrat:wght@500;700;800;900','Poppins:wght@500;700;800');r('Montserrat','Poppins')
a=s.index('<p class="lead">');b=s.index('</p>',a);s=s[:a]+'<p class="lead">Drag the players into order, or use the arrows. The gold rows are your top 20, and the last 8 miss out. They start in the order you gave them. Season means 2026/27 so far, 2026 means the whole year, club and country. Every move saves, so just tell Claude when you are done.'+s[b:]
r('Copy my full order','Copy my order');r('Copy top 4s only','Copy top 20 only')
s=s.replace('<nav id="nav" aria-label="Positions"></nav>','<nav id="nav" style="display:none"></nav>');r('.wrap{max-width:1240px','.wrap{max-width:760px');r('@media(min-width:900px){.pitch{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}\n.pitch section[data-p=GK]{grid-column:2}}','')
r('section{background:var(--panel);border-radius:20px;padding:16px 12px 12px}','section{padding:16px 0 0}');r('html{scroll-padding-top:72px}','')
r('<h2>${p.name}<span>${p.list.length} players</span></h2>','')
r('const[n,c]=PLAYERS[k];return',"""const q=PLAYERS[k],n=q.n,w=(v,t)=>v+' '+t+(v==1?'':'s'),g=a=>`${w(a[1],'goal')}, ${w(a[2],'assist')}<span class="gm">, ${a[0]} games</span>`;return""")
r('<b>${n}</b><small>${c}</small>','<b>${n} <i>${q.c}</i></b><small>Season: ${g(q.s)}</small><small>2026: ${g(q.y)}</small>${q.t.length?`<small class="tr">Won: ${q.t.join(", ")}</small>`:""}${q.i?`<small class="inj">Out: ${q.i.toLowerCase()}</small>`:""}')
r('li small{display:block;font-size:13px','li i{font-style:normal;font-weight:500;font-size:14px;opacity:.85}li .tr,li .inj{font-weight:700}li small{display:block;font-size:13px')
r('26px 48px minmax(0,1fr) auto','30px 72px minmax(0,1fr) auto');r('li img{width:48px;height:48px','li img{width:72px;height:72px');r('li b{display:block;font-weight:800;font-size:15px','li b{display:block;font-weight:800;font-size:17px')
r('20px 42px minmax(0,1fr) auto','24px 56px minmax(0,1fr) auto');r('li img{width:42px;height:42px}','li img{width:56px;height:56px}li .gm{display:none}li i{display:block;font-size:13px}li .c{flex-direction:column}.c button{height:34px}.c .grip{height:40px}')
r('TOP=4','TOP=20');r('Outside the top 4','Outside the top 20');r("'toty26-'","'bdor26-'");r('PLAYERS[k][0]','PLAYERS[k].n')
r("BALLON" if 0 else "`TEAM OF THE YEAR 2026 (${n?'top 4s':'full order'})\\n`","`BALLON D'OR TOP 20${n?'':' (full order)'}\\n`");r("`${p.id}: `+","")
J=lambda o:json.dumps(o,ensure_ascii=False).replace('<','\\u003c')
open('index.html','w').write(s.replace('/*PLAYERS*/',J(P)).replace('/*POS*/',J([dict(id='BDOR',name='Ranking',list=L)])).replace('/*IMG*/',J(I)));print(len(P),len(s),[ (v['n'],v['t']) for v in P.values() if v['t']])
