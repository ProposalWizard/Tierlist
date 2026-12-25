#!/usr/bin/env bash
# worker/help.sh ep:shot1,shot2 ... : draws those shots of ANOTHER video on this computer and puts the pictures in the shared box (used while you write, when the processors are idle)
cd "$(dirname "$0")/.."; export SHORTS3D=$(cd ../.. && pwd)/.recordings/shorts3d
U=https://api.cloudflare.com/client/v4/accounts/2d5a276758b80ceb4056573830c15c55/r2/buckets/kib-marketing/objects/shorts3d-farm/parts
for a in "$@"; do e=${a%%:*}; s=${a#*:}; c=${e:1:3}
  nice -n 5 blender -b -P run.py -- $e shots=$s > /tmp/help_$e.log 2>&1
  for n in ${s//,/ }; do d=$(ls -d $SHORTS3D/$c/frames/??_$n); f=/tmp/${c}_$n.tar; tar cf $f -C $SHORTS3D/$c/frames $(basename $d)
    for i in 1 2 3 4 5 6 7 8 9; do curl -s -m 100 -X PUT --data-binary @$f $U/$c/$n.tar | grep -q '"success":true' && break; sleep $((RANDOM%5+2)); done; echo "SENT $c $n $(ls $d | wc -l) $(date -u +%T)"; done; done
