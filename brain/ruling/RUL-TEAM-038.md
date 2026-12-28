---
id: RUL-TEAM-038
type: ruling
client: team
tags: [team]
status: live
date: 2026-12-28
source: "docs/SAVED_WORK.md:1-19"
summary: Finished work goes onto Harry the same hour and unfinished work is copied to GitHub every 15 minutes; make builders' folders only with save-work.mjs new.
---
Harry, 28 Dec 2026, after a cloud computer was replaced and unpushed 3D work was lost: "ensure it never happens again".

How: `node scripts/backup/save-work.mjs new|save|status|restore`. A hook saves by itself. Say the last save time in every progress update.
