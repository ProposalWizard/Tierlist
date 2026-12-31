#!/bin/bash
# The nine clean clips at half speed, then one labelled reel. bash reel.sh out.mp4   (clips stay in /dev/shm/v88/hero/)
R=/dev/shm/v88/hero; mkdir -p $R; export R
h(){ sed "s/with Pool(4)/with Pool(1)/" hero.py > .h_$1.py; python3 .h_$1.py $1 $R/$1.mp4 $2 $3 2 "$4" "$5" $7 $6 && echo "$1 done"; rm -f .h_$1.py; }; export -f h
cat > /dev/shm/v88/list <<'L'
bank_win 0.8 2.5 -3.4,1.5,6.2 0.1,0.72,1.9 0.45 1650
kneecap_win 0.6 2.5 -6.2,1.35,1.5 0,0.85,1.5 0.7 1500
coin_win 0.7 2.5 -3.4,1.5,6.2 0.1,0.75,1.9 0.45 1600
banana_win 0.9 3.0 -6.2,1.35,2.0 0,0.85,2.2 0.55 1500
yoyo_win 0.5 2.6 -6.2,1.35,2.0 0,0.85,2.2 0.55 1500
lace_win 0.5 2.5 -6.2,1.35,2.0 0,0.85,2.2 0.6 1500
leash_win 0.6 2.3 -3.4,1.5,6.2 0.1,0.72,1.9 0.45 1650
lose_right 0.6 2.5 -1.6,2.1,-3.4 0.1,0.62,1.9 0.5 1700
lose_left 0.6 2.5 -1.6,2.1,-3.4 0.1,0.62,1.9 0.5 1700
L
xargs -a /dev/shm/v88/list -P4 -L1 bash -c 'h "$@"' _
F=$(ls /usr/share/fonts/truetype/*/*Bold.ttf 2>/dev/null | grep -iE "poppins|montserrat|liberation|dejavu" | grep -viE "oblique|italic|mono|serif|narrow" | head -1); n=0; : > $R/c.txt
while IFS='|' read m l; do ffmpeg -nostdin -v error -y -i $R/$m.mp4 -vf "drawtext=fontfile='$F':text='$l':x=44:y=h-92:fontsize=46:fontcolor=white:shadowx=2:shadowy=2:shadowcolor=black@0.6,tpad=stop_mode=clone:stop_duration=0.4" -c:v libx264 -crf 19 -r 30 -pix_fmt yuv420p $R/l_$m.mp4; echo "file l_$m.mp4" >> $R/c.txt; done <<'N'
bank_win|1. The Bank Shot
kneecap_win|2. The Kneecap
coin_win|3. The Coin Toss
banana_win|4. The Banana Skin
yoyo_win|5. The Yo-Yo
lace_win|6. The Loose Lace
leash_win|7. The Leash
lose_right|8. The Lose-Lose (he follows it)
lose_left|8. The Lose-Lose (he stays)
N
ffmpeg -nostdin -v error -y -f concat -i $R/c.txt -c copy $1; ffprobe -v error -show_entries format=duration,size -of csv=p=0 $1
for m in bank_win kneecap_win coin_win banana_win yoyo_win lace_win leash_win lose_right lose_left; do echo $m $(ffprobe -v error -show_entries format=duration -of csv=p=0 $R/$m.mp4); done
