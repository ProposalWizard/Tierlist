#!/bin/bash
# Every clip of the real old versions and of today's game, with the settings used on 25 Dec 2026. One version at a time. About 30 minutes.
# Short 2's save first needs a season: see README.md (real_squads.mts.txt, real_season.mts.txt), saved as /dev/shm/old/save-awards.json with every "image" taken out.
# The one used is kept in the footage folder: s2-old-save.json.
cd "$(dirname "$0")"; mkdir -p /dev/shm/old/out; set -e
python3 old_copy.py mates; ./old_serve.sh start mates
MATCH=18030 PRE=40 N=150 ./old_film.sh s1-old real_long.mjs save-mates.json
MATCH=12004 PRE=20 HOLD=6 N=80 ./old_film.sh s1-old1 real_long.mjs save-mates.json
MATCH=17025 PRE=20 HOLD=6 N=80 ./old_film.sh s1-old2 real_long.mjs save-mates.json
./old_serve.sh stop mates
python3 old_copy.py goalie; ./old_serve.sh start goalie
PRE=30 QUIET=1 SEED=555 ./old_film.sh s3-old real_goalie.mjs save-goalie.json
./old_serve.sh stop goalie
python3 old_copy.py awards; ./old_serve.sh start awards
./old_film.sh s2-old real_awards.mjs save-awards.json
./old_serve.sh stop awards
python3 old_copy.py today; ./old_serve.sh start today v81
PAGE=v81 KIND=long_range CS=937 PRE=50 HOLD=14 N=175 ./old_film.sh s1-new now_long.mjs save-today.json
PAGE="v81?scene=goalie" SEED=555 QUIET=1 PRE=30 ./old_film.sh s3-new real_goalie.mjs save-today.json
./old_serve.sh stop today
