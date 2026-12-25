# every clip in the three shorts, exactly as filmed on 25 Dec 2026. Run inside the copy (see README.md).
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
echo FINAL DONE
