#!/usr/bin/env bash
# render_range.sh <blend> <outdir> <start> <end> [procs]  (even frames first, then odd)
BL=$1; OUT=$2; S0=$3; N=$4; P=${5:-3}; mkdir -p $OUT
D=$(cd "$(dirname "$0")" && pwd)
for pass in ${PASSES:-0 1}; do
  for ((i=0;i<P;i++)); do
    s=$(( S0 + (N-S0)*i/P )); e=$(( S0 + (N-S0)*(i+1)/P ))
    blender -b "$BL" -P "$D/rframes.py" -- "$OUT" $s $e 2 $pass > "$OUT/log_${pass}_$i.txt" 2>&1 &
  done
  wait
done
echo ALLDONE > "$OUT/DONE"
