#!/usr/bin/env bash
# PL Past & Present Imperialism: the whole video, start to finish, with the shared UCL code.
#   bash run.sh practice [seed=5008]   practice war -> .recordings/pl-past-present/video (animatic, guide, final/practice-full.mp4)
#   bash run.sh locked                 the LOCKED war -> .recordings/pl-past-present/SPOILER-locked/video (never open it before Harry records)
# Steps: island board stills, 3D (2 processes at most: two halves of the job list), cut, sound.
# Needs: node, ffmpeg, playwright chromium, python3 + numpy. Media never goes in git.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
UCL="$HERE/../../ucl-imperialism/video"
MODE="${1:-practice}"; SEED="${2:-5008}"
export IMP_CFG="$HERE/config.mjs"
if [ "$MODE" = locked ]; then export PL_LOCKED=1; SEED=5000; OUT=/home/user/Tierlist/.recordings/pl-past-present/SPOILER-locked/video
else OUT=/home/user/Tierlist/.recordings/pl-past-present/video; fi
mkdir -p "$OUT/3d"
# 0. pick up the latest shared 3D: rebuild our copy of the moves page, regenerate batch3d.mjs from the shared one
( cd "$HERE/../../ucl-imperialism/match3d/moves" && MOVES_WWW=/home/user/Tierlist/.recordings/pl-past-present/moves-www/ node build-page.mjs )
( cd "$HERE" && node make-batch3d.mjs )
# 1. every still (board, wheel, arrow, cards, line-ups, results, steals, YOUR CALL) - about 1,900, ~30 min
( cd "$UCL" && nice -n 5 node animatic.mjs stills "$SEED" > "$OUT/stills.log" 2>&1 ) & STILLS=$!
# 2. every 3D slot, first half alongside the stills, then the second half
( cd "$HERE" && nice -n 5 node batch3d.mjs "$SEED" --part=0/2 > "$OUT/3d/batch-p0.log" 2>&1 ) &
wait $STILLS
( cd "$HERE" && nice -n 5 node batch3d.mjs "$SEED" --part=1/2 > "$OUT/3d/batch-p1.log" 2>&1 )
wait
# one list of finished clips for animatic.mjs (each half wrote its own; a clip made earlier is kept once)
node -e 'const fs=require("fs"),d=process.argv[1],m=new Map();for(const f of fs.readdirSync(d).filter(f=>/^done.*\.jsonl$/.test(f)))for(const l of fs.readFileSync(d+"/"+f,"utf8").split("\n").filter(Boolean)){const j=JSON.parse(l);m.set(j.id,l)}fs.writeFileSync(d+"/done.jsonl",[...m.values()].join("\n")+"\n");console.log(m.size,"clips")' "$OUT/3d/clips3d"
# 3. stills for the clip score bugs, then the cut (1280x720 30 fps) and the sound bed
( cd "$UCL" && node animatic.mjs finalstills "$SEED" && node animatic.mjs final "$SEED" )
( cd "$UCL" && IMP_OUT="$OUT" python3 mix.py )
if [ "$MODE" = locked ]; then mv "$OUT/final/practice-full.mp4" "$OUT/final/LOCKED-full.mp4"; else ( cd "$UCL" && node guide.mjs "$SEED" ); fi
echo "done: $OUT/final"
