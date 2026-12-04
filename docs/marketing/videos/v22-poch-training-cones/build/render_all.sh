#!/usr/bin/env bash
# render_all.sh <blend> <outdir> <nframes> [procs]: even frames first (a 15 fps safety set), then odd.
BL=$1; OUT=$2; N=$3; P=${4:-3}; mkdir -p $OUT
D=$(cd "$(dirname "$0")" && pwd)
for pass in 0 1; do
  for ((i=0;i<P;i++)); do
    s=$(( N*i/P )); e=$(( N*(i+1)/P ))
    blender -b "$BL" -P "$D/rframes.py" -- "$OUT" $s $e 2 $pass > "$OUT/log_${pass}_$i.txt" 2>&1 &
  done
  wait
done
echo ALLDONE > "$OUT/DONE"
