#!/bin/bash
# chk.sh : in a team folder: contact sheet of the real mp4 (every .5 s) + thumbnail + loudness -> ../v.jpg
f=$(ls b-now-*.mp4|head -1); ffmpeg -v error -y -i $f -vf "fps=2,scale=216:384,tile=10x3" -frames:v 1 /tmp/c.png; ffmpeg -v error -y -i ${f%.mp4}.jpg -vf scale=648:1152 /tmp/t.png; ffmpeg -v error -y -i /tmp/c.png -i /tmp/t.png -filter_complex hstack ../v.jpg
ffmpeg -hide_banner -i $f -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input Integrated|True Peak" | head -2; ffprobe -v error -show_entries stream=width,height,r_frame_rate,duration -of csv=p=0 $f
