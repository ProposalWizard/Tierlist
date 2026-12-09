# Champions League top scorer v2: one scorer per season 1955/56-2025/26 with a photo. python3 clscorer/build2.py [--stills t1,t2]
import sys,os,json,subprocess,collections
H=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));sys.path.insert(0,H);sys.path.insert(0,os.path.join(H,'clscorer'))
import build as B
from winners import W
T=os.path.join(H,'..','tally');V=B.V
NAME={'partizan':'Partizan','manchesterunited':'Man United','realmadrid':'Real Madrid','reims':'Reims','benfica':'Benfica','nurnberg':'Nurnberg','acmilan':'Milan','ferencvaros':'Ferencvaros','anderlecht':'Anderlecht','leeds':'Leeds','panathinaikos':'Panathinaikos','ujpest':'Ujpest','bayern':'Bayern','ararat':'Ararat','gladbach':'Monchengladbach','grasshopper':'Grasshopper','ajax':'Ajax','juventus':'Juventus','dinamominsk':'Dinamo Minsk','goteborg':'IFK Goteborg','redstar':'Red Star','porto':'Porto','psv':'PSV','marseille':'Marseille','tirol':'Tirol','werder':'Werder Bremen','psg':'PSG','atletico':'Atletico Madrid','dynamokyiv':'Dynamo Kyiv','monaco':'Monaco','barcelona':'Barcelona','dortmund':'Dortmund','mancity':'Man City'}
clubs={};seas=[];cnt=collections.Counter()
for k,w in enumerate(W):
    n=NAME[w[2]];sl=B.slug(n)
    if sl not in clubs:clubs[sl]=B.ent(n,None,None)
    cnt[sl]+=1
    y=int(w[0][:4]);seas.append(dict(y=f'{y}/{(y+1)%100:02d}',w=sl,p=w[1],img=f'{H}/clscorer/final/{k:02d}.jpg'))
from PIL import Image
os.makedirs(f'{H}/out/b2',exist_ok=True)
for sl,c in clubs.items():
    im=Image.open(c['badge']).convert('RGBA');bb=im.getchannel('A').getbbox()
    if bb:
        im=im.crop(bb);m=max(im.size);o=Image.new('RGBA',(m,m),(0,0,0,0));o.paste(im,((m-im.width)//2,(m-im.height)//2));im=o.resize((256,256),Image.LANCZOS)
    q=f'{H}/out/b2/{sl}.png';im.save(q);c['badge']=q
tr=os.path.join(V,B.TROPH['boot'])
speed=float(os.environ.get('SPEED','1'))
D=dict(title="CHAMPIONS LEAGUE",trophy=tr,bmax=max(cnt.values()),endWord="MOST TOP SCORERS",mode='tray',clubs=clubs,seasons=seas,source="Champions League/European Cup top scorer each season 1955/56 to 2025/26, one per season (ties: fewest club matches, then fewest penalties). RSSSF, Wikipedia.",tscale=.78,speed=speed,photoX=745,photoY=258,trophyX=972,trophyY=250,bgImg=f'{H}/ucl/bg.png',brandImg=f'{H}/ucl/brand.png',title2='TOP SCORER EVERY SEASON',titleSize=58,bannerX=345,fastN=50,fastK=1.07)
os.makedirs(f'{H}/out',exist_ok=True);dp=f'{H}/out/clscorer2.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='cl.html');i='clscorer2'
a=sys.argv[1:]
if '--stills' in a:
    env['STILLS']=a[a.index('--stills')+1];subprocess.run(['node',f'{T}/render2.mjs',dp,'/dev/null'],env=env,cwd=f'{H}/out',check=True);sys.exit()
subprocess.run(['node',f'{T}/ev.mjs',dp,f'{H}/out/{i}_ev.json'],check=True)
subprocess.run(['python3',f'{T}/cl_sfx.py',f'{H}/out/{i}_ev.json',f'{H}/out/{i}.wav'],check=True,capture_output=True)
subprocess.run(['node',f'{T}/render2.mjs',dp,f'{H}/out/{i}_v.mp4'],env=env,check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{H}/out/{i}_v.mp4','-i',f'{H}/out/{i}.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',f'{V}/b-clscorer.mp4'],check=True)
print('OK',max(cnt.values()))
