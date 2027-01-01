#!/bin/bash
# GOAL=mbappe render.sh NAME [FRAMES]: builds the page, draws it in three parts, joins them -> .recordings/goal3d/NAME_v.mp4
cd "$(dirname "$0")"; O=/home/user/Tierlist/.recordings/goal3d; node build.mjs film.ts $O/film.js || exit 1; N=${2:-693}; rm -f $O/$1_p?.mp4
for i in 0 1 2; do node render.cjs $O/$1_p$i.mp4 $((N*i/3)) $((N*(i+1)/3)) > $O/p$i.log 2>&1 & done; wait
for i in 0 1 2; do echo "file $O/$1_p$i.mp4"; done > $O/l.txt; ffmpeg -v error -y -f concat -safe 0 -i $O/l.txt -c copy $O/$1_v.mp4 && echo ALL DONE
