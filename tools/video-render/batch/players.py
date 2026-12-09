# Player trophy races (players.html engine). python3 players.py five|mvr
import json,sys,os,subprocess
from PIL import Image,ImageDraw,ImageFont
H=os.path.dirname(os.path.abspath(__file__));T=os.path.join(H,'..','tally');V=os.path.abspath(os.path.join(H,'..','..','..','docs','marketing','videos'))
SEAS=[f'{y}/{(y+1)%100:02d}' for y in range(2003,2026)]
def tile(name,flag,col,out):
    p=f'{H}/flags/{flag}.png'
    if not os.path.exists(p):subprocess.run(['curl','-sf','-o',p,f'https://flagcdn.com/w320/{flag}.png'],check=True)
    fg=Image.open(p).convert('RGBA');t=Image.new('RGBA',(300,330),(0,0,0,0));fg=fg.resize((300,int(300*fg.size[1]/fg.size[0])));t.paste(fg,(0,0))
    d=ImageDraw.Draw(t);d.rectangle((0,fg.size[1],300,330),fill=(20,16,60,255));fs=84
    while fs>30:
        f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',fs)
        if d.textlength(name,font=f)<284:break
        fs-=4
    d.text((150,fg.size[1]+(330-fg.size[1])/2),name,fill='white',font=f,anchor='mm');t.save(out);return out
def run(key,D,secs):
    dp=f'{H}/out/{key}.json';json.dump(D,open(dp,'w'))
    env=dict(os.environ,HTML='players.html')
    if secs:env['STILLS']=secs;subprocess.run(['node',f'{T}/render2.mjs',dp,'/dev/null'],env=env,cwd=f'{H}/out');return
    subprocess.run(['node',f'{T}/events2.mjs',dp,f'{H}/out/{key}_ev.json'],env=env,check=True)
    subprocess.run(['node',f'{T}/render2.mjs',dp,f'{H}/out/{key}_v.mp4'],env=env,check=True)
    subprocess.run(['python3',f'{T}/players_sfx.py',f'{H}/out/{key}_ev.json',f'{H}/out/{key}.wav'],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{H}/out/{key}_v.mp4','-i',f'{H}/out/{key}.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',f'{V}/b-{key}.mp4'],check=True);print('OK',key)
# season -> trophies won (team), from 2003/04 to 2025/26. International trophies go in the season they ended.
FIVE={'MES':dict(n='MESSI',f='ar',c='#4aa3e8',t=[0,1,3,1,0,4,4,3,4,1,1,3,4,2,2,2,0,2,2,3,2,1,1]),
 'RON':dict(n='RONALDO',f='pt',c='#e0302a',t=[1,0,1,1,3,3,0,1,1,1,2,2,2,4,4,3,1,2,0,0,1,1,1]),
 'NEY':dict(n='NEYMAR',f='br',c='#2fb35a',t=[0,0,0,0,0,0,1,3,1,2,1,3,4,3,4,2,4,2,1,2,2,1,0]),
 'BEN':dict(n='BENZEMA',f='fr',c='#3b5bdb',t=[0,1,2,2,3,0,0,1,1,1,2,2,1,4,4,1,2,0,4,3,0,2,0]),
 'INI':dict(n='INIESTA',f='es',c='#e8a317',t=[0,1,3,1,1,3,5,3,5,1,1,3,4,2,2,0,2,0,0,0,0,0,0],ret=21)}
IMG=['facup','laliga','cl','pl','cl','cl','worldcup','cl','euros','laliga','cl','cl','cl','cl','cl','laliga','laliga','copa','cl','worldcup','copa','ligue1','ligue1']
def five(secs=None,flags=False,key='five'):
    import sys;sys.path.insert(0,f'{H}/honours');import five as F
    A=f'{V}/c24-five-assets';ren={'liga':'laliga','ucl':'cl','seriea':'serie_a'}
    NM={'MES':('MESSI','#4aa3e8','messi'),'RON':('RONALDO','#e0302a','ronaldo'),'NEY':('NEYMAR','#2fb35a','neymar'),'BEN':('BENZEMA','#3b5bdb','benzema'),'INI':('INIESTA','#e8a317','iniesta')}
    clubs=[dict(code=k,name=v[0],color=v[1],badge=f'{A}/players/{v[2]}.png') for k,v in NM.items()]
    logos={f[:-4]:f'{A}/logos/{f}' for f in os.listdir(f'{A}/logos')}
    steps=[];SEAS=['2002/03']+F.SEAS
    ALLX={k:([['supertaca']] if k=='RON' else [[]])+F.ALL[k] for k in NM}
    CLX={k:[{'MES':'fcbarcelona','RON':'sportingcp','NEY':'santos','BEN':'olympiquelyonnais','INI':'fcbarcelona'}[k]]+F.CLUBS[k] for k in NM}
    for i in range(24):
        im={k:[ren.get(x,x) for x in ALLX[k][i]] for k in NM if ALLX[k][i]}
        cl={k:dict(logo=CLX[k][i],name='') for k in NM if CLX[k][i]}
        st=dict(name=SEAS[i],img=next(iter(im.values()))[0] if im else 'cl',imgs=im,counts={k:len(v) for k,v in im.items()},club=cl)
        if i<4:st['sp']=1.32
        steps.append(st)
    D=dict(title='MOST TROPHIES',fx=True,noNames=True,trophyDir=f'{A}/trophies',logos=logos,clubs=clubs,steps=steps,step=2.5,intro=.15,outro=6,barMax=46,barW=230,barMin=170,tileW=260,tx=835,tw=235,tmax=115,retired={'INI':22},hold=.4,speed=1.08,
      source='Senior team trophies won by season, 2002/03 to 2025/26 (Wikipedia honours lists; summer tournaments count in the season just ended). Iniesta retired in 2024.')
    if flags:
        D['flags']={k:f'{H}/flags/{v}.png' for k,v in (('MES','ar'),('RON','pt'),('NEY','br'),('BEN','fr'),('INI','es'))}
    run(key,D,secs)
MI=[0,0,0,0,0,1,5,2,5,3,1,1,2,2,2,3,3,3,1,2,2,1,2]
RI=[0,0,0,0,3,3,1,2,0,1,4,5,1,4,4,0,0,2,0,0,1,1,0]
def mvr(secs=None):
    P='/home/user/Tierlist/docs/marketing/videos/c14-player-goals-v2-assets/players/'
    clubs=[dict(code='MES',name='MESSI',color='#4aa3e8',badge=P+'messi_face.png'),dict(code='RON',name='RONALDO',color='#e0302a',badge=P+'ronaldo_face.png')]
    steps=[]
    for i in range(23):
        tc={k:FIVE[k]['t'][i] for k in ('MES','RON') if FIVE[k]['t'][i]};ic={k:v for k,v in (('MES',MI[i]),('RON',RI[i])) if v}
        if tc:steps.append(dict(name=SEAS[i]+'\nTROPHIES',img=IMG[i],counts=tc))
        if ic:steps.append(dict(name=SEAS[i]+'\nAWARDS',img='ballon',counts=ic))
    D=dict(title='MESSI vs RONALDO: TROPHIES + AWARDS',trophyDir=f'{H}/trophies',clubs=clubs,steps=steps,step=1.9,intro=1.0,outro=6,barMax=90,barW=560,barMin=110,hold=.3,
      rh=300,pitch=380,row0=520,
      source="Team trophies plus major individual awards (Ballon d'Or, FIFA best player, Golden Shoe, league and Champions League top scorer, Puskas, World Cup Golden Ball, UEFA best player, MLS MVP), 2003/04 to 2025/26.")
    run('mvr',D,secs)
if __name__=='__main__':
    a=sys.argv[1:];secs=a[a.index('--stills')+1] if '--stills' in a else None
    if a[0]=='fiveflag':five(secs,True,'fiveflag')
    else:globals()[a[0]](secs)
