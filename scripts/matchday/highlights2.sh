#!/usr/bin/env bash
# MATCHDAY HIGHLIGHTS v2 — like highlights.sh (v1, kept as the fallback), filmed like TV:
# broadcast build-up → Pro Clubs → switch to the goal-line angle on the strike → hero celebration,
# a slow replay from behind the goal, a proper score bug, and 2-3 comedy inserts between the goals.
#
#   scripts/matchday/highlights2.sh <espnEventId> [outDir]
#
# Page: /star-goal-recreate2-dev (components/star/GoalRecreate3Dv2.tsx, GoalGag3D.tsx). Edit: compose2.py.
# Per-goal cache like v1 (keyed by the goal's own data), so a re-run films only new goals.
# Env: PORT (3077), GOALS=0,2, QUALITY (high), KEEP_SERVER=1, GOALS_JSON=<file> (skip ESPN, use this file),
# DSF (1.5: films 810x1440, the edit scales to 1080x1920; 2 = native 1080x1920, about 1.8x slower).
set -euo pipefail
ID="${1:?usage: highlights2.sh <espnEventId> [outDir]}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${2:-$ROOT/docs/marketing/videos/matchday-2026-12-02/highlights}"
PORT="${PORT:-3077}"
QUALITY="${QUALITY:-high}"
WORK="${WORK:-/dev/shm/matchday2-$ID}"
mkdir -p "$OUT" "$WORK/clips"
OUT="$(cd "$OUT" && pwd)"
cd "$ROOT"
T0=$(date +%s)
stamp() { echo "[$(( $(date +%s) - T0 ))s] $*"; }

if [ -n "${GOALS_JSON:-}" ]; then cp "$GOALS_JSON" "$OUT/goals.json" 2>/dev/null || true
else stamp "goals from ESPN event $ID"; node scripts/matchday/goals.mjs "$ID" --out "$OUT/goals.json"; fi
# per-match overrides from a reference video (optional): scripts/matchday/overrides/<ID>.json = {"home":{..},"away":{..},"goals":{"<index>":{..}}}
OVR="scripts/matchday/overrides/$ID.json"
if [ -f "$OVR" ]; then stamp "overrides from $OVR"; node -e "const fs=require('fs');const m=JSON.parse(fs.readFileSync('$OUT/goals.json'));const o=JSON.parse(fs.readFileSync('$OVR'));for(const s of ['home','away'])if(o[s])Object.assign(m[s],o[s]);for(const [i,g] of Object.entries(o.goals||{}))if(m.goals[i])Object.assign(m.goals[i],g);fs.writeFileSync('$OUT/goals.json',JSON.stringify(m,null,1))"; fi
npx tsx scripts/matchday/plan-times2.mts "$OUT/goals.json" > "$WORK/times2.json"
N=$(node -e "console.log(require('$OUT/goals.json').goals.length)")
if [ "$N" = "0" ]; then echo "no goals yet"; exit 1; fi
G64=$(node -e "const m=require('$OUT/goals.json');for(const g of m.goals)delete g.text;console.log(Buffer.from(JSON.stringify({home:m.home,away:m.away,goals:m.goals})).toString('base64url'))")
TEAMS=$(node -e "const m=require('$OUT/goals.json');console.log(require('crypto').createHash('sha1').update(JSON.stringify([m.home.kit,m.away.kit,m.home.name])).digest('hex').slice(0,8))")

STARTED=""
if ! (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then
  stamp "starting the dev server on $PORT"
  NEXT_DIST_DIR=.next-matchday nohup npx next dev -p "$PORT" > "$WORK/dev.log" 2>&1 &
  STARTED=$!
  for _ in $(seq 1 120); do (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && break; sleep 2; done
fi
curl -s -o /dev/null --max-time 300 "http://localhost:$PORT/star-goal-recreate2-dev" || true

film() { # url clip
  local url="$1" clip="$2" key; key=$(basename "$clip" .mp4)
  [ -s "$clip" ] && { stamp "$key: already filmed"; return; }
  stamp "$key: filming"
  node scripts/film/frames3d.mjs "$url" --out "$WORK/frames/$key" --size 540x960 --dsf "${DSF:-1.5}" --ls "star-3d-quality=$QUALITY" | grep -E "^done|filming" || true
  python3 scripts/film/frames3d_encode.py "$WORK/frames/$key" "$clip.part.mp4" --every 10 | tail -1
  mv "$clip.part.mp4" "$clip"; rm -rf "$WORK/frames/$key"
}

rm -rf "$WORK/edit"; mkdir -p "$WORK/edit"
for i in $(seq 0 $((N - 1))); do
  if [ -n "${GOALS:-}" ] && ! echo ",$GOALS," | grep -q ",$i,"; then continue; fi
  KEY=$(node -e "const g=require('$OUT/goals.json').goals[$i];delete g.text;delete g.score;console.log(require('crypto').createHash('sha1').update(JSON.stringify(g)).digest('hex').slice(0,10))")
  for take in main replay; do
    clip="$WORK/clips/$KEY-$take.mp4"
    film "http://localhost:$PORT/star-goal-recreate2-dev?goal=$i&take=$take&gov=0&g=$G64" "$clip"
    ln -sf "$clip" "$WORK/edit/g$i-$take.mp4"
  done
done
# the comedy inserts: as many as there are goals, up to three (they sit after each goal)
GAGS=(boss bench slip)
for k in $(seq 0 $(( (N < 3 ? N : 3) - 1 ))); do
  gag=${GAGS[$k]}; clip="$WORK/clips/gag-$gag-$TEAMS.mp4"
  film "http://localhost:$PORT/star-goal-recreate2-dev?gag=$gag&gov=0&g=$G64" "$clip"
  ln -sf "$clip" "$WORK/edit/gag-$gag.mp4"
done

stamp "edit"
NAME="$(node -e "const m=require('$OUT/goals.json');console.log((m.home.abbr+'-'+m.away.abbr).toLowerCase())")"
python3 scripts/matchday/compose2.py "$OUT/goals.json" "$WORK/times2.json" "$WORK/edit" "$OUT/highlights2-$NAME-$ID.mp4"
ffmpeg -y -v error -i "$OUT/highlights2-$NAME-$ID.mp4" -vf "fps=1,scale=216:384,tile=8x6" -frames:v 1 -q:v 4 "$OUT/contact2-$NAME-$ID.jpg" || true
[ -n "$STARTED" ] && [ -z "${KEEP_SERVER:-}" ] && kill "$STARTED" 2>/dev/null || true
stamp "done: $OUT/highlights2-$NAME-$ID.mp4"
