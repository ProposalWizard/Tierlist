#!/bin/bash
# WOMEN v2: the three women's bodies made the way the men's were (Harry, 3 Dec 2026).
#   concept (Higgsfield GPT Image 2.5, tools/women3d/v2/wN/concept.png)
#   -> Meshy 7 image-to-3D (wN/gen.glb, ~14k triangles, textured, A-pose)
#   -> tools/modeltest/fit.py (the MakeHuman skeleton every clip plays on; Meshy faces +Z: yaw 0)
#   -> scripts/people3d/build_toon_bodies.py (Style A: her height, kit mask, finger weights)
#   -> tools/women3d/v2/finish.mjs (her `woman` extras) -> scripts/perf3d/shrink-models.mjs
#
#   tools/women3d/v2/build_bodies.sh <scratch dir> <gltf tools dir> [w1 w2 w3]
# <scratch dir> must hold human_s.glb (tools/styletest/README.md: unpack + strip public/star/human3d/human.glb).
set -e
S=$1; GT=$2; shift 2
cd "$(dirname "$0")/../../.."
declare -A HEIGHT=([w1]=1.670 [w2]=1.641 [w3]=1.515)   # RUL-3D-006: the women's heights do not change
# the girl's generated head still wears a knot of cornrows on its crown: taken off onto her round skull
declare -A FINISH=([w1]="" [w2]="" [w3]="--bun-off --skull=sphere")
mkdir -p $S/v2build
for w in ${@:-w1 w2 w3}; do
  FIT_MID=1 FIT_UPLEG_LINE=1 timeout 900 blender -b --python tools/modeltest/fit.py -- tools/women3d/v2/$w/gen.glb $S/human_s.glb $S/v2build/${w}fit.glb 0 > $S/v2build/${w}fit.log 2>&1
  grep -E "^(FIT|LM|POSE|WEIGHTS)" $S/v2build/${w}fit.log > tools/women3d/v2/$w/fit.log
  TOON_HEIGHT=${HEIGHT[$w]} python3 scripts/people3d/build_toon_bodies.py $S/v2build $w:${w}fit.glb | tail -1
  mv public/star/people3d/toon-$w.glb $S/v2build/toon-$w.raw.glb
  node tools/women3d/v2/finish.mjs --tools=$GT $S/v2build/toon-$w.raw.glb $w ${FINISH[$w]}
done
node scripts/perf3d/shrink-models.mjs --tools=$GT star/women3d/toon-w1.glb star/women3d/toon-w2.glb star/women3d/toon-w3.glb | tail -4
