#!/bin/bash
# save.sh "msg" teams... : commit + push the wherenow code, board source and these teams' board files
cd /home/user/Tierlist; m="$1"; shift; f="tools/video-render/wherenow tools/video-render/idea-board/ideas.json tools/video-render/idea-board/index.html tools/video-render/idea-board/r2_manifest.json"
for t in "$@"; do f="$f tools/video-render/idea-board/clips/b-now-$t.mp4 tools/video-render/idea-board/img/b-now-$t.jpg"; done
git add $f; git commit -qm "$m

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012yAPEaKEvWgRhvdPU4AZyA" -- $f; git push -q origin HEAD:ccr-e4ceba58-g6sz6t; git log --oneline -1
