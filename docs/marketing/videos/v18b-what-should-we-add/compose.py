# v18b compose: two real takes from one seeded match -> 1080x1920 frames with crops/punch-ins, slow-mo + freeze on the goal,
# CS-2 overlay (overlay.html), the end card, and a full sound bed (the game's own sfx in public/sfx). usage:
#   python3 compose.py WORK plan      -> WORK/plan.json (overlay times)      then: node overlay.cjs WORK 0 N
#   python3 compose.py WORK frames    -> WORK/frames/fNNNNN.jpg
#   python3 compose.py WORK audio     -> WORK/mix.wav (about -14 LUFS)
import sys,os,json,math,subprocess,glob,numpy as np,soundfile as sf
from PIL import Image,ImageDraw
V=sys.argv[1]; MODE=sys.argv[2]; REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),"../../../.."))
FPS=30; SW,SH=780,1688; OW,OH,OY=1080,1360,560; AR=OH/OW
# ---- timeline (output seconds) -> (take, source seconds)
A_END=4.9; K0=A_END; SLOW0=K0+3.25; SLOW_RATE=0.3; KS=3.25; KG=3.633   # KG: the frame the ball crosses the line, under the keeper, at the far post
SLOW1=SLOW0+(KG-KS)/SLOW_RATE; FRZ1=SLOW1+0.45; K2=FRZ1; CEL0=K2+(4.8-KG); PLAY_END=CEL0+4.0; END=PLAY_END+2.8
def src(t):
    if t<A_END: return "A",t
    if t<SLOW0: return "K",t-K0
    if t<SLOW1: return "KS",KS+(t-SLOW0)*SLOW_RATE
    if t<FRZ1: return "K",KG
    return "K",KG+(t-K2)
ease=lambda p:0.5-0.5*math.cos(math.pi*min(1,max(0,p)))
def mix(a,b,p): p=ease(p); return tuple(a[i]+(b[i]-a[i])*p for i in range(3))
DEF=(390,491,780); CARD=(390,600+491,780)
TRACK=[(4.8,450,795),(5.3,420,795),(5.8,390,800),(6.3,330,822),(6.8,288,838),(7.3,240,852),(7.8,200,862),(8.3,165,864),(8.8,150,864)]
def track(s):
    for (t0,x0,y0),(t1,x1,y1) in zip(TRACK,TRACK[1:]):
        if s<=t1: p=(s-t0)/(t1-t0); return (x0+(x1-x0)*p,y0+(y1-y0)*p+40)
    return (TRACK[-1][1],TRACK[-1][2]+40)
def crop(t):
    tk,s=src(t)
    if tk=="A":
        r=CARD if 0.85<=s<1.6 else DEF
        if s>=3.3: r=mix(DEF,(520,330,520),(s-3.3)/0.6)
        return r
    if t<SLOW0:
        r=CARD if 0.85<=s<1.6 else DEF
        if s>=2.6: r=mix(DEF,(440,300,420),(s-2.6)/0.65)
        return r
    if t<FRZ1: return mix((440,300,420),(480,250,300),(t-SLOW0)/(FRZ1-SLOW0))
    if s<4.8: return mix((480,250,300),DEF,(t-K2)/0.5)
    cx,cy=track(s); return mix(DEF,(cx,cy,380),(s-4.8)/0.6)
def rect(r):
    cx,cy,w=r; h=w*AR; cx=min(max(cx,w/2),SW-w/2); cy=min(max(cy,h/2),SH-h/2); return (cx-w/2,cy-h/2,cx+w/2,cy+h/2)
if MODE=="plan":
    json.dump({"overlay":{"saved":3.72,"goal":SLOW1+0.15,"popHold":1.3,"heart":[CEL0+0.3,PLAY_END]},"play_end":PLAY_END,"end":END,
               "marks":{"slow0":SLOW0,"slow1":SLOW1,"frz1":FRZ1,"cel0":CEL0}},open(V+"/plan.json","w"),indent=1)
    print("play",round(PLAY_END,3),"total",round(END,3)); sys.exit()
if MODE=="frames":
    os.makedirs(V+"/src/A",exist_ok=True); os.makedirs(V+"/src/K",exist_ok=True); os.makedirs(V+"/src/KS",exist_ok=True); os.makedirs(V+"/frames",exist_ok=True)
    if not glob.glob(V+"/src/A/*.jpg"):
        subprocess.run(["ffmpeg","-v","error","-i",V+"/take-save.mp4","-vf","fps=30","-q:v","2",V+"/src/A/%05d.jpg"],check=True)
        subprocess.run(["ffmpeg","-v","error","-i",V+"/take-goal.mp4","-vf","fps=30","-q:v","2",V+"/src/K/%05d.jpg"],check=True)
        # slow-mo source: motion-interpolated to 100 fps between 3.15 and 3.70 s
        subprocess.run(["ffmpeg","-v","error","-ss","3.15","-t","0.6","-i",V+"/take-goal.mp4","-vf","minterpolate=fps=100:mi_mode=mci:mc_mode=aobmc:me_mode=bidir","-q:v","2",V+"/src/KS/%05d.jpg"],check=True)
    def frame(tk,s):
        if tk=="KS": i=int(round((s-3.15)*100))+1; f=f"{V}/src/KS/{i:05d}.jpg"
        else: i=int(round(s*30))+1; f=f"{V}/src/{tk}/{i:05d}.jpg"
        if not os.path.exists(f): f=sorted(glob.glob(f"{V}/src/{tk}/*.jpg"))[-1]
        return Image.open(f).convert("RGB")
    endc=Image.open(V+"/endcard.png").convert("RGB").resize((1080,1920))
    n=int(round(END*FPS)); a=int(sys.argv[3]) if len(sys.argv)>3 else 0; b=int(sys.argv[4]) if len(sys.argv)>4 else n
    for i in range(a,min(b,n)):
        t=i/FPS
        if t>=PLAY_END: endc.save(f"{V}/frames/f{i:05d}.jpg",quality=92); continue
        tk,s=src(t); im=frame(tk,s); r=rect(crop(t))
        pic=im.transform((OW,OH),Image.EXTENT,r,Image.BICUBIC)
        cv=Image.new("RGB",(1080,1920),(0,0,0)); cv.paste(pic,(0,OY))
        if SLOW1<=t<FRZ1:   # freeze: ring the ball on the line so the goal reads (ball at source 515,255)
            x0,y0,x1,y1=r; bx=(515-x0)/(x1-x0)*OW; by=OY+(255-y0)/(y1-y0)*OH; k=min(1,(t-SLOW1)/0.12); R=120-50*k
            ImageDraw.Draw(cv).ellipse((bx-R,by-R,bx+R,by+R),outline=(240,168,88),width=12)
        if SLOW1<=t<SLOW1+2/30: cv=Image.blend(cv,Image.new("RGB",cv.size,(255,250,235)),0.5)
        ov=f"{V}/ov/o{i:05d}.png"
        if os.path.exists(ov): cv=cv.convert("RGBA"); cv.alpha_composite(Image.open(ov)); cv=cv.convert("RGB")
        cv.save(f"{V}/frames/f{i:05d}.jpg",quality=92)
    print("frames",a,b)
if MODE=="audio":
    SR=48000; N=int((END+0.1)*SR); out=np.zeros((N,),np.float32); rng=np.random.default_rng(5)
    def load(p,ss=0,d=None):
        cmd=["ffmpeg","-v","error","-ss",str(ss)]+(["-t",str(d)] if d else [])+["-i",p,"-f","f32le","-ac","1","-ar",str(SR),"-"]
        return np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.float32).copy()
    def put(y,at,g=1.0):
        i=int(at*SR); y=y[:max(0,N-i)]; out[i:i+len(y)]+=y*g
    SFX=REPO+"/public/sfx/"
    # the game's own sound for the real-time stretches
    put(load(V+"/take-save.mp4",0,A_END),0,1.0); put(load(V+"/take-goal.mp4",0,3.25),K0,1.0); put(load(V+"/take-goal.mp4",KG,4.8+4.0-KG),K2,1.0)
    # crowd bed under the whole play (fills the silent stretches), fades into the end card
    bed=load(SFX+"match-crowd.mp3"); bed=np.tile(bed,int(PLAY_END/ (len(bed)/SR))+2)[:int((PLAY_END+1.0)*SR)]
    env=np.ones(len(bed),np.float32); env[:int(0.3*SR)]=np.linspace(0.3,1,int(0.3*SR)); env[-int(1.0*SR):]=np.linspace(1,0,int(1.0*SR)); put(bed*env,0,0.45)
    # the save
    put(load(SFX+"keeper-save.mp3"),3.68,0.9); put(load(SFX+"crowd-groan.mp3"),3.85,0.6)
    # the slow-mo: a riser into the goal, the crowd rising, then net + roar on the freeze
    n=int((SLOW1-SLOW0)*SR); tt=np.arange(n)/SR; ris=np.sin(2*np.pi*np.cumsum(np.linspace(140,620,n))/SR)*np.linspace(0,1,n)**2*0.5; put(ris.astype(np.float32),SLOW0,0.5)
    put(load(SFX+"crowd-cheer-small.mp3"),SLOW0+0.2,0.35)
    m=int(0.7*SR); tm=np.arange(m)/SR; boom=np.tanh(np.sin(2*np.pi*np.cumsum(90*np.exp(-tm*6)+40)/SR)*np.exp(-tm*5)*2).astype(np.float32); put(boom,SLOW1,0.8)
    put(load(SFX+"goal-net.mp3"),SLOW1,0.9); put(load(SFX+"match-goal.mp3"),SLOW1+0.05,0.5)
    put(load(SFX+"crowd-cheer-stadium.mp3"),SLOW1,0.9); put(load(SFX+"crowd-cheer-stadium.mp3"),SLOW1+3.4,0.7); put(load(SFX+"crowd-cheer-small.mp3"),CEL0+1.5,0.6)
    put(load(SFX+"crowd-cheer-stadium.mp3"),CEL0+2.6,0.55)
    # end card: the only voice line
    put(load(V+"/vo-end.wav"),PLAY_END+0.35,1.6); put(load(SFX+"whistle-full.mp3"),PLAY_END+1.2,0.25)
    fade=int(0.4*SR); out[-fade:]*=np.linspace(1,0,fade)
    sf.write(V+"/mix_raw.wav",np.stack([out,out],1),SR,subtype="FLOAT")
    subprocess.run(["ffmpeg","-v","error","-y","-i",V+"/mix_raw.wav","-af","loudnorm=I=-14:TP=-1.5:LRA=11","-ar","48000",V+"/mix.wav"],check=True); print("audio ok")
