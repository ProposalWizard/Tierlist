---
id: PRO-KIB-004
type: process
client: kib
tags: [client-kib]
status: live
date: 2026-12-14
source: "docs/marketing/team-system.md:37-38"
summary: Every marketing workstream has a skill, an agent and a praise log; load the skill and the praise log before the work; append Harry's praise or criticism to the praise log in the same commit.
---
Harry, 14 Dec 2026: "make an agent and skill based on the original video and whenever i have praised the output and we can update it - we shld do this for all things we are working on".
- Why: each new chat forgot the method that earned his praise and freestyled (e.g. the thumbnail lab protocol on the Mbappe chop video).
- Where: `.claude/skills/<name>/SKILL.md` + `praise-log.md`, `.claude/agents/<name>.md`. The list of workstreams is in `docs/marketing/team-system.md` (section "Workstream skills").
- Each praise log names the original video the format copies, and has rows: date, PRAISE / CRITICISM / RESULT, his exact words, which output, the file.
- An agent's hand-back starts with a `LOADED:` line naming the skill and praise log it read.
- When the method changes, change SKILL.md in the same commit as the praise-log row.
