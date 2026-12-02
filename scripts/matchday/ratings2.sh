#!/usr/bin/env bash
# Matchday "TEAM OF THE NIGHT" short, v2 (Harry, 2 Dec 2026): the best player in every position, one at a time, then the XI on a pitch.
#   scripts/matchday/ratings2.sh 20261202                  -> docs/marketing/videos/matchday-2026-12-02/ratings2/
#   scripts/matchday/ratings2.sh 20261128,20261129 OUTDIR  (a weekend: several days, comma separated)
# Where the number on screen comes from (first one that exists):
#   1  OUTDIR/ratings-input/<date>.json  = [{match, team, player, position, rating, source:"Sofascore"}] -> "Ratings: Sofascore"
#   2  the official Premier League bonus points system (BPS) from the Fantasy PL API                    -> shown as BPS
#   3  the Knowitball formula (ratings2.py)                                                              -> "Knowitball rating"
# Env: SOURCE=input|bps|formula forces one · MUSIC=path · ALLOW_PENDING=1 runs before every match is final (tests only)
#      PHOTOS=0 skips the last-minute photo lookup for the XI (the pre-fetch during the matches, photos2.py, normally has them)
# v1 (ratings.sh, top 10 list) is untouched and stays the fallback.
set -euo pipefail
T0=$(date +%s)
REPO="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$REPO"
DATES="${1:?usage: ratings2.sh YYYYMMDD[,YYYYMMDD...] [OUTDIR]}"; D1="${DATES%%,*}"
OUT="${2:-docs/marketing/videos/matchday-${D1:0:4}-${D1:4:2}-${D1:6:2}/ratings2}"; OUT="$(mkdir -p "$OUT" && cd "$OUT" && pwd)"
WORK="$REPO/.recordings/ratings2-$DATES${TAG:+-$TAG}"; mkdir -p "$WORK"
NAME="knowitball-team-of-the-night-$DATES"; NAME="${NAME//,/-}"
MUSIC="${MUSIC:-$REPO/public/star/music/03-winning.mp3}"; SFX="$REPO/scripts/matchday/assets/ratings2"
# .recordings/ratings-photos/_blocked = Wikimedia is refusing this machine: make no photo requests, use the cache and shirt cards
[ -f "$REPO/.recordings/ratings-photos/_blocked" ] && PHOTOS=0
PH=(); [ "${PHOTOS:-1}" = "1" ] && PH=(--photos)
echo "== 1/5 line-ups, ratings, the XI ($DATES)"; python3 scripts/matchday/ratings2.py "$DATES" "$OUT" "$WORK" "${PH[@]}"
[ ${#PH[@]} -gt 0 ] && python3 scripts/matchday/ratings2.py "$DATES" "$OUT" "$WORK" > /dev/null   # again, so photos found a moment ago are used
# LAYOUT=3 (default, Harry 2 Dec 2026 "do it like this though"): Mikey's ranking layout, gold list left, big picture right. LAYOUT=2: the card + pitch layout.
if [ "${LAYOUT:-3}" = "3" ]; then export PAGE=ratings3.html; echo "== 2/5 frames (layout 3)"; python3 tools/video-render/ranking/build_ratings3.py
else export PAGE=ratings2.html; echo "== 2/5 frames (layout 2)"; python3 tools/video-render/ranking/build_ratings2.py; fi
EVENTS="$WORK/events.json" node tools/video-render/ranking/render_ratings2.mjs "$WORK/data2.json" "$OUT/$NAME-silent.mp4"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$NAME-silent.mp4")
echo "== 3/5 sound (RUL-KIB-010): music bed + one card sound as each card lands on the pitch + one whistle as the pitch opens"
python3 - "$WORK/events.json" "$MUSIC" "$SFX" "$DUR" "$WORK/mix.wav" "$OUT/sound.md" <<'PY'
import json, subprocess, sys
ev = json.load(open(sys.argv[1])); music, sfx, dur, out, note = sys.argv[2], sys.argv[3], float(sys.argv[4]), sys.argv[5], sys.argv[6]
ins = ["-i", music]; f = [f"[0:a]atrim=0:{dur},afade=t=in:d=0.3,afade=t=out:st={max(0, dur - 1.2)}:d=1.2,volume=0.8[m]"]; mix = ["[m]"]; rows = []
def add(path, t, vol, what):
    i = len(ins) // 2; ins.extend(["-i", path]); f.append(f"[{i}:a]volume={vol},adelay={int(t * 1000)}:all=1[s{i}]"); mix.append(f"[s{i}]"); rows.append(f"| {t:.2f} s | {what} |")
for k, t in enumerate(ev["lands"]): add(f"{sfx}/card-{1 + k % 2}.mp3", max(0, t - 0.03), 0.8, f"card put down: player {k + 1} lands (his card on the pitch, or his row on the list)")
if ev.get("whistle", True): add(f"{sfx}/whistle.mp3", ev["open"], 0.28, "referee's whistle: the pitch opens out to the full XI")
f.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[o]")
subprocess.run(["ffmpeg", "-v", "error", "-y"] + ins + ["-filter_complex", ";".join(f), "-map", "[o]", "-t", str(dur), "-ar", "48000", "-ac", "2", out], check=True)
open(note, "w").write("# Sound list (RUL-KIB-010: every effect has a picture event)\n\nMusic bed: the game's own 03-winning, whole length, -14 LUFS mix.\n\n| Time | Effect and the picture it belongs to |\n|---|---|\n" + "\n".join(rows) + "\n")
PY
ffmpeg -v error -y -i "$OUT/$NAME-silent.mp4" -i "$WORK/mix.wav" -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart "$OUT/$NAME.mp4"
echo "== 4/5 cover + contact sheets (every 0.5 s, plain and with the safe box)"
ffmpeg -v error -y -ss "$(python3 -c "import json;e=json.load(open('$WORK/events.json'));print(e['open']+(2.4 if e.get('whistle',True) else 1.2))")" -i "$OUT/$NAME-silent.mp4" -frames:v 1 -update 1 "$OUT/cover.png"
rm -rf "$WORK/safe"; SAFE=1 node tools/video-render/ranking/render_ratings2.mjs "$WORK/data2.json" --stills "$(python3 -c "print(','.join(str(x/2) for x in range(0,int($DUR*2))))")" "$WORK/safe"
ffmpeg -v error -y -pattern_type glob -i "$WORK/safe/t*.jpg" -vf "scale=216:-1,tile=10x8" -frames:v 1 -update 1 "$OUT/contact-sheet-safe-box.png"
ffmpeg -v error -y -i "$OUT/$NAME-silent.mp4" -vf "fps=2,scale=216:-1,tile=10x8" -frames:v 1 -update 1 "$OUT/contact-sheet.png"
echo "== 5/5 done in $(( $(date +%s) - T0 )) s: $OUT/$NAME.mp4 (${DUR} s) + $NAME-silent.mp4"
