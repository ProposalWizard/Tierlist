#!/bin/bash
# One film end to end: bash make.sh <game> <home|away|draw|...> [--preview]  -> /dev/shm/ft/<game>/film.mp4
cd "$(dirname "$0")"; mkdir -p /dev/shm/ft; export FT=$1; O=/dev/shm/ft/$1${FT_TALL:+-short}; mkdir -p $O
python3 fetch.py && cp ../../../../../.recordings/fulltime-photos/p*.jpg /dev/shm/ft/ && [ -n "$(ls /dev/shm/ft/$1/run/lines 2>/dev/null)" ] || python3 vo.py $1
python3 ft.py time $2 $3 && python3 ft.py mix > $O/mix.log 2>&1 && python3 ft.py part 0 end $O/pic.mp4 4 > $O/part.log 2>&1 && python3 ft.py caps $O/pic.mp4 $O/film.mp4 && rm -f $O/pic.mp4 && ls -la $O/film.mp4 && date -u +%T
