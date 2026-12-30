#!/bin/bash
# prep.sh teams : folders, enlarge src.jpg -> up.png, then outlines (people.jpg)
cd /home/user/Tierlist/.recordings/wn
for t in "$@"; do mkdir -p $t/{full,ref,mask,in,edit}; [ -e $t/m ] || ln -s ../../wherenow/m $t/m; done
for t in "$@"; do [ -f $t/up.png ] || flock /tmp/heavy.lock ../openedit/venv/bin/python esr2.py $t 3700 > $t/up.log 2>&1; [ -f $t/people.jpg ] || flock /tmp/heavy.lock ./ppl.sh $t; done
