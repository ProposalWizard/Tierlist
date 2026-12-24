#!/bin/bash
# outlines for team folders, one after another, politely
for t in "$@"; do cd /home/user/Tierlist/.recordings/wn/$t; OMP_NUM_THREADS=4 nice -n 2 ../../openedit/venv/bin/python -I /home/user/Tierlist/tools/video-render/wherenow/people.py > people.log 2>&1; echo done $t; done
