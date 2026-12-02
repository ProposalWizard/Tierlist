#!/usr/bin/env bash
# Matchday troll video, Newcastle v Man United (2 Dec 2026): render one cut with tonight's real score.
#   scripts/matchday/troll.sh <loss|win|draw> "<score>"      e.g.  scripts/matchday/troll.sh loss "2–0"
# Score is Newcastle first: "Newcastle 2–0 Man United". Writes
#   docs/marketing/videos/matchday-2026-12-02/troll/<cut>/knowitball-troll-<cut>.mp4  (and cover.png)
# Needs: python3 + numpy, ffmpeg, node + playwright (all in the cloud sessions). About 2 minutes.
set -euo pipefail
CUT="${1:?loss|win|draw}"; SCORE="${2:?score, Newcastle first, e.g. 2–0}"
SCORE="${SCORE//-/–}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
B="$ROOT/docs/marketing/videos/matchday-2026-12-02/troll/build"
OUT="$ROOT/docs/marketing/videos/matchday-2026-12-02/troll/$CUT"
WORK="${TROLL_WORK:-$ROOT/.recordings/troll-work/render-$CUT}"
rm -rf "$WORK/out" "$WORK/stills"; mkdir -p "$WORK/frames" "$OUT"
for t in p_wide p_over p_post p_goal o_wide; do
  if [ ! -d "$WORK/frames/$t" ]; then mkdir -p "$WORK/frames/$t"
    ffmpeg -loglevel error -i "$B/takes/$t.mp4" -q:v 2 -start_number 0 "$WORK/frames/$t/f%05d.jpg"; fi
done
python3 "$B/cuts.py" "$CUT" "$SCORE" "$WORK"
node "$B/render.cjs" "$WORK" frames
ffmpeg -loglevel error -y -framerate 30 -i "$WORK/out/f%05d.jpg" -i "$WORK/mix.wav" \
  -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart \
  "$OUT/knowitball-troll-$CUT.mp4"
cp "$WORK/out/f00045.jpg" "$OUT/cover.jpg"
echo "Done: $OUT/knowitball-troll-$CUT.mp4  (Newcastle $SCORE Man United)"
