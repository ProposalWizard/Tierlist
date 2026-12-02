# WIN / DRAW voice: reuse the LOSS take for every shared line (so the shared pictures line up exactly),
# and record only the new lines (win hook, the ending). Writes ../<cut>/vo/{vo.mp3,timing.json}.
import json,os,sys,base64,urllib.request,subprocess
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
from lines import lines, END
cut=sys.argv[1]; out=f"{D}/../{cut}/vo"; os.makedirs(out,exist_ok=True)
LOSS=json.load(open(f"{D}/../loss/vo/timing.json"))
VOICE="pNInz6obpgDQGcFmaJgB"
def tts(L,path):
    text=" ".join(t for _,t in L)
    body=json.dumps({"text":text,"model_id":"eleven_multilingual_v2","voice_settings":{"stability":0.9,"similarity_boost":0.75,"style":0.0,"use_speaker_boost":False,"speed":1.1}}).encode()
    rq=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",data=body,headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"],"Content-Type":"application/json"})
    r=json.load(urllib.request.urlopen(rq,timeout=300)); open(path,"wb").write(base64.b64decode(r["audio_base64"]))
    al=r["alignment"]; ch=al["characters"]; st=al["character_start_times_seconds"]; en=al["character_end_times_seconds"]
    res=[];pos=0
    for lid,t in L:
        a=pos;b=pos+len(t)-1;words=[];w=None
        for k in range(a,b+1):
            if ch[k]==" ":
                if w: words.append(w); w=None
            else:
                if not w: w={"w":"","s":st[k]}
                w["w"]+=ch[k]; w["e"]=en[k]
        if w: words.append(w)
        res.append({"id":lid,"text":t,"s":st[a],"e":en[b],"words":words}); pos=b+2
    return res
def shift(l,dt):
    l=json.loads(json.dumps(l)); l["s"]+=dt; l["e"]+=dt
    for w in l["words"]: w["s"]+=dt; w["e"]+=dt
    return l
lb={l["id"]:l for l in LOSS}
T0=lb["getsthere"]["s"]          # the ending starts where the loss ending starts
parts=[]; timing=[]
if cut=="win":
    hk=tts([("q","United finally won. Can they beat a team with no players?")],out+"/hook.mp3")
    print("win hook",hk[0]["e"],"s (loss hook",lb["q"]["e"],")")
    timing.append(hk[0])
else: timing.append(lb["q"])
for l in LOSS:
    if l["id"] in ("q",): continue
    if l["s"]>=T0-0.01: break
    timing.append(l)
endL=END[cut]; ed=tts(endL,out+"/end.mp3")
off=T0-ed[0]["s"]
for l in ed: timing.append(shift(l,off))
json.dump(timing,open(out+"/timing.json","w"),indent=1)
# audio: [hook] + loss[hook_end_gap .. T0] + end
src=f"{D}/../loss/vo/vo.mp3"; tmp=out+"/_"
cmd=["ffmpeg","-loglevel","error","-y"]
if cut=="win":
    cmd+=["-i",out+"/hook.mp3","-i",src,"-i",out+"/end.mp3","-filter_complex",
      f"[1:a]atrim={lb['noshow']['s']-0.05}:{T0-0.02},asetpts=PTS-STARTPTS,adelay={int((lb['noshow']['s']-0.05)*1000)}|{int((lb['noshow']['s']-0.05)*1000)}[b];"
      f"[2:a]atrim={max(0,ed[0]['s']-0.02)},asetpts=PTS-STARTPTS,adelay={int((T0-0.02)*1000)}|{int((T0-0.02)*1000)}[c];[0:a][b][c]amix=inputs=3:normalize=0[a]","-map","[a]",out+"/vo.mp3"]
else:
    cmd+=["-i",src,"-i",out+"/end.mp3","-filter_complex",
      f"[0:a]atrim=0:{T0-0.02},asetpts=PTS-STARTPTS[b];[1:a]atrim={max(0,ed[0]['s']-0.02)},asetpts=PTS-STARTPTS,adelay={int((T0-0.02)*1000)}|{int((T0-0.02)*1000)}[c];[b][c]amix=inputs=2:normalize=0[a]","-map","[a]",out+"/vo.mp3"]
subprocess.run(cmd,check=True)
for l in timing[-len(endL):]: print(l["id"],round(l["s"],2),round(l["e"],2))
