cd /dev/shm/r2; python3 - <<'P'
import json,subprocess
J=json.load(open('joins.json')); I=""; F=""; P=[]; pos=0; N=len(J); tot=7916
v=[]; F+=f"[0:v]setpts=PTS-STARTPTS,split={N+1}"+"".join(f"[c{i}]" for i in range(N+1))+";"
for n,(g,(a,b)) in enumerate(J.items(),1):
    c=int(subprocess.run(["ffprobe","-v","error","-count_packets","-select_streams","v","-show_entries","stream=nb_read_packets","-of","csv=p=0",f"seg_{g}.mp4"],capture_output=True,text=True).stdout); assert c==b-a,(g,c,b-a)
    I+=f" -i seg_{g}.mp4"; F+=f"[c{n-1}]trim=start_frame={pos}:end_frame={a},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[k{n}];[{n}:v]setpts=PTS-STARTPTS,format=yuv420p,setsar=1[s{n}];"; P+=[f"[k{n}]",f"[s{n}]"]; pos=b
F+=f"[c{N}]trim=start_frame={pos},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[kz];"; P.append("[kz]"); F+="".join(P)+f"concat=n={len(P)}:v=1:a=0[o]"
open('ff.sh','w').write(f"ffmpeg -nostdin -v error -y -i v2.mp4{I} -i v3.wav -filter_complex \"{F}\" -map \"[o]\" -map {N+1}:a -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -r 30 -g 60 -c:a aac -b:a 256k -movflags +faststart film3.mp4 && echo FILM3")
P
bash ff.sh
