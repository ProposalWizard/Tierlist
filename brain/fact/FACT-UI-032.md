---
id: FACT-UI-032
type: fact
client: ui
tags: [career, ui]
status: live
date: 2026-12-25
source: "lib/star/ballonDor.ts:117-142"
summary: Every career has an invented rival you chase in goals and the Golden Ball vote; if you win a major trophy and outscore him that season, you always finish above him in the vote.
---
Measured on two careers before this rule: you beat him in 2 of 4 seasons where
you won a major trophy, which felt unfair. Shown on Home ("4 goals behind ...")
and in Stats → Your rival. Test: tests/star/goldenRival.mts. The public
leaderboard needs star_legend_board.sql run first (Leo, 6 Oct 2026: friends
first, a public board only with cheat checks).
