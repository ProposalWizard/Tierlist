#!/bin/bash
# ship.sh teams : board previews, cards, R2 uploads, board page
cd /home/user/Tierlist/.recordings/wn; python3 board.py "$@"; cd ../../tools/video-render/idea-board; python3 upload_r2.py ../../../.recordings/wn/plan.json | grep -v "^$"; python3 build_board.py 2>&1 | tail -1; du -cm clips img | tail -1
