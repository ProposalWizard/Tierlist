#!/bin/bash
# pb-do.sh "cmd" "cmd" ... : send commands to the running pb-repl browser and print what it says.
S=/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad
for c in "$@"; do
  before=$(grep -c '^DONE#' $S/pb-log.txt)
  echo "$c" >> $S/pb-cmd.txt
  for i in $(seq 1 1200); do [ "$(grep -c '^DONE#' $S/pb-log.txt)" -gt "$before" ] && break; sleep 0.25; done
done
n=$(cat $S/pb-seen 2>/dev/null || echo 0); tail -n +$((n+1)) $S/pb-log.txt | grep -v '^DONE#' | cut -c1-${PBW:-1500}; wc -l < $S/pb-log.txt > $S/pb-seen
