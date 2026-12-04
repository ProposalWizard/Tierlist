#!/bin/bash
# Build the three women's bodies and every hairstyle on each, then pack them.
#   tools/women3d/build.sh <scratch dir> <dir with @gltf-transform core/extensions/functions, meshoptimizer, sharp, draco3dgltf> [style ...]
set -e
S=$1; GT=$2; shift 2
cd "$(dirname "$0")/../.."
# v2 (3 Dec 2026): the bodies are made like the men's (tools/women3d/v2/build_bodies.sh, which needs
# human_s.glb in the scratch dir). SKIP_BODIES=1 builds only the hair on the bodies already in public/.
# build_women.mjs is option C's MakeHuman builder, kept to compare, no longer run here.
if [ "$SKIP_BODIES" != 1 ]; then bash tools/women3d/v2/build_bodies.sh $S $GT; fi
mkdir -p public/star/women3d/hair
for base in w1 w2 w3; do
  node tools/hair3d/dump_head.mjs public/star/women3d/toon-$base.glb $S/$base --tools=$GT > /dev/null
  # a full build starts clean, so a retired style's old file never comes back
  if [ $# -eq 0 ]; then rm -f $S/out/hair-$base-*.raw.glb; fi
  blender -b --python tools/women3d/build_hair_women.py -- $S/$base $S/out $base "$@" 2>&1 | grep -E "^(HEAD|HAIR)|Error|Traceback|line "
  for f in $S/out/hair-$base-*.raw.glb; do
    n=$(basename $f .raw.glb)
    if [ $# -eq 0 ] || echo "$@" | grep -qw "${n#hair-$base-}"; then cp $f public/star/women3d/hair/$n.glb; fi
  done
  cp $S/out/hair-$base.json tools/women3d/hair-$base.json
done
node scripts/perf3d/shrink-models.mjs --tools=$GT $(ls public/star/women3d/hair/hair-w[123]-*.glb | sed 's#public/##') | tail -2
