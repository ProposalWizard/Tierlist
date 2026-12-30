---
id: FACT-TEAM-008
type: fact
client: team
tags: [admin, process, style, team]
status: superseded
superseded_by: FACT-TEAM-009
date: 2026-12-24
source: "lib/liveTalk.ts:1-20"
summary: Live share (Admin → Videos) can talk back, "Claude, …" gets an answer out loud in the browser; the Claude chat waits silently and reads the whole session once, when "plan" is said or the share stops.
---
Harry, 24 Dec 2026: "you could respond to me even with a voice … like a Jarvis. But I don't necessarily need you to do stuff on my screen". It watches and talks only: the AI has no tools. Two parts. (1) Talk back: the name must open or close the sentence (or "respond"); it sees the screen now, up to 3 pictures and the words of the last 30 seconds ("last 2 minutes" for more), and answers in under 60 words with the computer's own voice; "stop" cuts it off. Same key and model as the Team room bots (ANTHROPIC_API_KEY, CLAUDE_BOT.model), its own limit of 5 pounds a month (TALK.capGbp; running total in the row live-tally). (2) scripts/live-watch.mts <code> --wait prints nothing until the end. Why: share SCFT6C (1 Nov 2026) showed the cost is the chat waking up, not the watching; the weekly bar stayed at 39% once it stopped waking for every sentence.
