# v87 version 2: picture, captions, sound
python3 part87.py 0 end /dev/shm/r2/pic.mp4 4 && python3 cap87.py /dev/shm/r2/pic.mp4 /dev/shm/r2/run/mix.wav /dev/shm/r2/film.mp4 && ffprobe -v error -show_entries format=duration,size -of csv=p=0 /dev/shm/r2/film.mp4
