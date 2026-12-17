#!/bin/bash
# Render the test reel's moments (run.mjs builtin) at 960x540, 15 fps, every director segment. Frames resume.
T=/home/user/Tierlist/.recordings/ucl-imperialism
cd "$(dirname "$0")"
for id in ${@:-left-foot finesse long-shot diving-header bicycle own-goal big-save woodwork red-card}; do
  echo "== $id"; node film-moves.mjs $T/moves-cache/tracks/$id.json $T/moves-test/$id 2>&1 | grep -v wrote
done
