---
id: FACT-KIB-030
type: fact
client: kib
tags: [team, client-kib]
status: live
date: 2026-12-26
supersedes: FACT-KIB-025
source: "tools/read-the-game/README.md:1-50"
summary: Read the Game (/read-the-game, team only) is the daily football IQ test, five different kinds of round a day out of 17, at least 3 from real matches, 0 to 100 each, one football IQ; runs in the browser, no server.
---
Real (8 kinds): real goal, what next, penalty, free kick, the pass, the keeper, lights out, best chance. Ours (9): trick shot, three kicks, long ball, bounce, dribbler, the skill, tackle, goal line, offside. Never call ours real; our data has no offside calls. In penalties and free kicks the taker, match, place and corner are real, the flight is ours. Which day gets which: lib/readTheGame/kinds.ts (never two of a kind in a day, none from the day before). Physics answers are worked out by the same ball the player sees. Never change the lists or the day rule once people play: it changes days still to come and dares. The IQ scale is set with made-up players (random 76, fan 101, good 115, expert 134) until real results exist. Old saves keep days, streak and IQ. Test tests/readTheGame.mts. On a phone without the site: node tools/play-page/build.mjs.
