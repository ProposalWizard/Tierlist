#!/usr/bin/env bash
# After the LOSS render: link the shared frames, then render only the DRAW and WIN endings.
R=/home/user/Tierlist/.recordings/troll3d; D=$(cd "$(dirname "$0")" && pwd)
while [ ! -f $R/loss_frames/DONE ]; do sleep 20; done
for c in draw win; do
  mkdir -p $R/${c}_frames
  for f in $(seq 0 1766); do n=$(printf "f%05d.jpg" $f); [ -e $R/${c}_frames/$n ] || ln -s $R/loss_frames/$n $R/${c}_frames/$n; done
  N=$(python3 -c "import json;print(json.load(open('$R/${c}_meta.json'))['nframes'])")
  PASSES="0" $D/render_range.sh $R/$c.blend $R/${c}_frames 1767 $N 3
done
