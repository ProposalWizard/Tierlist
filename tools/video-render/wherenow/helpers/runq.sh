#!/bin/bash
# works through queue.txt (one team folder a line) for ever; skips what is done
cd /home/user/Tierlist/.recordings/wn
while [ ! -f stopq ]; do n=0
 while read -r t; do [ -f "$t/prompts.json" ] || continue
  m=$(python3 -c "import json,os;print(' '.join(k for k in json.load(open('$t/prompts.json')) if not os.path.exists('$t/edit/'+k+'.png')))")
  [ -n "$m" ] && { n=1; echo "$(date +%T) $t: $m"; flock /tmp/heavy.lock ../openedit/venv/bin/python ../openedit/kq.py $t $m >> $t/kq.log 2>&1; break; }
 done < queue.txt; [ $n = 0 ] && sleep 10; done
