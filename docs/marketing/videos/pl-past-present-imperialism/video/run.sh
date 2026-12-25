#!/usr/bin/env bash
# PL Past & Present Imperialism: the whole video, start to finish, with the shared UCL code.
#   bash run.sh practice [seed=5008]   practice war -> .recordings/pl-past-present/video (animatic, guide, final-o5/practice-full.mp4)
#   bash run.sh locked                 the LOCKED war -> SPOILER-locked/video/final/$LOCKED_NAME.mp4 (default locked-full-v2) + its blind guide page.
#                                      Never open the film before Harry records. It stops if that file exists: give LOCKED_NAME a new name.
#   IMP_SEGS=/dev/shm/pl-segs ...      keep the ~700 MB of segments in memory when the disk cannot hold them and the film
# Steps: island board stills, 3D (2 processes at most: two halves of the job list), cut, sound.
# IMP_OPENING=old bash run.sh ...     the opening before 24 Dec 2026 (title, six rule pages), in final/ - for a take filmed against an older cut
# Needs: node, ffmpeg, playwright chromium, python3 + numpy. Media never goes in git.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
UCL="$HERE/../../ucl-imperialism/video"
MODE="${1:-practice}"; SEED="${2:-5008}"
export IMP_CFG="$HERE/config.mjs"
if [ "$MODE" = locked ]; then export PL_LOCKED=1; SEED=5000; OUT=/home/user/Tierlist/.recordings/pl-past-present/SPOILER-locked/video
  FILM="$OUT/final/${LOCKED_NAME:-locked-full-v2}"; [ -e "$FILM.mp4" ] && { echo "$FILM.mp4 exists: set LOCKED_NAME to a new name"; exit 1; }
else OUT=/home/user/Tierlist/.recordings/pl-past-present/video; fi
FO="$OUT/final-o5"; [ "${IMP_OPENING:-new}" = old ] && FO="$OUT/final"
mkdir -p "$OUT/3d"
# 0. pick up the latest shared 3D: rebuild our copy of the moves page, regenerate batch3d.mjs from the shared one
( cd "$HERE/../../ucl-imperialism/match3d/moves" && MOVES_WWW=/home/user/Tierlist/.recordings/pl-past-present/moves-www/ node build-page.mjs )
( cd "$HERE" && node make-batch3d.mjs )
# the opening's players, cut out (drawn once: the same men for every war)
[ "${IMP_OPENING:-new}" = old ] || ( cd "$UCL" && nice -n 10 node stars.mjs )
# 1. every still (board, wheel, arrow, cards, line-ups, results, steals, YOUR CALL) - about 1,900, ~30 min
# (the practice guide shows them; the locked guide is blind and uses none, so a locked run skips them: ~600 MB)
if [ "$MODE" = locked ]; then true & else ( cd "$UCL" && nice -n 10 node animatic.mjs stills "$SEED" > "$OUT/stills.log" 2>&1 ) & fi; STILLS=$!
# 2. every 3D slot, first half alongside the stills, then the second half
( cd "$HERE" && nice -n 10 node batch3d.mjs "$SEED" --part=0/2 > "$OUT/3d/batch-p0.log" 2>&1 ) &
wait $STILLS
( cd "$HERE" && nice -n 10 node batch3d.mjs "$SEED" --part=1/2 > "$OUT/3d/batch-p1.log" 2>&1 )
wait
# one list of finished clips for animatic.mjs (each half wrote its own; a clip made earlier is kept once)
node -e 'const fs=require("fs"),d=process.argv[1],m=new Map();for(const f of fs.readdirSync(d).filter(f=>/^done.*\.jsonl$/.test(f)))for(const l of fs.readFileSync(d+"/"+f,"utf8").split("\n").filter(Boolean)){const j=JSON.parse(l);m.set(j.id,l)}fs.writeFileSync(d+"/done.jsonl",[...m.values()].join("\n")+"\n");console.log(m.size,"clips")' "$OUT/3d/clips3d"
# when each ball crosses the line, for the score board and the net sound (no 3D; into a log: it names clips)
( cd "$UCL" && nice -n 10 node goaltimes.mjs > "$OUT/3d/goaltimes.log" 2>&1 )
# 3. stills for the clip score bugs, then the cut (1280x720 30 fps) and the sound bed
# the live cut (every 2D screen drawn frame by frame): two workers, then one run that joins the parts
( cd "$UCL" && node animatic.mjs finalstills "$SEED" "^(fbug0?|nbar|marks)-" > "$OUT/finalstills.log" 2>&1 )
# a worker that dies (overloaded machine) starts again where it stopped, up to 8 times
worker() { local n; for n in 1 2 3 4 5 6 7 8; do ( cd "$UCL" && nice -n 10 node animatic.mjs live "$SEED" --render >> "$OUT/live-$1.log" 2>&1 ) && return 0; sleep 5; done; return 1; }
worker w2 & W2=$!
worker w1; wait $W2
( cd "$UCL" && node animatic.mjs live "$SEED" --no-silent > "$OUT/live-asm.log" 2>&1 )
if [ "$MODE" = locked ]; then
  ( cd "$UCL" && IMP_KEEP=1 IMP_FILM="$FILM.mp4" IMP_OUT="$OUT" python3 mix.py > "$OUT/mix.log" 2>&1 )
  ( cd "$UCL" && GUIDE_FILM="$(basename "$FILM").mp4" GUIDE_OUT="$FILM-guide.html" node guide.mjs "$SEED" > /dev/null )
else ( cd "$UCL" && IMP_OUT="$OUT" python3 mix.py && node guide.mjs "$SEED" ); fi
echo "done: $FO"
