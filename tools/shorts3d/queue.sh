#!/usr/bin/env bash
# queue.sh <episode> ... : draws and puts together one short after another, two processes at a time. Run it in the background; it says DONE after each.
cd "$(dirname "$0")"; export SHORTS3D=${SHORTS3D:-$(cd ../.. && pwd)/.recordings/shorts3d}
for e in "$@"; do L=$SHORTS3D/$e.log; : > $L
  for p in 0 1; do (blender -b -P run.py -- $e part=$p/2 2>&1 | grep --line-buffered -E "DREW|KEPT|PARTDONE|Error:|line [0-9]+, in s_" >> $L) & done; wait
  python3 comp.py $e >> $L 2>&1; echo "DONE $e: $(tail -1 $L)"
done
