---
id: FACT-KIB-022
type: fact
client: kib
tags: [career, data, client-kib]
status: superseded
superseded_by: FACT-KIB-023
date: 2026-12-28
source: "tools/video-render/batch/pl_table.py"
summary: The "Matchweek, results to new table" video is a type; ten fixture cards flip to scores, then each result is applied to the table in playing order; made for Premier League 2026/27 week 17, scripts pl_table.py week and tally/plweek.html.
---
Mikey, 28 Dec 2026. 1.5 s a game, about 26 s. Refresh after a finished week: `pl_table.py fetch`, `week`, `sound_week`, render, `thumb_week`.
