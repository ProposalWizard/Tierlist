# python3 vo.py <outdir>  -> vo.mp3 + timing.json (per line: s,e,words[{w,s,e}]) from ElevenLabs with-timestamps.
import json,os,sys,base64,urllib.request
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lines import LINES
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
VOICE=os.environ.get("VO_VOICE","2mltbVQP21Fq8XgIfRQJ")  # Axell
text=" ".join(t for _,t in LINES)
body=json.dumps({"text":text,"model_id":"eleven_multilingual_v2",
  "voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.15,"use_speaker_boost":True,"speed":1.0}}).encode()
rq=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
  data=body,headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"],"Content-Type":"application/json"})
r=json.load(urllib.request.urlopen(rq,timeout=600))
open(out+"/vo.mp3","wb").write(base64.b64decode(r["audio_base64"]))
al=r["alignment"]; ch=al["characters"]; st=al["character_start_times_seconds"]; en=al["character_end_times_seconds"]
assert "".join(ch)==text, "alignment text differs"
res=[];pos=0
for lid,t in LINES:
    a=pos; b=pos+len(t)-1; words=[];w=None
    for k in range(a,b+1):
        c=ch[k]
        if c==" ":
            if w: words.append(w); w=None
        else:
            if not w: w={"w":"","s":st[k]}
            w["w"]+=c; w["e"]=en[k]
    if w: words.append(w)
    res.append({"id":lid,"text":t,"s":st[a],"e":en[b],"words":words}); pos=b+2
json.dump(res,open(out+"/timing.json","w"),indent=1)
print("VO",round(res[-1]["e"],2),"s")
