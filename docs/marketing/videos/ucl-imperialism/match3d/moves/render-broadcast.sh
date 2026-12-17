#!/bin/bash
# The broadcast test reel (Harry's eight notes, 17 Dec 2026): ten moments (broadcast-test.json), filmed two at a time
# at 960x540, 15 fps, every director segment; then the reel and sheet. Frames are deleted once the reel is made.
#   bash render-broadcast.sh            -> .recordings/ucl-imperialism/broadcast-test/reel.mp4, sheet.jpg
set -e
B=/home/user/Tierlist/.recordings/ucl-imperialism/broadcast-test
cd "$(dirname "$0")"
node run.mjs broadcast-test.json $B/tracks > /dev/null
node build-page.mjs > /dev/null
IDS=$(node -e 'console.log(require("./broadcast-test.json").map((s) => s.id).join(" "))')
printf '%s\n' $IDS | xargs -P 2 -I{} sh -c "node film-moves.mjs $B/tracks/{}.json $B/{} 2>&1 | grep -v wrote | sed 's/^/{}: /'"
node reel.mjs --out=$B --tracks=$B/tracks $IDS
[ "$KEEP" = "1" ] || for id in $IDS; do rm -f $B/$id/f*.jpg; done
