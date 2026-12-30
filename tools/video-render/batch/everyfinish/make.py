# EVERY FINISH, league version: one club's league position for every season 2001 to 2026.
# python3 batch/everyfinish/make.py <club-slug> [stills]     (config: batch/everyfinish/clubs/<club-slug>.json)
# Read batch/everyfinish/HANDOFF_LEAGUE.md first. Output: .recordings/everyfinish/<slug>.mp4
import json,os,subprocess,sys,numpy as np,wave
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(os.path.join(HERE,'..','..'));REPO=os.path.abspath(os.path.join(R,'..','..'));T=os.path.join(R,'tally')
slug=sys.argv[1];C=json.load(open(f'{HERE}/clubs/{slug}.json'));W=f'{HERE}/work/{slug}';os.makedirs(W,exist_ok=True)
POS={int(k):v for k,v in C['positions'].items()}
assert sorted(POS)==list(range(2001,2027)),'need one position for each year 2001..2026'
# a value is a top-flight position (int) or [division, position] for a season in a lower division
assert all((1<=p<=C['maxPos']) if isinstance(p,int) else (p[0]>=2 and p[1]>=1) for p in POS.values())
# ---- crest: badge on a white disc (small) + white silhouette (big background mark)
src=W+'/badge.png'
if not os.path.exists(src):subprocess.run(['curl','-sfL','-o',src,f"https://a.espncdn.com/i/teamlogos/soccer/500/{C['espn']}.png"],check=True)  # ESPN 500 px crest, needs the club's ESPN team id
im=Image.open(src).convert('RGBA')
s=256;plate=Image.new('RGBA',(s,s),(0,0,0,0));ImageDraw.Draw(plate).ellipse((0,0,s-1,s-1),fill=(255,255,255,255))
c=im.resize((int(s*.86),int(s*.86)),Image.LANCZOS);plate.alpha_composite(c,((s-c.width)//2,(s-c.height)//2));plate.save(W+'/crest.png')
a=np.array(im.resize((1500,1500),Image.LANCZOS));a[...,:3]=255
# every badge keeps its inner detail (light parts drop out, dark parts draw the mark), Mikey 30 Dec 2026: a flat shape is wrong.
# Only a badge that is already readable as one plain colour (Liverpool, Tottenham, Forest, Juventus, Schalke) sets "flatMark": true in its config
# "markFrom": "r" / "g" / "b" draws the mark from one colour of the badge when its parts are equally light (Aston Villa's yellow lion on pale blue: "b")
if not C.get('flatMark'):
    px=np.array(im.resize((1500,1500),Image.LANCZOS).convert('RGB')).astype(float)/255;lum=px[...,'rgb'.index(C['markFrom'])] if C.get('markFrom') else px.mean(2);solid=a[...,3]>200
    if solid.mean()<=.55:lo,hi=np.percentile(lum[solid],[3,97]);lum=np.clip((lum-lo)/max(.25,hi-lo),0,1)   # smaller badges: full contrast
    a[...,3]=(a[...,3]*(1-lum)**.7).astype('uint8')
Image.fromarray(a).save(W+'/crest_big.png')
# ---- timing (perfected on Liverpool, Mikey 15 Dec 2026): bar starts 0.1 s in, 2.0975 s per row, ends 2 s after the winner row
rows=[dict(y=y,p=p) if isinstance(p,int) else dict(y=y,p=p[1],div=p[0]) for y,p in sorted(POS.items())]
D=dict(club=C['name'],league=C['league'],**{'from':2001,'to':2026},maxPos=C['maxPos'],euro=C['euro'],rows=rows,t0=.1,per=2.0975,grow=.95,endHold=.86,hue=C.get('hue',0),sat=C.get('sat'),
 crest=W+'/crest.png',crestBig=W+'/crest_big.png',own=True,brand=R+'/batch/ucl/brand.png',title=C['name'],title2=C['title2'])
json.dump(D,open(W+'/data.json','w'))
if len(sys.argv)>2:
    subprocess.run(f'cd {T} && HTML=rows_finish.html STILLS={sys.argv[2]} node render2.mjs {W}/data.json /tmp/x.mp4',shell=True);sys.exit()
# ---- sound (own): soft pad bed + per-row swish/thump/ding + winner chord. Seed 5, same for every club.
SR=44100;dur=D['t0']+len(rows)*D['per']+D['endHold'];N=int(dur*SR);y=np.zeros(N);rng=np.random.default_rng(5)
def add(t0,x,v=1.):
    i=int(t0*SR);j=min(N,i+len(x))
    if 0<=i<N:y[i:j]+=v*x[:j-i]
def tone(f,L,v=1,r=.2):
    t=np.arange(int(L*SR))/SR;return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(t/.004,1)*np.exp(-t/r)*v
def lp(x,k):return np.convolve(x,np.ones(k)/k,'same')
def swish(L,v):
    x=lp(rng.standard_normal(int(L*SR)),12);t=np.linspace(0,1,len(x));return x*np.sin(np.pi*t)**1.5*v
def thump(v):
    t=np.arange(int(.3*SR))/SR;f=130*np.exp(-t*14)+50;return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.09)*v
t=np.arange(N)/SR
for f,v in((110,.05),(164.8,.035),(220,.03)):y+=v*np.sin(2*np.pi*f*t)*(0.7+0.3*np.sin(2*np.pi*t/2.3))
for k in range(int(dur/.575)):add(k*.575,tone(55,.3,.10,.12))
for i,r in enumerate(rows):
    t0=D['t0']+i*D['per'];p=r['p']
    add(t0,swish(D['grow']*.9,.35));add(t0+D['grow'],thump(.6))
    n=[0,392,330,294,262,247,220,196,185,175,165,156,147,139,131,124,117,110,104][min(p,18)]
    if 'div' in r:add(t0+D['grow']+.02,tone(98,.4,.22,.14))  # other division: one low dull note, no ding
    else:add(t0+D['grow']+.02,tone(n*2,.5,.30,.16))
    if p==1 and 'div' not in r:
        for f in(523,659,784,1047):add(t0+D['grow']+.05,tone(f,1.2,.16,.5))
        add(t0+D['grow'],swish(.5,.5))
for f in(392,523,659,784):add(D['t0']+len(rows)*D['per']+.1,tone(f,2.6,.14,1.2))
y=y/np.max(np.abs(y))*.8;w=wave.open(W+'/a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
os.makedirs(REPO+'/.recordings/everyfinish',exist_ok=True);out=f'{REPO}/.recordings/everyfinish/{slug}.mp4'
n=int(np.ceil(dur*30));P=3;ps=[subprocess.Popen(['node','render2.mjs',W+'/data.json',f'{W}/v{k}.mp4'],cwd=T,env=dict(os.environ,HTML='rows_finish.html',FROM=str(n*k//P),TO=str(n*(k+1)//P))) for k in range(P)]   # three parts at once
assert not any([p.wait() for p in ps]);open(W+'/parts.txt','w').write(''.join(f"file '{W}/v{k}.mp4'\n" for k in range(P)))
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','concat','-safe','0','-i',W+'/parts.txt','-i',W+'/a.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True)
for k in range(P):os.remove(f'{W}/v{k}.mp4')
print(out)
