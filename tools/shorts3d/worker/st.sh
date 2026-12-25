#!/usr/bin/env bash
# worker/st.sh <episode> shot@.5 shot2@.9 ... : small test pictures side by side -> /tmp/st.jpg (look at it with Read). At most 8 at a time.
cd "$(dirname "$0")/.."; export SHORTS3D=$(cd ../.. && pwd)/.recordings/shorts3d; ep=$1; shift; mkdir -p /opt/vid; rm -f /opt/vid/still_*.jpg; L=$(IFS=,; echo "$*")
timeout 110 blender -b -P run.py -- $ep still=$L scale=${SC:-.5} sm=3 2>&1 | grep -E "Error:|line [0-9]+, in" | grep -v EGL | tail -8
python3 - "$@" <<'P'
import cv2,numpy as np,sys
I=[]
for f in sys.argv[1:]:
    i=cv2.imread('/opt/vid/still_'+f.replace('@','_')+'.jpg');i=np.zeros((576,324,3),np.uint8) if i is None else cv2.resize(i,(324,576));cv2.putText(i,f,(6,16),0,.45,(0,0,0),3);cv2.putText(i,f,(6,16),0,.45,(255,255,255),1);I.append(i)
cv2.imwrite('/tmp/st.jpg',np.hstack(I),[1,90])
P
