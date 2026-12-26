---
id: FACT-KIB-028
type: fact
client: kib
tags: [engine, career, team, rule, client-kib]
status: live
date: 2026-12-25
source: "Mikey, 25 Dec 2026"
summary: Pro Career (/pro-career, team only) is Mikey's own game, a whole match played as one man; it has its own match code in lib/star/live and never touches the Golden Ball career, its engine or its saves.
---
Mikey, 25 Dec 2026: build it apart from the real game, make it feel like FC played as one striker, always smooth, no commentary, no set highlights. Page app/pro-career, screen components/star/live, match lib/star/live/sim.ts. Plays with mouse and keyboard, a controller (pad.ts) or touch. Everything downloads before kick-off; nothing during play. Growing, signature moves, the endless league and the rival are in lib/star/live/career.ts (26 Dec 2026); on purpose there are no random prizes, nothing to buy and nothing lost for missing a day. The career (seven divisions, cup, manager, transfers, Golden Ball vote, Nations Cup, retirement at 35) is in season.ts. One against one online (26 Dec 2026): two.ts turns the match round so both people are "you", net.ts keeps two screens on one match (the room's owner runs it, the other predicts and is put right), online.ts is the room and lobby over the site's live line, with a direct device-to-device call when networks allow. Online teams are always equal; nothing earned counts. Progress is saved in the browser only; best scores also go to the table pro_career_board (supabase/migrations/pro_career_board.sql, RUN 26 Dec 2026). Scores come from the browser, so the table stays team only until matches are checked on the server. Tests tests/star/live{Sim,Match,Shots,Sits,Lessons,Moments,Feel,Still,Career,Clubs,Season,Two}.mts.
