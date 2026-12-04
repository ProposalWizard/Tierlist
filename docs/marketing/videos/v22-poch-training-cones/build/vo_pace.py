# Adds deadpan beats (silence) before chosen lines of the ONE take. Words untouched.
# python3 vo_pace.py <vo_dir>  : vo_take.mp3 + timing_take.json -> vo.mp3 + timing.json
import json,sys,subprocess,wave,os
d=sys.argv[1]
GAPS={"ten":0.3,"press":0.25,"mark":0.25,"run":0.3,"wins":0.35,"react":0.4,"asked":0.3,"rolls":0.2,"gets":0.45,"score":0.5,"away":0.2,"coventry":0.45}
subprocess.run(["ffmpeg","-loglevel","error","-y","-i",d+"/vo_take.mp3","-ac","1","-ar","44100",d+"/_t.wav"],check=True)
w=wave.open(d+"/_t.wav"); sr=w.getframerate(); sw=w.getsampwidth(); pcm=w.readframes(w.getnframes()); w.close()
tl=json.load(open(d+"/timing_take.json"))
out=b""; last=0; shift=0.0
for i,l in enumerate(tl):
    if l["id"] in GAPS and i>0:
        cut=(tl[i-1]["e"]+l["s"])/2; k=int(cut*sr)*sw
        out+=pcm[last:k]+b"\x00"*(int(GAPS[l["id"]]*sr)*sw); last=k; shift+=GAPS[l["id"]]
    l["s"]+=shift; l["e"]+=shift
    for x in l["words"]: x["s"]+=shift; x["e"]+=shift
out+=pcm[last:]
w=wave.open(d+"/_p.wav","wb"); w.setnchannels(1); w.setsampwidth(sw); w.setframerate(sr); w.writeframes(out); w.close()
subprocess.run(["ffmpeg","-loglevel","error","-y","-i",d+"/_p.wav","-b:a","160k",d+"/vo.mp3"],check=True)
os.remove(d+"/_t.wav"); os.remove(d+"/_p.wav")
json.dump(tl,open(d+"/timing.json","w"),indent=1); print("paced VO",round(tl[-1]["e"],2),"s")
