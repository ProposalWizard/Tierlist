---
id: FACT-KIB-023
type: fact
client: kib
tags: [engine, three-d, team, rule, client-kib]
status: live
date: 2026-12-25
source: "tools/gaffers/README.md:1-12"
summary: Gaffers (/gaffers, team only) is Leo's football card battler: own 3D rules in lib/gaffers (never the match engine, RUL-3D-001), 21 stickers, 6 divisions, saved per browser, computer rivals or a friend online by room code; all art, music and sound original and made by tools/gaffers. Same genre as Clash Royale, nothing copied from it.
---
Leo, 24 Dec 2026: "I wanna make football clash royale." Our own game in that genre: never use its name, characters, art, music, levels or look. Rules `sim.ts` (20 steps a second), stickers `cards.ts`, computer gaffer `bot.ts`, album, packs and divisions `save.ts`, picture and sound `view/`, screens `components/gaffers/`. Leo, 25 Dec 2026: "build the online mode so i can play a friend." Online = `net/`: both phones run the whole match from one seed and swap only orders, each set a few steps ahead (`lockstep.ts`); the room is a Supabase live channel named by a five-letter code, no table and nothing stored (`room.ts`, `wire.ts`). So `sim.ts` must stay exact: only + - * / and square root, no `.sort(`, no Math.random, or two phones drift apart. Friendlies: every sticker at the same level, no points, no packs. Two phones on different versions of the rules cannot start (`rulesPrint`). Test two tabs on a dev build with `?wire=local&lag=80`; tests `tests/gaffers/net.mts`. Locked by DevGate in app/gaffers/page.tsx, so a friend must be team or a tester; to open it, change that. One patch note for the whole job: 0.152. Not built: finding a stranger to play, saving to an account.
