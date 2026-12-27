"""Team of the Year 2026 ranking page (Mikey, 27 Dec 2026). Run in .recordings/toty26 (portraits and cand.json, made by get.py). Artifact 6be29651-c490-403f-9767-2c36deb6b2a1; his order is in its database, collection order, one doc per position."""
import json,os,io,base64,re,unicodedata
from PIL import Image
c=json.load(open('cand.json'));K=lambda s:re.sub('[^a-z]','',unicodedata.normalize('NFKD',s.replace('ø','o')).encode('ascii','ignore').decode().lower())
CL={'50137':'Roma','1652':'Tottenham','52914':'Chelsea','7889':'Liverpool','50037':'Bayern Munich','50051':'Real Madrid','52747':'PSG','50080':'Barcelona','52919':'Man City','52682':'Man United','79946':'Como','50136':'Napoli','52280':'Arsenal','50058':'AC Milan','50138':'Inter','59324':'Newcastle','50124':'Atlético Madrid','50125':'Athletic Club','2601105':'Brighton'}
P={};I={}
for n,v in c.items():
    v=[x for x in v if x[2][4]!='Cipriano'];k=K(n)
    g=['f/kayode.png'] if n=='Michael Kayode' else ['f/messi.png'] if n=='Lionel Messi' else [f'f/{a[0]}_{y}_{z}.jpg' for y,z,a in v]
    g=next(x for x in g if os.path.exists(x) and os.path.getsize(x)>3000)
    P[k]=[n,'Brentford' if n=='Michael Kayode' else 'Inter Miami' if n=='Lionel Messi' else CL[str(v[0][2][2])]]
    im=Image.open(g).convert('RGBA')
    if g[-3:]=='png':
        q=Image.new('RGBA',(int(im.width*1.3),)*2,(0,0,0,0));q.paste(im,(int(im.width*.15),int(im.width*.08)));im=q.crop((0,0,q.width,int(im.width*1.08))).resize((324,int(324*1.08/1.3)));q=Image.new('RGBA',(324,324),(0,0,0,0));q.paste(im,(0,0));im=q.crop((27,0,297,270)).resize((324,324))
    b=Image.new('RGBA',im.size,'white');b.alpha_composite(im);w=b.width;m=int(w*.08);b=b.crop((m,0,w-m,w-2*m)).convert('RGB').resize((144,144),Image.LANCZOS);o=io.BytesIO();b.save(o,'WEBP',quality=80);I[k]='data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()
L=[('LW','Left wing','Bradley Barcola,Luis Díaz,Yan Diomande,Désiré Doué,Khvicha Kvaratskhelia,Raphinha,Vinícius Júnior'),('ST','Striker','Ousmane Dembélé,Erling Haaland,Harry Kane,Kylian Mbappé,Raphinha,Lionel Messi,Lautaro Martínez,Donyell Malen,Julián Álvarez'),('RW','Right wing','Yan Diomande,Désiré Doué,Arda Güler,Lamine Yamal,Michael Olise,Lionel Messi,Ousmane Dembélé,Rayan Cherki'),
('CAM','Attacking midfield','Arda Güler,Jude Bellingham,Bruno Fernandes,Nico Paz,Lionel Messi,Martin Ødegaard,Dani Olmo,Rayan Cherki,Fermín López,Florian Wirtz'),('CM','Centre midfield','Elliot Anderson,Fabián Ruiz,João Neves,Scott McTominay,Pedri,Declan Rice,Adrien Rabiot,Dominik Szoboszlai,Vitinha,Martin Ødegaard,Federico Valverde'),('CDM','Defensive midfield','Elliot Anderson,João Neves,Joshua Kimmich,Declan Rice,Rodri,Vitinha,Moisés Caicedo'),
('LB','Left back',"Marc Cucurella,Federico Dimarco,Nuno Mendes,Nico O'Reilly,Lewis Hall,Riccardo Calafiori"),('CB','Centre back','Gabriel Magalhães,Aymeric Laporte,Marquinhos,Willian Pacho,Pau Cubarsí,William Saliba,Dayot Upamecano,Virgil van Dijk,Luka Vušković'),('RB','Right back','Konrad Laimer,Marcos Llorente,Achraf Hakimi,Michael Kayode,Jurriën Timber,Pedro Porro'),('GK','Goalkeeper','Unai Simón,Thibaut Courtois,David Raya,Gianluigi Donnarumma,Joan García')]
# Mikey's top 4s, 27 Dec 2026: the starting order. The rest follow as first listed.
START='''LW: 1. Khvicha Kvaratskhelia, 2. Luis Díaz, 3. Désiré Doué, 4. Vinícius Júnior
ST: 1. Harry Kane, 2. Kylian Mbappé, 3. Erling Haaland, 4. Raphinha
RW: 1. Lamine Yamal, 2. Lionel Messi, 3. Désiré Doué, 4. Michael Olise
CAM: 1. Arda Güler, 2. Jude Bellingham, 3. Bruno Fernandes, 4. Nico Paz
CM: 1. Federico Valverde, 2. João Neves, 3. Pedri, 4. Fabián Ruiz
CDM: 1. Declan Rice, 2. Rodri, 3. Elliot Anderson, 4. Moisés Caicedo
LB: 1. Marc Cucurella, 2. Federico Dimarco, 3. Nuno Mendes, 4. Nico O'Reilly
CB: 1. Gabriel Magalhães, 2. Willian Pacho, 3. Pau Cubarsí, 4. Virgil van Dijk
RB: 1. Achraf Hakimi, 2. Marcos Llorente, 3. Konrad Laimer, 4. Michael Kayode
GK: 1. Unai Simón, 2. Thibaut Courtois, 3. David Raya, 4. Joan García'''
for r in START.split('\n'):
    a,x=r.split(': ');x=[re.sub(r'^\d+\. ','',y) for y in x.split(', ')];i=next(i for i,q in enumerate(L) if q[0]==a);o=L[i][2].split(',');assert len(x)==4 and all(y in o for y in x),(a,x)
    L[i]=(a,L[i][1],','.join(x+[y for y in o if y not in x]))
Q=[dict(id=a,name=b,list=[K(x) for x in l.split(',')]) for a,b,l in L];assert all(k in P for q in Q for k in q['list']);assert {k for q in Q for k in q['list']}==set(P)
J=lambda o:json.dumps(o,ensure_ascii=False).replace('<','\\u003c');s=open('page.html').read()
os.makedirs('out',exist_ok=True);open('out/index.html','w').write(s.replace('/*PLAYERS*/',J(P)).replace('/*POS*/',J(Q)).replace('/*IMG*/',J(I)));print(len(P),sum(len(q['list']) for q in Q),os.path.getsize('out/index.html'))
