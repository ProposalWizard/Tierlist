# python3 pace.py <vodir>: insert short silences before a few lines (no speed change) -> vo_paced.wav + timing_paced.json
import json,subprocess,sys
d=sys.argv[1]; T=json.load(open(d+"/timing.json"))
PAUSE={12:0.35,16:0.25,20:0.25,22:0.2,25:0.4,28:0.35,29:0.25}
cuts=[];shift=0.0
for i,l in enumerate(T):
    if l["id"] in PAUSE:
        prev=T[i-1]; c=(prev["e"]+l["s"])/2; cuts.append((c,PAUSE[l["id"]]))
        shift+=PAUSE[l["id"]]
    l["s"]+=shift; l["e"]+=shift
    for w in l["words"]: w["s"]+=shift; w["e"]+=shift
# build ffmpeg concat of segments + silences
parts=[];t0=0.0;fc=[];n=0
for c,p in cuts:
    fc.append(f"[0:a]atrim={t0}:{c},asetpts=N/SR/TB[s{n}]"); parts.append(f"[s{n}]"); n+=1
    fc.append(f"aevalsrc=0:d={p}:s=44100:c=mono[z{n}]"); parts.append(f"[z{n}]"); t0=c
fc.append(f"[0:a]atrim=start={t0},asetpts=N/SR/TB[s{n}]"); parts.append(f"[s{n}]")
fc.append("".join(parts)+f"concat=n={len(parts)}:v=0:a=1[o]")
subprocess.run(["ffmpeg","-loglevel","error","-y","-i",d+"/vo.mp3","-filter_complex",";".join(fc),"-map","[o]","-ac","1","-ar","44100",d+"/vo_paced.wav"],check=True)
json.dump(T,open(d+"/timing_paced.json","w"),indent=1)
print("paced end",round(T[-1]["e"],2))
