#!/usr/bin/env bash
# PL Past & Present Imperialism: the whole video, start to finish, with the shared UCL code.
#   bash run.sh practice [seed=5008]   practice war -> .recordings/pl-past-present/video (animatic, guide, final-o5/practice-full.mp4)
#   bash run.sh locked                 the LOCKED war -> .recordings/pl-past-present/SPOILER-locked/video (never open it before Harry records)
# Steps: island board stills, 3D (2 processes at most: two halves of the job list), cut, sound.
# IMP_OPENING=old bash run.sh ...     the opening before 24 Dec 2026 (title, six rule pages), in final/ - for a take filmed against an older cut
# Needs: node, ffmpeg, playwright chromium, python3 + numpy. Media never goes in git.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
UCL="$HERE/../../ucl-imperialism/video"
MODE="${1:-practice}"; SEED="${2:-5008}"
export IMP_CFG="$HERE/config.mjs"
if [ "$MODE" = locked ]; then export PL_LOCKED=1; SEED=5000; OUT=/home/user/Tierlist/.recordings/pl-past-present/SPOILER-locked/video
else OUT=/home/user/Tierlist/.recordings/pl-past-present/video; fi
FO="$OUT/final-o5"; [ "${IMP_OPENING:-new}" = old ] && FO="$OUT/final"
mkdir -p "$OUT/3d"
# 0. pick up the latest shared 3D: rebuild our copy of the moves page, regenerate batch3d.mjs from the shared one
( cd "$HERE/../../ucl-imperialism/match3d/moves" && MOVES_WWW=/home/user/Tierlist/.recordings/pl-past-present/moves-www/ node build-page.mjs )
( cd "$HERE" && node make-batch3d.mjs )
# the opening's players, cut out (drawn once: the same men for every war)
[ "${IMP_OPENING:-new}" = old ] || ( cd "$UCL" && nice -n 5 node stars.mjs )
# 1. every still (board, wheel, arrow, cards, line-ups, results, steals, YOUR CALL) - about 1,900, ~30 min
( cd "$UCL" && nice -n 5 node animatic.mjs stills "$SEED" > "$OUT/stills.log" 2>&1 ) & STILLS=$!
# 2. every 3D slot, first half alongside the stills, then the second half
( cd "$HERE" && nice -n 5 node batch3d.mjs "$SEED" --part=0/2 > "$OUT/3d/batch-p0.log" 2>&1 ) &
wait $STILLS
( cd "$HERE" && nice -n 5 node batch3d.mjs "$SEED" --part=1/2 > "$OUT/3d/batch-p1.log" 2>&1 )
wait
# one list of finished clips for animatic.mjs (each half wrote its own; a clip made earlier is kept once)
node -e 'const fs=require("fs"),d=process.argv[1],m=new Map();for(const f of fs.readdirSync(d).filter(f=>/^done.*\.jsonl$/.test(f)))for(const l of fs.readFileSync(d+"/"+f,"utf8").split("\n").filter(Boolean)){const j=JSON.parse(l);m.set(j.id,l)}fs.writeFileSync(d+"/done.jsonl",[...m.values()].join("\n")+"\n");console.log(m.size,"clips")' "$OUT/3d/clips3d"
# when each ball crosses the line, for the score board and the net sound (no 3D; into a log: it names clips)
( cd "$UCL" && nice -n 5 node goaltimes.mjs > "$OUT/3d/goaltimes.log" 2>&1 )
# 3. stills for the clip score bugs, then the cut (1280x720 30 fps) and the sound bed
# the live cut (every 2D screen drawn frame by frame): two workers, then one run that joins the parts
( cd "$UCL" && node animatic.mjs finalstills "$SEED" "^(fbug0?|nbar|marks)-" )
( cd "$UCL" && nice -n 5 node animatic.mjs live "$SEED" --render > "$OUT/live-w2.log" 2>&1 ) & W2=$!
( cd "$UCL" && nice -n 5 node animatic.mjs live "$SEED" --render > "$OUT/live-w1.log" 2>&1 ); wait $W2
( cd "$UCL" && node animatic.mjs live "$SEED" --no-silent )
( cd "$UCL" && IMP_OUT="$OUT" python3 mix.py )
if [ "$MODE" = locked ]; then mv "$FO/practice-full.mp4" "$FO/LOCKED-full.mp4"; else ( cd "$UCL" && node guide.mjs "$SEED" ); fi
echo "done: $FO"
