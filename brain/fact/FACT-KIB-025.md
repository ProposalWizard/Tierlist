---
id: FACT-KIB-025
type: fact
client: kib
tags: [team, client-kib]
status: superseded
superseded_by: FACT-KIB-030
date: 2026-12-25
source: "tools/read-the-game/README.md"
summary: Read the Game (/read-the-game, team only) is the daily football IQ test, five real professional moments (ball, pass, defender, keeper, lights out), 0 to 100 each, one football IQ; runs in the browser, no server.
---
557 moments make 120 daily and 20 extra tests (tools/read-the-game/build.py). Professional matches only (SkillCorner, DFL); never the university data. Never rebuild the tests once people play them. The IQ scale is set with made-up players (random 71, ordinary fan 102, good 119, expert 135) until real results exist. Test tests/readTheGame.mts. To play either game on a phone without the site: node tools/play-page/build.mjs.
