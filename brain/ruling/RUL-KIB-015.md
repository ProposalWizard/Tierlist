---
id: RUL-KIB-015
type: ruling
client: kib
tags: [rule, client-kib]
status: live
date: 2026-12-14
source: "docs/marketing/rulings/2026-12-14-no-scratch-render.md:3-5"
summary: Never re-render a video from scratch. A new version re-renders only the scenes that changed and reuses every other scene from the last version; the time estimate counts changed scenes only.
---
Harry, 14 Dec 2026, on a 2-hour estimate for v5 of the Mbappé chop: "this should not take that long ... voiceover should take 5 mins, there's only two facecam shots - then the rest is maybe 20-30 mins", then "how do we make this a complete hard rule to never do the from scratch thing".
- Every long or short video build caches each scene's frames, keyed on that scene's code, assets and timing. A re-run renders only scenes whose key changed.
- New voice timing alone: re-time (cut, hold or trim) the cached scene, don't redraw it, unless the motion must change.
- A full redraw needs the build's explicit `--from-scratch` flag and Harry's yes, said in the reply before it runs.
- Estimates: list the scenes that change and their render time; never quote a whole-video render time for a fix round.
- Rough targets: voice cut from takes ~5 min, each facecam shot ~2-3 min, a fix round 20-40 min.
