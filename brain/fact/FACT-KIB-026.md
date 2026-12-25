---
id: FACT-KIB-026
type: fact
client: kib
tags: [engine, team, rule, client-kib]
status: live
date: 2026-12-25
source: "tools/mb/README.md:1-8"
summary: Mo and Barry (/mb, team and testers only) is Leo's two-player platformer, online by room code; an original game whose characters, places, art, music and sound are its own, all made in code. Own rules in lib/mb, never the match engine.
---
Leo, 25 Dec 2026, asked for a two-player online run-and-jump game for himself and a friend. He asked for a copy of a Nintendo game; that was not built: never add its characters, levels, art, music or name. Each phone moves only its own player; enemies, lifts and the boss are sums of the level clock, and everything that happens is a short "mark" that is safe to repeat (`duo.ts`), so a lost message mends itself. Change a level: run `tests/mb/levels.mts`, which proves the bell and all three seeds can be reached. Bump `VERSION` in duo.ts when the rules or levels change. Saved in the browser only. Round 2 added 5 lives each, a continues count that both players see (fewest leads), carrying and throwing, and slams that knock the other player away. Round 3 added four far places (Millrace, The Breathing Caves, The Old Oak, Dusk Fair), water wheels, warm wind, hidden rooms, chimes, hopper legs, the pebble coat, clovers, a bell both players ring, and a wide view. Renamed Mo and Barry on 25 Dec 2026 (was Moss & Bramble; code files keep the old name). One patch note: 0.166.
