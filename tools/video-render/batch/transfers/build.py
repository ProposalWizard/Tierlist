# Transfer-probability short (format of a Score 90 style clip, our own players' odds = ILLUSTRATIVE). python3 build.py [stills t1,t2]
import json,os,sys,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../..');T=R+'/tally';V=os.path.abspath(R+'/../../docs/marketing/videos')
from players import PL
BGOLD={'chelsea':'#1946a8','arsenal':'#d1202f','realmadrid':'#2b2f77','psv':'#e0212b','barcelona':'#1a3a8f','manunited':'#da291c','fenerbahce':'#14215a','atleticomadrid':'#c8102e','psg':'#12275c','milan':'#c8102e'}
# ILLUSTRATIVE odds (not real transfer news), made up for this video
ODDS={'kounde':[3,9,17,24],'vinicius':[2,5,11,15],'olise':[4,8,14,21],'kdb':[5,12,31,38],'haaland':[3,9,13,19],'aitnouri':[2,7,12,26],'richarlison':[4,9,15],'rfernandez':[3,6,10,16],'mazraoui':[5,11,22,33],'lisandro':[2,6,9,13],'nusa':[4,10,28],'abde':[3,5,8],'nico':[2,6,12],'raum':[3,9,18],'endrick':[2,7,12,25]}
ORDER=['kounde','vinicius','olise','kdb','haaland','aitnouri','richarlison','rfernandez','mazraoui','lisandro','nusa','abde','nico','raum','endrick']
FL=['#ffe14d','#4ade80','#ff9f1c','#ff4fa3','#ff3b30']
BG={'chelsea':('#2e66dc','#1a3f9a'),'arsenal':('#e5393f','#a8202a'),'realmadrid':('#2ba6c9','#14708c'),'psv':('#e5434b','#a82229'),'barcelona':('#c93d7e','#8c2159'),'manunited':('#e2393a','#a5201f'),'fenerbahce':('#2c4aa8','#18286b'),'atleticomadrid':('#dc443b','#a3231f'),'psg':('#2f5ab8','#17306e'),'milan':('#d8363c','#9c1d23')}
META=json.load(open(H+'/out/meta.json'))
ps=[]
for k in ORDER:
    raw,fn,ln,fc,tc,ha,hb,mode,bc=PL[k]
    ps.append(dict(first=fn,last=ln or '',from_=fc,to=tc,fromCrest=f'{H}/crests/{fc}.png',toCrest=f'{H}/crests/{tc}.png',bg=BG[tc][0],bg2=BG[tc][1],photoA=f'{H}/out/{k}_A.png',photoB=f'{H}/out/{k}_B.png',fa=META[k+'_A'],fb=META[k+'_B'],steps=ODDS[k],flash=FL))
for p in ps:p['from']=p.pop('from_')
D=dict(players=ps,per=2.5,intro=.2,outro=1.0,flashAt=1.25,flashLen=.5,ringAt=0,label='TRANSFER PROBABILITY',disclaimer='ILLUSTRATIVE ODDS · NOT REAL TRANSFER NEWS',brand=R+'/batch/ucl/brand.png',brandH=70)
dp=H+'/out/transfers.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='transfers.html')
if len(sys.argv)>2:
    env['STILLS']=sys.argv[2];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
sub=subprocess.run(['node',T+'/render2.mjs',dp,H+'/out/transfers_v.mp4'],env=env,cwd=H+'/out')
# sound: tick per ring step, whoosh per swipe, zap at kit swap
SR=44100;dur=D['intro']+len(ps)*D['per']+D['outro'];y=np.zeros(int(SR*dur)+SR)
def add(t,s):
    i=int(t*SR);y[i:i+len(s)]+=s[:len(y)-i]
def tick(f,l=.09):
    n=int(SR*l);t=np.arange(n)/SR;return .5*np.sin(2*np.pi*f*t)*np.exp(-t*38)
def whoosh():
    n=int(SR*.32);x=np.random.RandomState(1).randn(n);k=np.hanning(n)**1.5;b=np.convolve(x,np.ones(60)/60,'same');return .5*b*k*3
def zap():
    n=int(SR*.35);t=np.arange(n)/SR;return .45*np.sin(2*np.pi*(300+2500*t)*t)*np.exp(-t*6)
for i,p in enumerate(ps):
    t0=D['intro']+i*D['per']
    if i>0:add(t0-.02,whoosh())
    n=len(p['steps']);
    for j in range(n):add(t0+.3+(D['per']-.65)*(j/n),tick(660+90*j))
    add(t0+D['flashAt'],zap())
y=np.clip(y/ max(1e-6,np.abs(y).max())*.85,-1,1);w=wave.open(H+'/out/transfers.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
out=V+'/b-transfers.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/out/transfers_v.mp4','-i',H+'/out/transfers.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True);print('wrote',out)
