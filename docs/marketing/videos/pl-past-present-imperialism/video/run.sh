#!/usr/bin/env bash
# PL Past & Present Imperialism: the whole video, start to finish, with the shared UCL code.
#   bash run.sh practice [seed=5008]   practice war -> .recordings/pl-past-present/video (final-u/practice-full.mp4 and guide-o5.html)
#   bash run.sh locked                 the LOCKED war -> SPOILER-locked/video/final/$LOCKED_NAME.mp4 (default locked-full-v2) + its blind guide page.
#                                      Never open the film before Harry records. It stops if that file exists: give LOCKED_NAME a new name.
#   STEPS="3d stills cut join" ...     only some of the steps, in this order (default: all four). Every step starts again where it stopped
#   ONLY='-goal-' ...                  the 3d step films only the clips whose name fits
#   JOBS=2 ...             browsers for the football. While it runs, a number in the file 3d-u/BROWSERS changes how many work; a file 3d-u/PAUSE stops all
#   IMP_SEGS=/dev/shm/pl-segs ...      keep the ~700 MB of parts in memory when the disk cannot hold them and the film. The default is the
#                                      disk (final-u/segs): this machine restarts, and a restart empties the memory
# After a crash just run it again: mend.mjs throws away what was half written, everything finished is kept.
# One process at a time, at NICE (12), because the machine is shared. Everything a locked run says goes into logs inside SPOILER-locked:
# read only their counts. Needs: node, ffmpeg, playwright chromium, python3 + numpy. Media never goes in git.
# 25 Dec 2026: the uneven war (a few long games, the rest in 8 seconds). The cut before it: git show 3190a6be0:<this file>, with IMP_EVEN=1
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
UCL="$HERE/../../ucl-imperialism/video"
MODE="${1:-practice}"; SEED="${2:-5008}"; N="${NICE:-12}"; STEPS="${STEPS:-3d stills cut join}"; REC=/home/user/Tierlist/.recordings/pl-past-present
export IMP_CFG="$HERE/config.mjs"
if [ "$MODE" = locked ]; then export PL_LOCKED=1; SEED=5000; OUT="$REC/SPOILER-locked/video"
  FILM="$OUT/final/${LOCKED_NAME:-locked-full-v2}"; [ -e "$FILM.mp4" ] && { echo "$FILM.mp4 exists: set LOCKED_NAME to a new name"; exit 1; }
else OUT="$REC/video"; FILM="$OUT/final-u/practice-full"; fi
FO="$OUT/final-u"; export IMP_FINAL=final-u IMP_SEGS="${IMP_SEGS:-$FO/segs}"
mkdir -p "$OUT/3d-u" "$FO" "$IMP_SEGS" "$(dirname "$FILM")"
room() { local f; f=$(df -m --output=avail "$OUT" | tail -1); [ "$f" -ge "${LEAVE:-700}" ] || { echo "stopped: only $f MB free on the disk"; exit 2; }; }
# a worker that dies (overloaded machine) starts again where it stopped, up to 8 times
again() { local n; for n in 1 2 3 4 5 6 7 8; do room; "$@" && return 0; sleep 5; done; return 1; }
for STEP in $STEPS; do case $STEP in
3d)  # every piece of football. The page with our light is built once: a new one halfway would change the look between two clips
  [ -e "$REC/moves-www-u/moves.js" ] || ( cd "$HERE" && node build-look3d.mjs )
  ( cd "$HERE" && node make-batch3d.mjs )
  ( cd "$UCL" && IMP_WWW="$REC/moves-www-u" nice -n "$N" node stars.mjs )   # the opening's players, cut out (drawn once: the same men for every war)
  clips() { node "$HERE/mend.mjs" "$OUT/3d-u"; ( cd "$HERE" && nice -n "$N" node batch3d.mjs "$SEED" "--jobs=${JOBS:-1}" --looks ${ONLY:+"--only=$ONLY"} >> "$OUT/3d-u/batch.log" 2>&1 ); }
  again clips; echo "3D clips: $(ls "$OUT/3d-u/clips3d" | grep -c '\.mp4$')" ;;
stills)  # what lies over the football: score, names, the line about a side, the race, REPLAY
  ( cd "$UCL" && nice -n "$N" node animatic.mjs finalstills "$SEED" "^(fbug0?|nbar|marks|fact|race|replay)-" > "$OUT/finalstills.log" 2>&1 ); echo "overlays: $(ls "$OUT/stills-u" | grep -c '\.png$')" ;;
cut)  # every screen drawn frame by frame, and the football with its overlays, one part per segment
  cut() { node "$HERE/mend.mjs" "$OUT/3d-u" "$IMP_SEGS"; ( cd "$UCL" && nice -n "$N" node animatic.mjs live "$SEED" --render >> "$OUT/live.log" 2>&1 ); }
  again cut; echo "parts: $(ls "$IMP_SEGS" | grep -c '^s[0-9]*\.mp4$')" ;;
join)  # the list and the times of all parts (it makes any part that is missing), then the sound, the film and the guide with the film's own times
  room; ( cd "$UCL" && nice -n "$N" node animatic.mjs live "$SEED" --no-silent > "$OUT/live-asm.log" 2>&1 )
  if [ "$MODE" = locked ]; then
    ( cd "$UCL" && IMP_KEEP=1 IMP_FILM="$FILM.mp4" IMP_OUT="$OUT" nice -n "$N" python3 mix.py > "$OUT/mix.log" 2>&1 )
    ( cd "$UCL" && GUIDE_FILM="$(basename "$FILM").mp4" GUIDE_OUT="$FILM-guide.html" node guide.mjs "$SEED" > /dev/null )
  else ( cd "$UCL" && IMP_OUT="$OUT" IMP_FILM="$FILM.mp4" nice -n "$N" python3 mix.py && node guide.mjs "$SEED" ); fi
  echo "film: $(du -m "$FILM.mp4" | cut -f1) MB. The parts in $IMP_SEGS can go once the film is checked" ;;
*) echo "no such step: $STEP"; exit 1 ;; esac; done
