#!/usr/bin/env bash
# Full v46 build against any voice: every shot is re-timed from the timing file, rendered at 30 fps in 3 processes
# (90-frame mp4 segments, frames deleted as each segment is encoded), then captions + freeze/black + mix.
#   V46_TIMING=<timing.json> V46_VO=<voice audio> V46_MUSIC=<music> V46_NAME="v46 - The keeper town - v3 - 9x16" \
#     bash render_all.sh [procs=3] [step=2]   (step 2 = 15 fps held; look pass on unless V46_LOOK=0)
# timing.json: a list of the 29 lines, each {id, text, s, e, words:[{w,s,e}]} in seconds (same shape as vo/timing_paced.json).
set -e
D=$(cd "$(dirname "$0")" && pwd); W=/home/user/Tierlist/.recordings/v46-keeper-town
P=${1:-3}; STEP=${2:-2}; export RSAMPLES=${RSAMPLES:-6}; export RSCALE=${RSCALE:-0.75}
export V46_SHOTS=${V46_SHOTS:-$W/shots_${V46_NAME// /_}.json}; export V46_RENDER=${V46_RENDER:-$W/render_full}
python3 "$D/textures.py" "$W/tex" >/dev/null && python3 "$D/textures2.py" "$W/tex" >/dev/null
blender -b -P "$D/shots.py" -- list > /dev/null 2>&1
N=$(python3 -c "import json;print(json.load(open('$V46_SHOTS'))['nframes'])")
mkdir -p "$V46_RENDER"
for ((i=0;i<P;i++)); do
  s=$(( N*i/P/90*90 )); e=$(( i==P-1 ? N : N*(i+1)/P/90*90 ))
  RSTEP=$STEP blender -b -P "$D/shots.py" -- render "$V46_RENDER" $s $e > "$V46_RENDER/log_$s.txt" 2>&1 &
done
wait
python3 "$D/compose.py"
rm -rf "$V46_RENDER" "$W/tex"
