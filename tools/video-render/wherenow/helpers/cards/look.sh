#!/bin/bash
# look.sh keys... : one strip a video (12 moments) + thumbnail -> v4.jpg
cd /home/user/Tierlist/.recordings/wn; for k in "$@"; do ffmpeg -v error -y -i yp/out/b-now-$k.mp4 -vf "fps=0.9,scale=150:-1,tile=12x1" -frames:v 1 yp/l_$k.png; done
python3 -I - "$@" <<'P'
import cv2,sys,numpy as np,subprocess
R=[]
for k in sys.argv[1:]:
    a=cv2.imread(f'yp/l_{k}.png');t=cv2.resize(cv2.imread(f'yp/out/b-now-{k}.jpg'),(150,a.shape[0]),interpolation=3);R.append(np.hstack([t,a]));print(k,subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'yp/out/b-now-{k}.mp4'],capture_output=True,text=True).stdout.strip())
cv2.imwrite('v4.jpg',np.vstack(R))
P
