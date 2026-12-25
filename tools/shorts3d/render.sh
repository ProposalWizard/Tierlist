#!/usr/bin/env bash
# render.sh <episode> [parts] : draws the whole short in the background, <parts> at once. Log: .recordings/shorts3d/<episode>.log
cd "$(dirname "$0")"; export SHORTS3D=${SHORTS3D:-$(cd ../.. && pwd)/.recordings/shorts3d}; P=${2:-2}; L=$SHORTS3D/$1.log; : > $L
for ((i=0;i<P;i++)); do nohup blender -b -P run.py -- $1 part=$i/$P 2>&1 | grep --line-buffered -E "DREW|KEPT|PARTDONE|Error:|line [0-9]+, in s_" >> $L & done
