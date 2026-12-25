#!/usr/bin/env bash
# worker/setup.sh : gets a fresh cloud computer ready in about 2 minutes (Blender, python bits, the shared bundle)
cd "$(dirname "$0")/../../.." || exit 1; R=$(pwd); W=$R/.recordings; mkdir -p $W/shorts3d /opt/vid
( [ -x /usr/bin/blender ] || { apt-get update -qq; apt-get install -y -qq blender python3-numpy; }; apt-get install -y -qq libegl1 libxi6 libxkbcommon0 ffmpeg ) >/tmp/apt.log 2>&1 || (apt-get update -qq; apt-get install -y -qq blender python3-numpy libegl1 libxi6 libxkbcommon0 ffmpeg) >>/tmp/apt.log 2>&1
python3 -c "import cv2,numpy,PIL,scipy" 2>/dev/null || pip install -q --break-system-packages opencv-python-headless numpy pillow scipy >/tmp/pip.log 2>&1 || pip install -q opencv-python-headless numpy pillow scipy >>/tmp/pip.log 2>&1
U=https://api.cloudflare.com/client/v4/accounts/2d5a276758b80ceb4056573830c15c55/r2/buckets/kib-marketing/objects/shorts3d-farm
for i in $(seq 1 14); do curl -sf -m 120 -o /tmp/bundle.tgz $U/bundle.tgz && tar xzf /tmp/bundle.tgz -C $W && break; sleep $((RANDOM%6+2)); done
ls $W/shorts3d/char/*.glb | wc -l; blender --version | head -1; python3 -c "import cv2,scipy;print('READY')"
