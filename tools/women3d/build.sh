#!/bin/bash
# Build the three women's bodies and every hairstyle on each, then pack them.
#   tools/women3d/build.sh <scratch dir> <dir with @gltf-transform core/extensions/functions, meshoptimizer, sharp, draco3dgltf> [style ...]
set -e
S=$1; GT=$2; shift 2
cd "$(dirname "$0")/../.."
node tools/women3d/build_women.mjs --tools=$GT
node scripts/perf3d/shrink-models.mjs --tools=$GT star/women3d/toon-w1.glb star/women3d/toon-w2.glb star/women3d/toon-w3.glb | tail -2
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
