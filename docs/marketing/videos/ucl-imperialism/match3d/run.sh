#!/usr/bin/env bash
# The whole pipeline for one game's chosen moments (3D only for the important moments; the rest stay score/graphics).
#   bash run.sh <game.json> <moments e.g. 1,4,6> <replays e.g. 6> <out-dir> [name] [parallel=4]
# Needs the perf3d harness built and served: node scripts/perf3d/build.mjs; node scripts/perf3d/serve.mjs &
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
game="$1"; moments="$2"; replays="$3"; out="$4"; name="${5:-$(basename "$game" .json)}"; par="${6:-4}"
mkdir -p "$out"
curl -sf -o /dev/null http://localhost:3502/index.html || { echo "start the harness first: node scripts/perf3d/serve.mjs &"; exit 1; }
(cd "$here" && npx tsx make-tracks.mts --game="$game" --moments="$moments" --replays="$replays" --out="$out")
node "$here/overlay.mjs" "$out"
# one Chromium per take, at most $par at once (each frame already on disk is skipped, so a re-run resumes)
ls "$out"/takes/*.json | xargs -P "$par" -I{} sh -c 't=$(basename {} .json); node "'"$here"'/film.mjs" {} "'"$out"'/frames/$t" > "'"$out"'/log-$t.txt" 2>&1'
node "$here/stitch.mjs" "$out" "$name"
grep -h "^done" "$out"/log-*.txt || true
