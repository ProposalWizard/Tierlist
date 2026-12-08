# python3 build.py <id> [--stills]  -> docs/marketing/videos/b-<id>.mp4 (cl.html engine, tray mode, synthetic sound)
import json,sys,os,re,subprocess,unicodedata
from PIL import Image,ImageDraw,ImageFont
import specs
H=os.path.dirname(os.path.abspath(__file__));T=os.path.join(H,'..','tally');V=os.path.abspath(os.path.join(H,'..','..','..','docs','marketing','videos'))
TROPH={'pl':'c08-english-trophies-assets/trophies/pl.png','facup':'c08-english-trophies-assets/trophies/facup.png','leaguecup':'c08-english-trophies-assets/trophies/leaguecup.png',
 'laliga':'c02-laliga-trophies-assets/trophies/laliga.png','serie_a':'c11-italian-trophies-assets/trophies/serie_a.png','bundesliga':'c12-german-trophies-assets/trophies/bundesliga.png',
 'uefa_cup':'c08-english-trophies-assets/trophies/uefa_cup.png','cwc':'c08-english-trophies-assets/trophies/cwc.png','boot':'c23-pl-golden-boot-assets/trophies/boot.png','cl':'c22-cl-history-assets/trophies/cl.png'}
FLAG={'Uruguay':'uy','Italy':'it','Germany':'de','Brazil':'br','England':'gb-eng','Argentina':'ar','France':'fr','Spain':'es','Czechoslovakia':'cz','Netherlands':'nl','Denmark':'dk','Greece':'gr','Portugal':'pt','Peru':'pe','Paraguay':'py','Bolivia':'bo','Colombia':'co','Chile':'cl','Egypt':'eg','Ethiopia':'et','Ghana':'gh','DR Congo':'cd','Sudan':'sd','Congo':'cg','Morocco':'ma','Nigeria':'ng','Cameroon':'cm','Algeria':'dz','Ivory Coast':'ci','South Africa':'za','Tunisia':'tn','Zambia':'zm','Senegal':'sn','Hungary':'hu','Poland':'pl','Russia':'ru','Bulgaria':'bg','Croatia':'hr','Scotland':'gb-sct','Northern Ireland':'gb-nir','Liberia':'lr','Ukraine':'ua','Czechia':'cz','Wales':'gb-wls'}
SHORT={'Eintracht Frankfurt':'FRANKFURT','Eintracht Braunschweig':'BRAUNSCHWEIG','Borussia Dortmund':'DORTMUND','Monchengladbach':"M'GLADBACH",'Atletico Madrid':'ATLETICO','Sheffield Wednesday':'SHEFF WED','Sheffield United':'SHEFF UTD','Blackburn Rovers':'BLACKBURN','Nottingham Forest':'FOREST','Werder Bremen':'BREMEN','Oxford University':'OXFORD UNI','Blackburn Olympic':'BLACKBURN OLY','Old Carthusians':'OLD CARTHUSIANS','Velez Sarsfield':'VELEZ','Argentinos Juniors':'ARGENTINOS','Atletico Nacional':'ATL. NACIONAL','Atletico Mineiro':'ATL. MINEIRO','Roubaix-Tourcoing':'ROUBAIX','Sparta Rotterdam':'SPARTA','Kaiserslautern':'K\'LAUTERN','Saint-Etienne':'ST-ETIENNE','Vasco da Gama':'VASCO'}
def slug(s):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower())
def colour(p):
    im=Image.open(p).convert('RGBA').resize((64,64));best=None;cnt={}
    for r,g,b,a in im.getdata():
        if a<200:continue
        mx,mn=max(r,g,b),min(r,g,b)
        if mx>235 and mn>200 or mx<40:continue
        k=(r//32,g//32,b//32);cnt[k]=cnt.get(k,0)+1+(mx-mn)/40
    if not cnt:return '#6256d9'
    k=max(cnt,key=cnt.get);r,g,b=[c*32+16 for c in k]
    m=max(r,g,b);
    if m<110:f=110/max(m,1);r,g,b=[min(255,int(c*f)) for c in (r,g,b)]
    return '#%02x%02x%02x'%(r,g,b)
def initials(name,out):
    im=Image.new('RGBA',(256,256),(0,0,0,0));d=ImageDraw.Draw(im);d.ellipse((8,8,248,248),fill=(40,40,70),outline=(255,255,255),width=10)
    w=''.join(x[0] for x in name.replace('-',' ').split()[:3]).upper()
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',110 if len(w)<3 else 78);d.text((128,132),w,fill='white',font=f,anchor='mm');im.save(out)
def ussr(out):
    im=Image.new('RGBA',(320,213),(204,0,0,255));d=ImageDraw.Draw(im);d.text((40,30),'☭',fill=(255,215,0),font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',70));im.save(out)
def ent(name,flags,fl2=None):
    if fl2:
        p=f'{H}/flags/{slug(fl2)}.png'
        if not os.path.exists(p):
            if fl2=='Soviet Union':ussr(p)
            else:subprocess.run(['curl','-sf','-o',p,f'https://flagcdn.com/w320/{FLAG[fl2]}.png'],check=True)
        q=f'{H}/flags/n_{slug(name)}.png'
        if not os.path.exists(q):
            fg=Image.open(p).convert('RGBA');t=Image.new('RGBA',(300,300),(0,0,0,0));fg=fg.resize((300,int(300*fg.size[1]/fg.size[0])));t.paste(fg,(0,0))
            d=ImageDraw.Draw(t);d.rectangle((0,fg.size[1],300,300),fill=(20,16,60,255))
            sur=name.split()[-1] if len(name.split())>1 and name.split()[-2].lower() not in('di','van','de') else ' '.join(name.split()[-2:]) if len(name.split())>1 else name
            sur='CRISTIANO' if name=='Cristiano Ronaldo' else sur.upper();fs=90
            while fs>30:
                f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',fs)
                if d.textlength(sur,font=f)<280:break
                fs-=4
            d.text((150,fg.size[1]+(300-fg.size[1])/2),sur,fill='white',font=f,anchor='mm');t.save(q)
        return dict(name=name.upper(),color=colour(p),badge=q)
    if flags:
        p=f'{H}/flags/{slug(name)}.png'
        if not os.path.exists(p):
            if name=='Soviet Union':ussr(p)
            else:subprocess.run(['curl','-sf','-o',p,f'https://flagcdn.com/w320/{FLAG[name]}.png'],check=True)
    else:
        p=f'{H}/badges/{slug(name)}.png'
        if not os.path.exists(p):initials(name,p)
    K=json.load(open(f'{H}/colours.json'));return dict(name=SHORT.get(name,name).upper(),color=K.get(slug(name)) or colour(p),badge=p)
def build(i,stills=False):
    s=specs.S[i];fl=s.get('flags');clubs={};seas=[]
    for y,n in s['s']:
        n,_,p=n.partition('|');k=slug(n)
        if k not in clubs:clubs[k]=ent(n,fl,p if s.get('players') else None)
        if s.get('players'):p=''
        lab=f'{y}/{(y+1)%100:02d}' if s['kind']=='season' else str(y)
        e=dict(y=lab,w=k)
        if p:e['p']=p
        seas.append(e)
    tr=s['trophy'];tp=os.path.join(V,TROPH[tr]) if tr in TROPH else f'{H}/trophies/{tr}.png'
    D=dict(title=s['title'],trophy=tp,bmax=s['bmax'],endWord=s['end'],mode='tray',clubs=clubs,seasons=seas,source=s['src'],tscale=s.get('tscale',1.25),speed=s.get('speed',1))
    os.makedirs(f'{H}/out',exist_ok=True);dp=f'{H}/out/{i}.json';json.dump(D,open(dp,'w'))
    env=dict(os.environ,HTML='cl.html')
    if stills:
        env['STILLS']=stills;subprocess.run(['node',f'{T}/render2.mjs',dp,'/dev/null'],env=env,cwd=f'{H}/out',check=True);return
    subprocess.run(['node',f'{H}/../tally/ev.mjs',dp,f'{H}/out/{i}_ev.json'],check=True)
    subprocess.run(['python3',f'{T}/cl_sfx.py',f'{H}/out/{i}_ev.json',f'{H}/out/{i}.wav'],check=True,capture_output=True)
    subprocess.run(['node',f'{T}/render2.mjs',dp,f'{H}/out/{i}_v.mp4'],env=env,check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{H}/out/{i}_v.mp4','-i',f'{H}/out/{i}.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',f'{V}/b-{i}.mp4'],check=True)
    print('OK',i)
if __name__=='__main__':
    a=sys.argv[1:];st=None
    if '--stills' in a:st=a[a.index('--stills')+1];a=a[:a.index('--stills')]
    for i in a:build(i,st)
