#!/bin/bash
# try.sh <name> <action> : a quick look (small pictures, nothing saved) that says what happens to the ball; settings in front like film.sh
H="$(cd "$(dirname "$0")" && pwd)"; T=/dev/shm/old/out/try-$1; DSF=1 Q=60 nice -n 10 node $H/../../../v81-devlog-shorts/build/film/phone.mjs 3183 $T $H/$2 /dev/shm/old/${3:-save-today.json} > $T.log 2>&1
python3 - $T <<'P'
import json,sys
L=json.load(open(sys.argv[1]+"/log.json"));k=next((i for i,l in enumerate(L) if l and l["ph"]=="flight"),None);r=next((i for i,l in enumerate(L) if l and l["ph"]=="result"),None)
print(sys.argv[1],"flight",k,"result",r,L[-1]["ph"],L[-1]["score"], "ball at line",next((l["b"] for l in L if l and l["b"] and l["b"][1]<=0),None),"keeper",[[m for m in l["m"] if m[0]=="k"][0][1:3] for l in L[k or 0:(k or 0)+80:16]])
P
