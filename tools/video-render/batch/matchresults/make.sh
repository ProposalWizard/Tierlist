#!/bin/bash
# make.sh <work> [week] : results in, checked, video.mp4 + thumb.jpg + sheet.jpg out (about 1 minute). Read README.md first.
set -e
H=$(cd "$(dirname "$0")" && pwd); T=$H/../../tally; mkdir -p "$1"; cd "$1"; W=$PWD; export HTML=plweek.html
python3 "$H/matchresults.py" data "$W" $2
node "$T/events.mjs" week.json ev.json; python3 "$H/../pl_table.py" sound_week ev.json s.wav
D=$(python3 -c "import json,math;print(math.ceil(json.load(open('ev.json'))['dur']*30))")
FROM=0 TO=$((D/2)) node "$T/render2.mjs" week.json p1.mp4 & a=$!; FROM=$((D/2)) node "$T/render2.mjs" week.json p2.mp4 & b=$!; wait $a; wait $b
printf 'file p1.mp4\nfile p2.mp4\n' > l.txt
ffmpeg -v error -y -f concat -i l.txt -i s.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart video.mp4
python3 "$H/../pl_table.py" thumb_week "$W" "$W/thumb.jpg"
# twelve stills to look at: fixtures, first flip, all results, old table, each part of the table, the end
python3 - <<'P'
import json,subprocess
e=json.load(open('ev.json'));n=len(e['hits']);t=[.6,1.0,e['flips'][0]+.3,e['flips'][n//2]+.2,e['swap']-.1,e['swap']+.9,e['hits'][0]+.1,e['hits'][0]+.5,e['hits'][n//2]+.3,e['hits'][-1]+.4,e['end']+.6,e['dur']-.25]
subprocess.run(['ffmpeg','-v','error','-y','-i','video.mp4','-vf','select='+'+'.join(f'eq(n\\,{int(x*30)})' for x in t)+',scale=400:-1,tile=6x2','-fps_mode','passthrough','-frames:v','1','sheet.jpg'],check=True)
d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','video.mp4']));assert abs(d-e['dur'])<.2,('wrong length',d,e['dur']);print('video',round(d,1),'s')
P
echo ALL_END
