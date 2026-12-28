#!/bin/bash
# ONE HEAD, start to finish:  tools/heads3d/build.sh LOOK BASE.glb OUT.glb
#   LOOK    a function in sculpt.py (LOOKS, BASE, landmarks.json)     BASE.glb  the game's own head it is sculpted from (never changed)
#   OUT.glb the new file under public/, e.g. public/star/people3d/toon-p16.glb (its base name also goes in scripts/perf3d/shrink-models.mjs)
# TOOLS: a folder with @gltf-transform, meshoptimizer and sharp in node_modules. WORK: where the unpacked heads are kept.
set -e; cd "$(dirname "$0")/../.."; T=${TOOLS:?set TOOLS}; W=${WORK:-/tmp/heads3d}; B=$(basename "$2" .glb); mkdir -p "$W"
if [ ! -d "$W/$B-thin" ]; then node tools/hair3d/dump_head.mjs "$2" "$W/$B" --tools="$T" | tail -1; node tools/heads3d/thin_body.mjs "$W/$B" "$W/$B-thin" 11000 --tools="$T"; fi
python3 tools/heads3d/sculpt.py "$1" "$W/$B-thin" "$W/out-$1"; node tools/heads3d/write_head.mjs "$2" "$W/out-$1" "$3" --tools="$T"
node scripts/perf3d/shrink-models.mjs --tools="$T" "${3#public/}" | tail -2; node tools/heads3d/pack.mjs "$3" --tools="$T"; ls -la "$3"
