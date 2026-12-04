#!/bin/bash
# Build the boy's and the teen lad's bodies and every hairstyle on each, then pack them.
#   tools/kids3d/build.sh <scratch dir> <dir with @gltf-transform core/extensions/functions, meshoptimizer, sharp, draco3dgltf> [style ...]
# SKIP_BODIES=1: only the hair, on the bodies already in public/star/kids3d.
set -e
S=$1; GT=$2; shift 2
cd "$(dirname "$0")/../.."
if [ "$SKIP_BODIES" != 1 ]; then bash tools/kids3d/build_bodies.sh $S $GT; fi
mkdir -p public/star/kids3d/hair
for base in k1 k2; do
  node tools/hair3d/dump_head.mjs public/star/kids3d/toon-$base.glb $S/$base --tools=$GT > /dev/null
  if [ $# -eq 0 ]; then rm -f $S/out/hair-$base-*.raw.glb; fi
  # the women's hair builder (it runs tools/hair3d/build_hair.py itself, unedited); KIDS=1: the lads' styles
  KIDS=1 blender -b --python tools/women3d/build_hair_women.py -- $S/$base $S/out $base "$@" 2>&1 | grep -E "^(HEAD|HAIR)|Error|Traceback|line "
  for f in $S/out/hair-$base-*.raw.glb; do
    n=$(basename $f .raw.glb)
    if [ $# -eq 0 ] || echo "$@" | grep -qw "${n#hair-$base-}"; then cp $f public/star/kids3d/hair/$n.glb; fi
  done
  cp $S/out/hair-$base.json tools/kids3d/hair-$base.json
done
node scripts/perf3d/shrink-models.mjs --tools=$GT $(ls public/star/kids3d/hair/hair-k[12]-*.glb | sed 's#public/##') | tail -2
