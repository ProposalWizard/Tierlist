#!/bin/bash
# old_film.sh <clip> <action.mjs> <save> : films one clip on the running copy (port 3183) and saves it to disk at once.
# Settings go in front: MATCH=18030 PRE=40 N=150 ./old_film.sh s1-old real_long.mjs save-mates.json
F=/home/user/Tierlist/.recordings/v81-devlog-shorts/footage; T=/dev/shm/old/out/$1; cd "$(dirname "$0")"
DSF=3 Q=88 nice -n 10 node phone.mjs 3183 $T $2 /dev/shm/old/$3 > $T.log 2>&1
nice -n 10 ffmpeg -v error -y -threads 2 -framerate 30 -i $T/f%04d.jpg -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p $F/$1.mp4 && cp $T/log.json $F/$1.json && cp $T.log $F/$1.txt && rm -rf $T && echo saved $F/$1.mp4 >> $T.log
