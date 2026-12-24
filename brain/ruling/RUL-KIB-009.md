---
id: RUL-KIB-009
type: ruling
client: kib
tags: [rule, client-kib]
status: live
date: 2026-12-24
source: "tools/video-render/batch/points.py"
summary: Race videos (points, goals, trophies, cards) hold the WINNER for about 1.2 seconds, then end; never the old 6 or 7 second ending.
---
Mikey, 23 Dec 2026: the winner shows for about 1 to 1.2 seconds. Said again on 24 Dec 2026 after a new video
copied an old one's 6 second ending. When remaking an older video "exactly", keep its look and rules but use
this ending: `outro` 1.2 and `winSpeed` 2.2 (the crown and confetti play faster so they still finish).
