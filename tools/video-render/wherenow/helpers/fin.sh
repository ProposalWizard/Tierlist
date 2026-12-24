#!/bin/bash
# fin.sh team : join + whole final picture -> v.jpg
cd /home/user/Tierlist/.recordings/wn/$1; P="../../openedit/venv/bin/python -I /home/user/Tierlist/tools/video-render/wherenow"; ../solo.sh $P/swap.py join | grep -v align
python3 -I -c "
import cv2
f=cv2.imread('final.png');cv2.imwrite('../v.jpg',cv2.resize(f,(1800,f.shape[0]*1800//f.shape[1]),interpolation=3))"
