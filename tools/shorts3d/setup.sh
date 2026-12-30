#!/usr/bin/env bash
# once per container (about 2 minutes)
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); W=$R/.recordings/shorts3d; mkdir -p $W/char $W/tex
which blender >/dev/null || (apt-get update -qq; apt-get install -y -qq blender python3-numpy)
apt-get install -y -qq libegl1 libxi6 libxkbcommon0 >/dev/null
G=/opt/gt; mkdir -p $G; cd $G; [ -d node_modules/@gltf-transform ] || { echo '{"type":"module"}' > package.json; npm i --silent @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp draco3dgltf; }
cp $R/tools/shorts3d/merge.mjs $G/
for f in $R/public/star/people3d/toon-*.glb $R/tools/heads3d/retired/toon-*.glb $R/public/star/kids3d/toon-k?.glb; do b=$(basename $f .glb); [ -f $W/char/$b.glb ] || node merge.mjs $W/char/$b.glb $f; done
[ -f $W/clips.npz ] || { PREFIX=1 node merge.mjs $W/_moves.glb $R/public/star/people3d/toon-p1.glb $R/public/star/anims3d/football.glb $R/public/star/anims3d/mocap.glb; python3 $R/tools/shorts3d/clips.py $W/_moves.glb $W/clips.npz >/dev/null; rm $W/_moves.glb; }
echo ready: $(ls $W/char/*.glb | wc -l) bodies
