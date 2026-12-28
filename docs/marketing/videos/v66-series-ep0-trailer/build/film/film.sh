#!/bin/bash
# film.sh <clip> <action.mjs> <save> [fps] : films one clip for Episode 1 on the running copy (port 3183) and saves it to disk at once.
# The filmer (phone.mjs), the copies (old_copy.py) and the server (old_serve.sh) are the shorts' own, in ../../../v81-devlog-shorts/build/film.
F=/home/user/Tierlist/.recordings/v66-ep1/footage; T=/dev/shm/old/out/$1; mkdir -p $F /dev/shm/old/out; H="$(cd "$(dirname "$0")" && pwd)"
DSF=${DSF:-3} Q=${Q:-88} nice -n 10 node $H/../../../v81-devlog-shorts/build/film/phone.mjs 3183 $T $H/$2 /dev/shm/old/$3 > $T.log 2>&1
nice -n 10 ffmpeg -v error -y -threads 2 -framerate ${4:-30} -i $T/f%04d.jpg -vf "crop=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -preset medium -crf ${CRF:-15} -pix_fmt yuv420p $F/$1.mp4 && cp $T/log.json $F/$1.json && cp $T.log $F/$1.txt && rm -rf $T && echo saved $F/$1.mp4 >> $T.log
tail -3 $T.log | cut -c1-200
