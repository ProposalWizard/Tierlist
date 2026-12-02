# v21 build (copied from v17c; only the game-sfx block and the music track changed) (ElevenLabs v4 voice via Higgsfield, voice.json): voice takes -> paced VO, caption word times (faster-whisper), camera hits, and the sound mix.
# usage: python3 build.py WORK   (WORK holds lines.json, vo/takes/<id>-0.wav from voice E, assets/)
# Writes WORK/vo/<id>.wav, WORK/vo/durs.json, WORK/timeline.json, WORK/mix.wav (about -14 LUFS).
# Sound kit (docs/marketing/knowitball-editing-style.md §5): synthesised whoosh/hit/pop/riser/roll, the game's own
# sfx (public/sfx) and the game's own music bed (public/star/music, Knowitball's own, CC0 samples), ducked under the VO.
import json,sys,os,re,subprocess,unicodedata,difflib,numpy as np,soundfile as sf
V=sys.argv[1]; REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),"../../../.."))
L=json.load(open(V+"/lines.json")); SR=48000
TEMPO=1.04; GAP=0.12   # ElevenLabs reads at a natural pace: trim pauses to ~0.12 s, lift 4% (pitch kept)
durs={}
for l in L:
    src=f"{V}/vo/takes/{l['id']}-0.wav"; out=f"{V}/vo/{l['id']}.wav"
    G=l.get("gap",GAP)   # v21: a line can keep longer pauses (the four names, one fee per beat)
    af=(f"silenceremove=start_periods=1:start_threshold=-42dB:stop_periods=-1:stop_duration={G+0.02}:stop_threshold=-40dB:stop_silence={G},"
        f"areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse,atempo={TEMPO},apad=pad_dur=0.05")
    subprocess.run(["ffmpeg","-v","error","-y","-i",src,"-af",af,"-ac","1","-ar","24000",out],check=True)
    x,sr=sf.read(out); durs[l["id"]]=round(len(x)/sr,3)
json.dump(durs,open(V+"/vo/durs.json","w")); print("VO",durs,"sum",round(sum(durs.values()),2))
NRM=lambda w:re.sub(r"[^A-Z0-9]","","".join(c for c in unicodedata.normalize("NFD",w.upper()) if unicodedata.category(c)!="Mn"))
from faster_whisper import WhisperModel
WM=WhisperModel("small.en",device="cpu",compute_type="int8")
def listen(id):
    x,sr=sf.read(f"{V}/vo/{id}.wav",dtype="float32"); x16=np.interp(np.arange(int(len(x)*16000/sr))*sr/16000,np.arange(len(x)),x).astype(np.float32)
    seg,_=WM.transcribe(x16,word_timestamps=True,language="en",beam_size=3)
    ws=[[NRM(w.word),round(w.start,3)] for sg in seg for w in sg.words if NRM(w.word)]
    print(id,"heard:"," ".join(w for w,_ in ws)); return ws
def heard(id,d,spoken,est):
    ws=listen(id); A=[NRM(sp.split("-")[0]) for sp in spoken]; B=[w for w,_ in ws]; anc=[(0,0.0,0.0)]
    for m in difflib.SequenceMatcher(None,A,B,autojunk=False).get_matching_blocks():
        for k in range(m.size):
            i=m.a+k; tt=ws[m.b+k][1]
            if A[i] and tt>=anc[-1][2] and tt<=d and i>anc[-1][0]: anc.append((i,est[i],tt))
            elif A[i] and i==0: anc[0]=(0,est[0],min(tt,d))
    anc.append((len(est),max(d*0.96,anc[-1][1]+1e-6),max(d*0.96,anc[-1][2]))); out=[]; j=0
    for i,e in enumerate(est):
        while j+1<len(anc)-1 and anc[j+1][0]<=i: j+=1
        i0,e0,t0=anc[j]; i1,e1,t1=anc[j+1]; out.append(t0 if i==i0 else t0+(t1-t0)*(e-e0)/max(e1-e0,1e-6))
    return out
t=0.08; segs=[]
for l in L:
    d=durs[l["id"]]; toks=[]
    for tk in l["cap"].upper().split(" "):
        shown,_,spoken=tk.partition("|"); spoken=spoken or shown
        toks.append([shown,len(re.sub(r"[^A-Za-z0-9]","",spoken))+1.5+(2.5 if re.search(r"[.,?!:]$",shown) else 0)])
    tot=sum(w for _,w in toks); a=0; est=[]
    for _,w in toks: est.append(d*0.96*a/tot); a+=w
    real=heard(l["id"],d,[tk.partition("|")[2] or tk for tk in l["cap"].upper().split(" ")],est)
    if l.get("at"): real=l["at"]   # v21: hand-set word times (seconds into the line) where the transcriber cannot spell the names
    segs.append({"id":l["id"],"start":round(t,3),"vo":d,"words":[{"w":s,"t":round(t+e,3)} for (s,_),e in zip(toks,real)]})
    t+=d+0.08+l.get("hold",0)
END=t+2.2
for i,s in enumerate(segs): s["end"]=round(segs[i+1]["start"] if i+1<len(segs) else END,3)
# ---- audio
N=int((END+0.2)*SR); vo=np.zeros(N,np.float32); fx=np.zeros(N,np.float32); rng=np.random.default_rng(17)
def load(p,sec=None):
    raw=subprocess.run(["ffmpeg","-v","error","-i",p,"-f","f32le","-ac","1","-ar",str(SR),"-"],capture_output=True).stdout
    y=np.frombuffer(raw,np.float32).copy(); return y[:int(sec*SR)] if sec else y
def put(buf,y,at,g=1.0):
    i=int(max(0,at)*SR); y=y[:max(0,N-i)]; buf[i:i+len(y)]+=y*g
def lp(x,cut):
    y=np.zeros_like(x); s=0.0
    for i in range(len(x)): s+=cut[i]*(x[i]-s); y[i]=s
    return y
def whoosh(Ln=0.32):
    n=int(Ln*SR); y=lp(rng.standard_normal(n).astype(np.float32),0.03+0.4*np.sin(np.linspace(0,np.pi,n))**2); return y*np.sin(np.linspace(0,np.pi,n))**2/np.abs(y).max()
def hit(Ln=0.6,f0=120):
    n=int(Ln*SR); tt=np.arange(n)/SR; f=f0*np.exp(-tt*7)+42; body=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*6)
    y=(np.tanh(body*1.8)+rng.standard_normal(n)*np.exp(-tt*70)*0.55).astype(np.float32); return y/np.abs(y).max()
def pop():
    n=int(0.1*SR); tt=np.arange(n)/SR; return (np.sin(2*np.pi*(500+2400*tt)*tt)*np.exp(-tt*40)).astype(np.float32)
def riser(Ln=1.2):
    n=int(Ln*SR); y=lp(rng.standard_normal(n).astype(np.float32),np.linspace(0.01,0.5,n)); tt=np.arange(n)/SR
    y=y/np.abs(y).max()+0.4*np.sin(2*np.pi*np.cumsum(np.linspace(180,900,n))/SR); return (y*np.linspace(0,1,n)**2.2).astype(np.float32)/1.4
def roll(Ln=0.9):
    n=int(Ln*SR); y=np.zeros(n,np.float32); tt=0.0
    while tt<Ln:
        i=int(tt*SR); m=int(0.03*SR); b=rng.standard_normal(m).astype(np.float32)*np.exp(-np.arange(m)/SR*90)
        y[i:i+m]+=b[:max(0,min(m,n-i))]*(0.35+0.65*tt/Ln); tt+=0.07-0.045*tt/Ln
    return y/np.abs(y).max()
FX={"whoosh":whoosh(),"hit":hit(),"pop":pop(),"riser":riser(),"roll":roll()}
SFX=REPO+"/public/sfx/"; hits=[]
for l,s in zip(L,segs):
    put(vo,load(f"{V}/vo/{l['id']}.wav"),s["start"])
    if s is not segs[0]: put(fx,FX["whoosh"],s["start"]-0.18,0.55)
    for kind,at,g in l.get("sfx",[]):
        if isinstance(at,str):
            m=next((w["t"] for w in s["words"] if NRM(w["w"]).startswith(NRM(at))),None)
            if m is None: print("CUE NOT FOUND",l["id"],at); m=s["start"]
            at=m
        else: at=s["start"]+at
        if kind=="riser": put(fx,FX["riser"],at-0.9,g)
        else: put(fx,FX[kind],at-(0.02 if kind=="hit" else 0),g)
        if kind=="hit": hits.append([round(at,3),round(min(1.0,g*1.1),2)])
st={s["id"]:s for s in segs}
W=lambda id,pre:next((w["t"] for w in st[id]["words"] if NRM(w["w"]).startswith(NRM(pre))),st[id]["start"])
# game sfx (v21): coin per fee stamp, ticks while the total spins to £500M+, crowd groan on 19th, news sting on "gone", whistle at the end card
put(fx,FX["riser"][::-1].copy(),0.0,0.25); put(fx,hit(0.8,90),0.0,0.8); hits.append([0.0,0.7])
coin=load(SFX+"coin-in.mp3")
for nm in ("SESKO","MBEUMO","BALEBA","CUNHA"): put(fx,coin,W("names",nm)+0.12,0.45)
spin0=st["four"]["start"]+st["four"]["vo"]
for k in range(int((st["four"]["end"]-spin0)*14)):
    n=int(0.025*SR); tk=(rng.standard_normal(n)*np.exp(-np.arange(n)/SR*200)).astype(np.float32); put(fx,tk,spin0+k/14,0.35)
put(fx,coin,st["four"]["end"]-0.12,0.6)
put(fx,load(SFX+"crowd-groan.mp3"),W("table","19TH")+0.1,0.45)
put(fx,load(SFX+"breaking-news.mp3"),W("wilcox","GONE"),0.35)
put(fx,load(SFX+"whistle-full.mp3"),st["end"]["start"]+0.9,0.3)
# music bed: the game's own "Under the Cosh", ducked 9 dB under the voice, swelling on the end card
bed=load(REPO+"/public/star/music/05-under-the-cosh.mp3"); bed=np.tile(bed,int(np.ceil(N/len(bed))))[:N]
env=np.abs(vo); win=int(0.05*SR); env=np.convolve(env,np.ones(win)/win,"same"); talk=np.clip(env/0.02,0,1)
sm=int(0.15*SR); talk=np.convolve(talk,np.ones(sm)/sm,"same"); duck=1-0.65*talk
bed*=duck*0.32; bed[:int(0.25*SR)]*=np.linspace(0,1,int(0.25*SR))
es=int(st["end"]["start"]*SR)
bed[es:]*=np.linspace(1,1.6,N-es)   # swell on the end card
mix=vo*1.0+fx*0.42+bed
fade=int(0.5*SR); mix[-fade:]*=np.linspace(1,0,fade)
sf.write(V+"/mix_raw.wav",np.stack([mix,mix],1),SR,subtype="FLOAT")
subprocess.run(["ffmpeg","-v","error","-y","-i",V+"/mix_raw.wav","-af","loudnorm=I=-14:TP=-1.2:LRA=9","-ar","48000",V+"/mix.wav"],check=True)
json.dump({"total":round(END,3),"segs":segs,"hits":sorted(hits),"emph":{l["id"]:l.get("emph",[]) for l in L}},open(V+"/timeline.json","w"),indent=1)
print("total",round(END,2),"hits",len(hits))
