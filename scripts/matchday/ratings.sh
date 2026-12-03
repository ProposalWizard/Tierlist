#!/usr/bin/env bash
# Matchday "TOP PLAYER RATINGS" short (Harry, 2 Dec 2026), in Mikey's Ballon d'Or ranking look.
#   scripts/matchday/ratings.sh 20261202                  -> docs/marketing/videos/matchday-2026-12-02/ratings/
#   scripts/matchday/ratings.sh 20261128,20261129 OUTDIR  (a weekend: several days, comma separated)
# Env: TOP=10 (or 5) · NO_COMMONS=1 skips the Wikimedia photo lookup (name cards only) · MUSIC=path (default the game's 03-winning)
# Steps: ESPN stats -> Knowitball ratings -> data.json -> frames (tools/video-render/ranking/ratings.html) -> mp4 with and without music,
# cover, contact sheets (plain and with the safe box). Only FINISHED matches are used: run it after the last whistle.
set -euo pipefail
T0=$(date +%s)
REPO="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$REPO"
DATES="${1:?usage: ratings.sh YYYYMMDD[,YYYYMMDD...] [OUTDIR]}"; D1="${DATES%%,*}"
OUT="${2:-docs/marketing/videos/matchday-${D1:0:4}-${D1:4:2}-${D1:6:2}/ratings}"; OUT="$(mkdir -p "$OUT" && cd "$OUT" && pwd)"
WORK="$REPO/.recordings/matchday-$DATES"; mkdir -p "$WORK"
NAME="knowitball-ratings-$DATES"; NAME="${NAME//,/-}"
MUSIC="${MUSIC:-$REPO/public/star/music/03-winning.mp3}"
echo "== 1/5 ratings ($DATES)"; python3 scripts/matchday/ratings.py "$DATES" "$OUT" "$WORK" --top "${TOP:-10}"
echo "== 2/5 frames"; node tools/video-render/ranking/render_ratings.mjs "$WORK/data.json" "$OUT/$NAME-silent.mp4"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$NAME-silent.mp4")
echo "== 3/5 music (RUL-KIB-010: music bed only, no effects)"
ffmpeg -v error -y -i "$MUSIC" -t "$DUR" -af "afade=t=in:d=0.3,afade=t=out:st=$(python3 -c "print(max(0,$DUR-1.2))"):d=1.2,loudnorm=I=-14:TP=-1.5:LRA=9" -ar 48000 -ac 2 "$WORK/mix.wav"
ffmpeg -v error -y -i "$OUT/$NAME-silent.mp4" -i "$WORK/mix.wav" -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart "$OUT/$NAME.mp4"
echo "== 4/5 cover + contact sheets"
ffmpeg -v error -y -ss 9.5 -i "$OUT/$NAME-silent.mp4" -frames:v 1 -update 1 "$OUT/cover.png"
ffmpeg -v error -y -i "$OUT/$NAME-silent.mp4" -vf "fps=1,scale=270:-1,tile=8x4" -frames:v 1 -update 1 "$OUT/contact-sheet.png"
SAFE=1 node tools/video-render/ranking/render_ratings.mjs "$WORK/data.json" --stills "$(python3 -c "print(','.join(str(x/2) for x in range(0,int($DUR*2))))")" "$WORK/safe"
ffmpeg -v error -y -pattern_type glob -i "$WORK/safe/t*.jpg" -vf "scale=216:-1,tile=10x6" -frames:v 1 -update 1 "$OUT/contact-sheet-safe-box.png"
echo "== 5/5 done in $(( $(date +%s) - T0 )) s: $OUT/$NAME.mp4 (${DUR} s) + $NAME-silent.mp4 (for a trending sound)"
