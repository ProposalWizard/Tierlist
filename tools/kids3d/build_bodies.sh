#!/bin/bash
# KIDS (3 Dec 2026): the boy and the teen lad made the way the women v2 and the men were.
#   concept (Higgsfield GPT Image 2.5, the men's p1 and the girl w3 as style references: tools/kids3d/kN/concept.png)
#   -> Meshy 7 image-to-3D (kN/gen.glb, ~14k triangles, textured, A-pose, symmetry on)
#   -> tools/modeltest/fit.py (FIT_MID=1 FIT_UPLEG_LINE=1, as the women: the MakeHuman skeleton every clip plays on)
#   -> scripts/people3d/build_toon_bodies.py (Style A: his height, kit mask, finger weights)
#   -> tools/women3d/v2/finish.mjs (cuts the arm web, slims the shorts; a `kid` extra) -> scripts/perf3d/shrink-models.mjs
#
#   tools/kids3d/build_bodies.sh <scratch dir> <gltf tools dir> [k1 k2]
# <scratch dir> must hold human_s.glb (tools/styletest/README.md: unpack + strip public/star/human3d/human.glb).
set -e
S=$1; GT=$2; shift 2
cd "$(dirname "$0")/../.."
# RUL-3D-006: the game's scale (the men 1.83 m for a real 1.80): boy 1.50 m real, teen 1.72 m real
declare -A HEIGHT=([k1]=1.525 [k2]=1.749)
declare -A FINISH=([k1]="" [k2]="")
mkdir -p $S/kbuild public/star/kids3d
for k in ${@:-k1 k2}; do
  FIT_MID=1 FIT_UPLEG_LINE=1 timeout 900 blender -b --python tools/modeltest/fit.py -- tools/kids3d/$k/gen.glb $S/human_s.glb $S/kbuild/${k}fit.glb 0 > $S/kbuild/${k}fit.log 2>&1
  grep -E "^(FIT|LM|POSE|WEIGHTS)" $S/kbuild/${k}fit.log > tools/kids3d/$k/fit.log
  TOON_HEIGHT=${HEIGHT[$k]} python3 scripts/people3d/build_toon_bodies.py $S/kbuild $k:${k}fit.glb | tail -1
  mv public/star/people3d/toon-$k.glb $S/kbuild/toon-$k.raw.glb
  node tools/women3d/v2/finish.mjs --tools=$GT $S/kbuild/toon-$k.raw.glb $k ${FINISH[$k]}
done
node scripts/perf3d/shrink-models.mjs --tools=$GT star/kids3d/toon-k1.glb star/kids3d/toon-k2.glb | tail -4
