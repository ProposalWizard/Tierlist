# v21b build (v21's, with the sound rebuilt for RUL-KIB-010: no synth effects, every effect tied to a picture event) (ElevenLabs v4 voice via Higgsfield, voice.json): voice takes -> paced VO, caption word times (faster-whisper), camera hits, and the sound mix.
# usage: python3 build.py WORK   (WORK holds lines.json, vo/takes/<id>-0.wav from voice E, assets/)
# Writes WORK/vo/<id>.wav, WORK/vo/durs.json, WORK/timeline.json, WORK/mix.wav (about -14 LUFS).
# Sound (RUL-KIB-010): only real-object effects made with ElevenLabs sound effects (WORK/sfx/*.mp3, prompts in credits.md),
# each placed on a picture event the engine draws from the same times (timeline.json 'ev'); music bed 06-defeat held steady and low.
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
N=int((END+0.2)*SR); vo=np.zeros(N,np.float32); fx=np.zeros(N,np.float32)
def load(p,sec=None):
    raw=subprocess.run(["ffmpeg","-v","error","-i",p,"-f","f32le","-ac","1","-ar",str(SR),"-"],capture_output=True).stdout
    y=np.frombuffer(raw,np.float32).copy(); return y[:int(sec*SR)] if sec else y
def put(buf,y,at,g=1.0):
    i=int(max(0,at)*SR); y=y[:max(0,N-i)]; buf[i:i+len(y)]+=y*g
for l,s in zip(L,segs): put(vo,load(f"{V}/vo/{l['id']}.wav"),s["start"])
st={s["id"]:s for s in segs}
W=lambda id,pre,k=0:[w["t"] for w in st[id]["words"] if NRM(w["w"]).startswith(NRM(pre))][k]
# picture events (the engine animates from these same numbers)
ev={"left":round(W("hook","SACKED")+0.05,3),"roll":round(W("hook","FINALLY"),3),"ledger":round(W("hook","WHERE"),3),
    "fee":[round(w["t"]-0.06+0.22,3) for w in st["names"]["words"]],"over":round(W("total","BILLION")+0.05,3),
    "plate":round(st["close"]["start"]+0.3,3)}
# effects: (name, file, lead = ms from file start to its attack, gain, event time, what it belongs to)
FXF=V+"/sfx/"; light=load(FXF+"stamp-light.mp3",0.3); light*=np.minimum(1,np.linspace(6,0,len(light)))  # first tap only, tail faded
SFXL=[("stamp-hard",load(FXF+"stamp-hard.mp3"),0.05,1.0,ev["left"],"SACKED · 1 DEC 2026 stamp lands on the nameplate"),
      ("chair-roll",load(FXF+"chair-roll.mp3",0.7),0.0,0.35,ev["roll"],"the empty chair rolls away on \"finally\""),
      ("paper-slide",load(FXF+"paper-slide.mp3",0.75),0.06,0.30,ev["ledger"],"ledger sheet slides in over the desk")]
for i,(t0,nm) in enumerate(zip(ev["fee"],["ŠEŠKO","MBEUMO","BALEBA","CUNHA"])):
    SFXL.append(("stamp-light",light,0.10,0.55,t0,f"{nm} fee stamp lands"))
SFXL+= [("stamp-hard",load(FXF+"stamp-hard.mp3"),0.05,1.0,ev["over"],"OVER £500M stamp lands on the total bar"),
        ("card-flick",load(FXF+"card-flick.mp3"),0.29,0.40,ev["plate"],"Wilcox nameplate slides back in and is set down")]
sfxlog=[]
for nm,y,lead,g,at,what in SFXL:
    y=y/np.abs(y).max(); put(fx,y,at-lead,g); sfxlog.append({"sfx":nm,"t":round(at,3),"event":what})
hits=[[ev["left"],0.8],[ev["over"],0.7]]+[[t0,0.25] for t0 in ev["fee"]]
# music bed: the game's own "Defeat" (darker, calmer), levelled so it sits steady, a light 4 dB dip under the voice, no swell
subprocess.run(["ffmpeg","-v","error","-y","-i",REPO+"/public/star/music/06-defeat.mp3","-af","dynaudnorm=f=1500:g=31:p=0.5:m=4,highpass=f=60","-ac","1","-ar",str(SR),V+"/bed.wav"],check=True)
bed=load(V+"/bed.wav"); bed=np.tile(bed,int(np.ceil(N/len(bed))))[:N]; bed=bed/np.sqrt(np.mean(bed**2))*0.03
env=np.abs(vo); win=int(0.05*SR); env=np.convolve(env,np.ones(win)/win,"same"); talk=np.clip(env/0.02,0,1)
sm=int(0.3*SR); talk=np.convolve(talk,np.ones(sm)/sm,"same"); bed*=1-0.37*talk
fi=int(0.4*SR); bed[:fi]*=np.linspace(0,1,fi)
mix=vo*1.0+fx*0.5+bed
fade=int(0.6*SR); mix[-fade:]*=np.linspace(1,0,fade)
sf.write(V+"/mix_raw.wav",np.stack([mix,mix],1),SR,subtype="FLOAT")
subprocess.run(["ffmpeg","-v","error","-y","-i",V+"/mix_raw.wav","-af","loudnorm=I=-14:TP=-1.2:LRA=9","-ar","48000",V+"/mix.wav"],check=True)
json.dump({"total":round(END,3),"segs":segs,"hits":sorted(hits),"ev":ev,"sfx":sfxlog,"emph":{l["id"]:l.get("emph",[]) for l in L}},open(V+"/timeline.json","w"),indent=1,ensure_ascii=False)
print("total",round(END,2)); print(json.dumps(ev)); [print(e) for e in sfxlog]
