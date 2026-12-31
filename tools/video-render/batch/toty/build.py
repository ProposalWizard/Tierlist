# Team of the Year vote short. python3 build.py stills t1,t2 | python3 build.py
import json,os,sys,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));T=os.path.abspath(H+'/../../tally');TV=H+'/../transfers/v3'
M=json.load(open(H+'/meta.json'));MT=json.load(open(TV+'/meta.json'))
def tv(k):return dict(img=f'{TV}/out/{k}_A.png',f=MT[k+'_A'])
def mine(k):return dict(img=f'{H}/out/{k}.png',f=M[k])
# position key -> (label, slot index in POS of toty.html, candidates [(card name, source)]); source 'tv:key' = transfers/v3 cutout, 'mine:key' = toty/out cutout
POSITIONS={
'lw':('Left winger',8,[('Vinícius Júnior','tv:vinicius'),('Kvaratskhelia','mine:kvara'),('Luis Díaz','mine:diaz'),('Rafael Leão','mine:leao'),('Raphinha','mine:raphinha'),('Nico Williams','mine:nico')]),
# every striker on Mikey's Team of the Year 2026 page, in its order (31 Dec 2026)
'st':('Striker',9,[('Harry Kane','u:harrykane'),('Mbappé','u:kylianmbappe'),('Haaland','u:erlinghaaland'),('Raphinha','u:raphinha'),('Dembélé','u:ousmanedembele'),('Messi','u:lionelmessi'),('Lautaro','u:lautaromartinez'),('Malen','u:donyellmalen'),('Álvarez','u:julianalvarez')]),
'gk':('Goalkeeper',0,[('Alisson','mine:alisson'),('Courtois','mine:courtois'),('Donnarumma','mine:donnarumma'),('Emi Martínez','mine:emi'),('Joan García','mine:joang'),('Jan Oblak','mine:oblak')]),
}
# usage: python3 build.py <position> [stills t1,t2]
PK=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] in POSITIONS else 'lw'
ARGS=[x for x in sys.argv[1:] if x!=PK]
LABEL,SLOT,CL=POSITIONS[PK]
U26=H+'/../../../../.recordings/toty26/cut26';M26=json.load(open(U26+'/meta.json')) if os.path.exists(U26+'/meta.json') else {}      # official UEFA 2026/27 cutouts (faces26.py)
def src(s):
    w,k=s.split(':')
    if w=='u':return dict(img=os.path.abspath(f'{U26}/{k}.png'),f=M26[k])
    return tv(k) if w=='tv' else mine(k)
cands=[dict(n=n,club='',crest=None,**src(s)) for n,s in CL]
# quick nominees flash: names the community expects; photo where we already have a cutout
NOM=[('Vinícius Jr','vinicius'),('Yamal',None),('Olise','olise'),('Kane',None),('Pedri',None),('Pacho',None),('Mendes',None),('Haaland',None),('Mbappé',None),('Bellingham',None),('Rice',None),('Saka',None),('Dembélé',None),('Raphinha',None),('Kvaratskhelia',None),('Salah',None),('Cherki',None),('Palmer',None),('Musiala',None),('Rodri',None),('Van Dijk',None),('Saliba',None),('Hakimi',None),('Donnarumma',None),('Courtois',None),('Lewandowski','lewandowski'),('De Bruyne','kdb'),('Endrick','endrick'),('Watkins','watkins'),('Nusa','nusa')]
if M26:NOM=[(n,k) for n,k in [('Vinícius Jr','viniciusjunior'),('Yamal','lamineyamal'),('Olise','michaelolise'),('Kane','harrykane'),('Pedri','pedri'),('Pacho','willianpacho'),('Mendes','nunomendes'),('Haaland','erlinghaaland'),('Bellingham','judebellingham'),('Rice','declanrice'),('Dembélé','ousmanedembele'),('Kvaratskhelia','khvichakvaratskhelia'),('Cherki','rayancherki'),('Rodri','rodri'),('Van Dijk','virgilvandijk'),('Messi','lionelmessi'),('Saliba','williamsaliba'),('Hakimi','achrafhakimi'),('Donnarumma','gianluigidonnarumma'),('Courtois','thibautcourtois'),('Fernandes','brunofernandes'),('Vitinha','vitinha'),('Valverde','federicovalverde'),('Wirtz','florianwirtz'),('Raphinha','raphinha'),('Doué','desiredoue'),('Díaz','luisdiaz'),('Raya','davidraya'),('Güler','ardaguler'),('Mbappé','kylianmbappe')] if k in M26]      # all from the page, all with a photo
names=[]
for n,k in NOM:
    d=dict(n=n,img=None,f=None)
    if k:d.update(src('u:'+k) if M26 else tv(k))
    names.append(d)
if M26:have={c['img'] for c in cands};names=[n for n in names if n['img'] not in have][:15]      # Mikey: this part half as long (15 names, 2.55 s), and never the men about to be voted on
D=dict(zoomT=.7,font=os.path.abspath(H+'/../../../../.recordings/fonts/Poppins-ExtraBold.ttf'),brand=os.path.abspath(H+'/../ucl/brand.png'),col='#2f80ed',pos=LABEL,slot=SLOT,flashAt=3.4,flashPer=.17,names=names,cands=cands,cardAt=9.6,cardPer=.38)
D['voteAt']=D['flashAt']+len(names)*D['flashPer'];D['cardAt']=D['voteAt']+D['zoomT']+.5;D['ctaAt']=D['cardAt']+len(cands)*D['cardPer']+.35;D['dur']=D['ctaAt']+4.2
os.makedirs(H+'/out',exist_ok=True);dp=H+'/out/toty_'+PK+'.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='toty2.html')
if len(ARGS)>1:
    env['STILLS']=ARGS[1];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/render2.mjs',dp,H+'/out/toty_'+PK+'_v.mp4'],env=env,cwd=H+'/out',check=True)
SR=44100;y=np.zeros(int(SR*(D['dur']+1)))
def add(t,s):
    i=int(t*SR);y[i:i+len(s)]+=s[:len(y)-i]
def tick(f,l=.08,a=.4):
    n=int(SR*l);t=np.arange(n)/SR;return a*np.sin(2*np.pi*f*t)*np.exp(-t*35)
def whoosh(l=.32,a=.5):
    n=int(SR*l);x=np.random.RandomState(1).randn(n);k=np.hanning(n)**1.5;return a*np.convolve(x,np.ones(60)/60,'same')*k*3
def riser(T):
    n=int(SR*T);t=np.arange(n)/SR;u=t/T;f=170*np.exp(np.log(9)*u**1.6);ph=2*np.pi*np.cumsum(f)/SR
    return (.28*np.sin(ph)+.1*np.sin(2*ph))*(.1+.9*u**1.6)
for i in range(11):add(.7+i*.15,tick(520+i*40))          # slots pop in
add(.1,whoosh())
add(D['flashAt']-1.1,riser(1.1))
for i in range(len(names)):add(D['flashAt']+i*D['flashPer'],tick(700+(i%6)*90,.05,.3))
add(D['voteAt'],tick(988,.3,.5));add(D['voteAt']+.05,riser(.65)*.9);R0=D['voteAt']+D['zoomT'];add(R0-.12,whoosh(.55,.75))
tb=np.arange(int(SR*.5))/SR;add(R0,.75*np.sin(2*np.pi*(55*tb+30*(1-np.exp(-tb*18))/18*4))*np.exp(-tb*9))          # glow, fall in, thump as the vote page opens
add(D['flashAt']-.5,whoosh(.5,.35))
for i in range(len(cands)):add(D['cardAt']+i*D['cardPer'],tick(440+i*60,.12,.45));add(D['cardAt']+i*D['cardPer'],whoosh(.18,.3))
add(D['ctaAt'],tick(880,.25,.5))
y=np.clip(y/max(1e-6,np.abs(y).max())*.85,-1,1);w=wave.open(H+'/out/toty_'+PK+'.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
out=H+'/out/b-toty-'+PK+'.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/out/toty_'+PK+'_v.mp4','-i',H+'/out/toty_'+PK+'.wav','-c:v','copy','-af','loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True);print('wrote',out,D['dur'])
