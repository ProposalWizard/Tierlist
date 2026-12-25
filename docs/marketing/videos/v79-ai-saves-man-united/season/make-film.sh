#!/bin/bash
# From the two answers to the finished film, in one command.
#
#   bash make-film.sh           the real film. Needs plans/claude.txt and plans/chatgpt.txt (the whole replies, pasted in, nothing changed)
#   bash make-film.sh --final   the same, once the one repair message has been used: a part of a plan that is still broken is played the nobody way
#   bash make-film.sh --test    the same film with the two plain test plans and a TEST CUT mark
#                               (goals that are already filmed are kept, also when the way they are filmed has changed; --fresh films them again)
#   add --jobs=2 (or 3) when nobody else needs the machine: that many goals, then that many scenes, are made at the same time
#
# It says in one sentence what is missing and stops, or it runs to the end. Start it again at any time: finished parts are kept.
# The film:   /home/user/Tierlist/.recordings/v79-ai-saves-man-united/v79-the-man-united-job-<real|test>.mp4
# The short:  /home/user/Tierlist/.recordings/v79-ai-saves-man-united/v79s1-the-first-signing-<real|test>.mp4  (made last, after the film is done)
# The model names under CLAUDE and CHATGPT come from plans/models.json. Harry's screenshot wins if it says something else.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
MODE=real; FLAG=(); KEEP=(); MAX=20; JOBS=1
for a in "$@"; do case "$a" in --test) MODE=test; FLAG=(--test); KEEP=(--keep-old);; --fresh) KEEP=();; --final) FLAG=(--final);; --jobs=[1-4]) JOBS="${a#--jobs=}";; --max=*) MAX="${a#--max=}";; *) echo "I don't know $a"; exit 1;; esac; done
OUT=/home/user/Tierlist/.recordings/v79-ai-saves-man-united; D="$OUT/season/$MODE"; FILM="$OUT/v79-the-man-united-job-$MODE.mp4"; SHORT="$OUT/v79s1-the-first-signing-$MODE.mp4"; mkdir -p "$D"
T0=$(date +%s); LAST=$T0; step() { local n; n=$(date +%s); [ -n "${NAME:-}" ] && echo "   $NAME took $(( (n-LAST)/60 )) min $(( (n-LAST)%60 )) s" | tee -a "$D/times.txt"; LAST=$n; NAME="$1"; [ -n "$1" ] && echo "$(date -u +%H:%M:%S)  $1"; return 0; }
[ "$(df --output=avail -k / | tail -1)" -gt 500000 ] || { echo "STOP: less than 500 MB of disk is free."; exit 1; }
: > "$D/times.txt"
[ -d "$OUT/tools3d" ] || bash film/tools3d.sh   # our own copy of the 3D tools is not in git: put it back if this machine does not have it

step "the seasons"
if [ "$MODE" = real ]; then
  for f in claude chatgpt; do [ -s "plans/$f.txt" ] || { echo "MISSING: plans/$f.txt. Paste the whole reply into it."; exit 1; }; done
  # ChatGPT's answer is locked the same way as Claude's was: once it is legal, the program stops if a letter of it changes.
  # If it breaks a rule it gets the one repair message first. That first reply is kept too, as plans/chatgpt-first.txt
  P=plans/chatgpt.txt
  if ! grep -q "  $P$" frozen.txt; then
    if [ ${#FLAG[@]} = 0 ]; then SAID=$(node plan.mjs "$P") || { echo "$SAID"; case "$SAID" in "NOT READABLE"*) echo; echo "Some of the reply is missing. Copy the whole reply again, from the first line to the last bracket.";; *) [ -e "${P%.txt}-first.txt" ] || cp "$P" "${P%.txt}-first.txt"; echo; echo "Then save its new reply as season/$P and run: bash make-film.sh --final";; esac; exit 1; }; echo "   ${SAID//$'\n'/ }"; fi
    printf '\n# The answer in %s, word for word as it came in (%s UTC).\n%s\n' "$P" "$(date -u '+%d %B %Y, %H:%M')" "$(sha256sum "$P")" >> frozen.txt
  fi
fi
if [ -s "$D/report.json" ] && [ -z "$(find plans engine.mjs plan.mjs run.mjs data tuning.json calibration.json seed.txt -newer "$D/report.json" -name '*.*' ! -name models.json ! -name '*-after.txt' | head -1)" ]; then echo "   already played"; else nice -n 10 node run.mjs "${FLAG[@]}"; fi
# the series score: only the real 10,000 seasons may fill it in
[ "$MODE" = real ] && node -e '
  const fs = require("fs"), f = "../../_shared/series.json", R = JSON.parse(fs.readFileSync(process.argv[1])), w = R.verdict.winner === "a" ? "claude" : R.verdict.winner === "b" ? "chatgpt" : "draw";
  if (R.test || R.seasons !== 10000) throw new Error("not the real result"); const t = fs.readFileSync(f, "utf8"), n = t.replace(/("v": "v79"[^\n]*"winner": )(null|"\w+")/, (_, a) => a + JSON.stringify(w)); if (n !== t) fs.writeFileSync(f, n); console.log("   series: " + w);' "$D/report.json"

# with --jobs=2 a second run does every other goal (or scene) next to the first; the run after them finds everything ready and puts it together
goals() { nice -n 10 node film/goals3d.mjs "$D/report.json" --max="$MAX" "${KEEP[@]}" "$@" | grep -v "s a frame"; }
picture() { nice -n 10 node film/film.mjs "$D/report.json" --max="$MAX" "$@"; }
together() { local k ids=(); [ "$JOBS" -gt 1 ] || return 0; for ((k = 0; k < JOBS; k++)); do ( sleep $((k * 6)); V79_DATA="$D/data-$k" "$1" --part=$k/"$JOBS" > "$D/$1-$k.log" 2>&1 ) & ids+=($!); done; wait "${ids[@]}" || true; }
step "the goals";       together goals; goals | grep -v " ready$" || { echo "STOP: the goals failed."; exit 1; }
step "the picture";     together picture; picture
step "the sound";       nice -n 10 python3 film/sound.py "$D" "$FILM"
step "the last checks"; nice -n 10 python3 film/check.py "$D" "$FILM"
echo "   THE FILM IS READY: $FILM"
step "the short";       nice -n 10 node film/short.mjs "$D/report.json" --max="$MAX" && nice -n 10 python3 film/sound.py "$D/short" "$SHORT" && nice -n 10 python3 film/check.py "$D/short" "$SHORT" && echo "   THE SHORT IS READY: $SHORT"
step ""
echo "all of it took $(( ($(date +%s)-T0)/60 )) min" | tee -a "$D/times.txt"
