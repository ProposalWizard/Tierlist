#!/usr/bin/env bash
# MATCHDAY HIGHLIGHTS — one command from a finished match to a 9:16 short of every goal
# recreated in our 3D world with the Pro Clubs camera.
#
#   scripts/matchday/highlights.sh <espnEventId> [outDir]
#
# 1. goals.mjs      ESPN → goals.json (spot, body part, set piece, assist, corner of the goal)
# 2. a dev server   (started here on PORT, own build folder, unless one already answers)
# 3. frames3d.mjs   each goal twice: the Pro Clubs take and the slow replay, frame by frame, 1080x1920 30 fps
# 4. compose.py     title card, score bug, scorer line, sound on the goal moments, v21b end card
# Resumable: frames already on disk are kept; re-run the same command after a crash.
# Env: PORT (default 3077), GOALS=0,2 (film only these), QUALITY (high), KEEP_SERVER=1.
set -euo pipefail
echo "This old version is retired: the page it filmed was deleted on 24 Dec 2026. Use scripts/matchday/highlights2.sh with the same match id." >&2; exit 1
ID="${1:?usage: highlights.sh <espnEventId> [outDir]}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${2:-$ROOT/docs/marketing/videos/matchday-2026-12-02/highlights}"
PORT="${PORT:-3077}"
QUALITY="${QUALITY:-high}"
WORK="${WORK:-/dev/shm/matchday-$ID}"
mkdir -p "$OUT" "$WORK/clips"
cd "$ROOT"
T0=$(date +%s)
stamp() { echo "[$(( $(date +%s) - T0 ))s] $*"; }

stamp "goals from ESPN event $ID"
node scripts/matchday/goals.mjs "$ID" --out "$OUT/goals.json"
npx tsx scripts/matchday/plan-times.mts "$OUT/goals.json" > "$WORK/times.json"
N=$(node -e "console.log(require('$OUT/goals.json').goals.length)")
if [ "$N" = "0" ]; then echo "no goals yet"; exit 1; fi
G64=$(node -e "const m=require('$OUT/goals.json');for(const g of m.goals)delete g.text;console.log(Buffer.from(JSON.stringify({home:m.home,away:m.away,goals:m.goals})).toString('base64url'))")

STARTED=""
if ! (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then
  stamp "starting the dev server on $PORT"
  NEXT_DIST_DIR=.next-matchday nohup npx next dev -p "$PORT" > "$WORK/dev.log" 2>&1 &
  STARTED=$!
  for _ in $(seq 1 120); do (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && break; sleep 2; done
fi
# compile the page once before filming
curl -s -o /dev/null --max-time 300 "http://localhost:$PORT/star-goal-recreate-dev" || true

# Clips are kept by the goal's own data (minute, scorer, spot …), not its number: run this at half time and
# after each goal and only new goals are filmed; a goal VAR takes away later doesn't shift the others.
rm -rf "$WORK/edit"; mkdir -p "$WORK/edit"
for i in $(seq 0 $((N - 1))); do
  if [ -n "${GOALS:-}" ] && ! echo ",$GOALS," | grep -q ",$i,"; then continue; fi
  KEY=$(node -e "const g=require('$OUT/goals.json').goals[$i];delete g.text;delete g.score;console.log(require('crypto').createHash('sha1').update(JSON.stringify(g)).digest('hex').slice(0,10))")
  for take in main replay; do
    clip="$WORK/clips/$KEY-$take.mp4"
    ln -sf "$clip" "$WORK/edit/g$i-$take.mp4"
    [ -s "$clip" ] && { stamp "goal $i $take: already filmed"; continue; }
    stamp "goal $i $take: filming"
    node scripts/film/frames3d.mjs "http://localhost:$PORT/star-goal-recreate-dev?goal=$i&take=$take&tod=night&clean=1&gov=0&g=$G64" \
      --out "$WORK/frames/$KEY-$take" --size 540x960 --dsf 2 --ls "star-3d-quality=$QUALITY" | grep -E "^done|filming" || true
    python3 scripts/film/frames3d_encode.py "$WORK/frames/$KEY-$take" "$clip.part.mp4" --every 10 | tail -1
    mv "$clip.part.mp4" "$clip"
  done
done

stamp "edit"
NAME="$(node -e "const m=require('$OUT/goals.json');console.log((m.home.abbr+'-'+m.away.abbr).toLowerCase())")"
python3 scripts/matchday/compose.py "$OUT/goals.json" "$WORK/times.json" "$WORK/edit" "$OUT/highlights-$NAME-$ID.mp4"
# a contact sheet of the finished video (one frame a second)
ffmpeg -y -v error -i "$OUT/highlights-$NAME-$ID.mp4" -vf "fps=1,scale=216:384,tile=8x5" -frames:v 1 -q:v 4 "$OUT/contact-$NAME-$ID.jpg" || true
[ -n "$STARTED" ] && [ -z "${KEEP_SERVER:-}" ] && kill "$STARTED" 2>/dev/null || true
stamp "done: $OUT/highlights-$NAME-$ID.mp4"
