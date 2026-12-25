# THE FIRST WAY (cuts v1). Only N0 (today's awards night) is still used. The real old versions: README.md and film_real.sh.
# every clip in the first cuts, exactly as filmed on 25 Dec 2026. Run inside the copy (see README.md).
cd "${COPY:-/dev/shm/v81}"
m(){ nice -n 10 timeout 900 node film.mjs "$1" fr/$2 a_mate.mjs; }
export DSF=5 CLIP=14,10,362,643.55 Q=86 MSEED=3
U=.06 POW=.94 TY=.5 N=30 m "scene=mate&bug=1&rs=5&mx=37.18&my=19.6" B
U=.06 POW=.94 TY=.5 N=72 m "scene=mate&bug=0&rs=5" A
U=.7 POW=.8 TY=.25 N=24 m "scene=mate&bug=1&rs=23&mx=32.7&my=21.5" B2
U=.3 POW=.8 TY=.25 N=24 m "scene=mate&bug=1&rs=42&mx=36.9&my=19.0" B3
nice -n 10 timeout 900 node film.mjs "scene=mate&bug=1&rs=5&mx=37.18&my=19.6" fr/AIM a_aim.mjs
unset MSEED
export DSF=4 CLIP=14,67,362,643.55 Q=88 SEED=5 SHOTS=3
nice -n 10 timeout 1500 node film.mjs "scene=goalie&bug=1&tall=1" fr/G1 a_goalie.mjs
nice -n 10 timeout 1500 node film.mjs "scene=goalie&bug=0&tall=1" fr/G0 a_goalie.mjs
unset CLIP SEED SHOTS
# short 2: the 3D awards room. First: python3 saved-page-patches.py (once) and python3 saves.py public/v81/after.json
export PR=2.769 DSF=2.769 QUAL=high VH=693 Q=95
n(){ nice -n 10 timeout 2400 node film3d.mjs "scene=night&career=$1" fr/$2 a_night3d.mjs; }
CLIP=before n before4 N1
CLIP=now n after4 N0
STILLS=-1.85 NOWORDS=1 n before4 NL
# into the footage folder (60 pictures a second for shorts 1 and 3, 30 for the awards room, whose pictures are one row too tall)
R=/home/user/Tierlist/.recordings/v81-devlog-shorts/footage; mkdir -p $R
e(){ nice -n 10 ffmpeg -v error -y -threads 2 -framerate $3 -i fr/$1/f%04d.jpg $4 -c:v libx264 -preset veryfast -crf 14 -pix_fmt yuvj420p -g 30 $R/$2.mp4; }
e B s1-before 60; e A s1-now 60; e B2 s1-hook1 60; e B3 s1-hook2 60; e AIM s1-aim 60; e G1 s3-before 60; e G0 s3-now 60
e N1 s2-before 30 "-vf crop=1080:1918:0:0"; e N0 s2-now 30 "-vf crop=1080:1918:0:0"; e NL s2-list 30 "-vf crop=1080:1918:0:0"
echo FINAL DONE
