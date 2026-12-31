---
id: FACT-KIB-031
type: fact
client: kib
tags: [engine, team, rule, client-kib]
status: superseded
superseded_by: FACT-KIB-032
date: 2026-12-27
source: "tools/mb/README.md:1-12"
summary: Mo and Barry (/mb, team and testers only) is Leo's two-player platformer, online by room code; an original game, all made in code, own rules in lib/mb, never the match engine. Two worlds on a walked map, an item game on a gate, a bag of stored items, loading that never freezes.
---
Replaces FACT-KIB-026 (its rounds 1 to 7 are the history). Still true: never add Nintendo's characters, levels, art, music or name. Each phone moves only its own player; enemies, lifts and bosses are sums of the level clock, and everything that happens is a short mark that is safe to repeat (`duo.ts`). Change a level: run `tests/mb/levels.mts` and `tests/mb/worlds.mts`. Bump `VERSION` in duo.ts when the rules, levels or messages change (9 now). Saved in the browser only. The voice has a second route through the room line (`relay.ts`).

Round 8 (27 Dec 2026, Mikey's playtest of the live version):
- Loading: the live game stood still for about 10 seconds going into a world. Places are now built in slices and their looks compiled in the background under a moving cover (`Engine.wait`, `View.fetch/ready`). On a machine with no graphics card the longest standstill went from 4.3 s to about 0.15 s. A new look must be a uniform in `clay.ts`, never a new shader.
- The gift pot and the pairs game are one game now, Pilfer's Gate (`gate.ts`, `Huts.tsx`; the trellis and the turns are gone): 18 panels, 7 item pairs (6 of one thing at most), 2 each of two thieves; the same thief twice loses everything; the door leaves with what you have; both players get every item.
- Items go into a bag (`Tally.bag`, `BagBar.tsx`) and one press on the map puts one on.
- Wider view, and arms with elbows that stay outside the body.
