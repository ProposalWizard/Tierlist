#!/bin/bash
# make.sh <list.txt> <work> : the whole video, silent parts in parallel, then sound and thumbnail -> <work>/video.mp4 + thumb.jpg
set -e; H=$(cd "$(dirname "$0")" && pwd); R=$H/../../tally/render2.mjs; mkdir -p "$2"; W=$(cd "$2" && pwd)
python3 $H/matchweek.py data "$1" $W > $W/check.txt; cat $W/check.txt; cd $W
N=$(python3 -c "import json;d=json.load(open('data.json'));print(int((d['T0']+d['L']/d['rate']+d['ht']+.4+d['end'])*30)+1)"); P=3; : > parts.txt; ids=
for i in $(seq 0 $((P-1))); do echo "file p$i.mp4" >> parts.txt; HTML=mwsim.html FROM=$((N*i/P)) TO=$((N*(i+1)/P)) node $R data.json p$i.mp4 & ids="$ids $!"; done
for p in $ids; do wait $p; done
python3 $H/matchweek.py sound $W s.wav
ffmpeg -v error -y -f concat -i parts.txt -i s.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart video.mp4
node $H/thumb.mjs data.json thumb.jpg; ffprobe -v error -show_entries stream=codec_name,nb_frames,duration -of csv video.mp4
python3 $H/matchweek.py sheet $W; echo ALL_END
