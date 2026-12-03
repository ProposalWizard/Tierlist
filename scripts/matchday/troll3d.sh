#!/usr/bin/env bash
# Matchday troll video in 3D (Blender), Newcastle v Man United, 2 Dec 2026. Puts tonight's real score on the card.
#   scripts/matchday/troll3d.sh <loss|win|draw> "<score>"     e.g.  scripts/matchday/troll3d.sh loss "2–0"
# Score is Newcastle first. Needs the 3D part already rendered (.recordings/troll3d/<cut>_part1.mp4); about 30 s.
# Writes docs/marketing/videos/matchday-2026-12-02/troll3d/<cut>/knowitball-troll3d-<cut>.mp4 + cover.jpg + contact-sheet.jpg
set -euo pipefail
CUT="${1:?loss|win|draw}"; SCORE="${2:?score, Newcastle first, e.g. 2–0}"; SCORE="${SCORE//-/–}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
B="$ROOT/docs/marketing/videos/matchday-2026-12-02/troll3d/build"
if [ ! -f "$ROOT/.recordings/troll3d/${CUT}_part1.mp4" ]; then
  echo "No 3D part for $CUT yet: run  $B/make_cut.sh $CUT  first (renders in Blender, 40+ min)"; exit 1; fi
python3 "$B/compose.py" final "$CUT" "$SCORE"
