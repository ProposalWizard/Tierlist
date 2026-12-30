---
id: RUL-TEAM-039
type: ruling
client: team
tags: [rule, team]
status: live
date: 2026-12-28
source: "tests/star/README.md:3-9"
summary: Nothing goes live while one is red: run every automatic check (npm run test:star) before every go-live, and fix the game or the out-of-date check, never skip one.
---
From card M63 (Harry: build every card's suggested option, 28 Dec 2026). On that day 10 of 632 checks were always red, so a new red one said nothing.

Red because the game is wrong: fix the game. Red because the game was changed on purpose: change what the check expects in the same piece of work, and say so. Never loosen, skip or switch one off.
