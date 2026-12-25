---
id: FACT-TEAM-009
type: fact
client: team
tags: [admin, process, deploy, style, team]
status: live
date: 2026-12-25
source: "scripts/live-watch.mts:1-41"
summary: Live share starts on the Admin home, keeps running between pages, answers out loud, and hands spoken changes to one Claude chat, which makes them and puts them live only after "push it live".
---
Harry, 25 Dec 2026: "does it then act in the clawed chat and make changes as quickly as possible and push them live? Because that is the next step." Replaces FACT-TEAM-008.
Three parts. (1) The quick AI in the browser answers (Team room key, CLAUDE_BOT.model, 5 pounds a month, TALK.capGbp). It starts on the live words, not the finished line, and sees a film strip of the last seconds. It has no tools: a change becomes a JOB line. (2) One Claude chat, connected by the pasted line, waits in scripts/live-watch.mts, which prints nothing until a change, "plan", the end or a failed push. It is handed the words, the picture and the file to open first. It answers with --say, --done and --picture in the same command that waits again, so a change costs one wake. (3) scripts/live-ship.mjs puts only that change on origin/main, one push at a time, after the checks, never forced, and says "it's live" once the site really runs it.
Rules: "push it live" has to be said; a question or a "don't" is not a yes (saysLive in lib/liveTalk.ts, tests/star/liveTalk.mts). A new chat for each share is cheaper than an old long one. How much a push checks is QUICK_PUSH in live-watch.mts: false = every test (PRO-TEAM-001) until Harry says otherwise. The key in the pasted line lets that chat talk into that one share and nothing else (lib/livePass.ts).
