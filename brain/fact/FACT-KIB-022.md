---
id: FACT-KIB-022
type: fact
client: kib
tags: [engine, three-d, team, rule, client-kib]
status: superseded
superseded_by: FACT-KIB-023
date: 2026-12-24
source: "tools/gaffers/README.md:1-6"
summary: Gaffers (/gaffers, team only) is Leo's football card battler: own 3D rules in lib/gaffers (never the match engine, RUL-3D-001), 21 stickers, 6 divisions, saved per browser, computer rivals only; all art, music and sound original and made by tools/gaffers. Same genre as Clash Royale, nothing copied from it.
---
Leo, 24 Dec 2026: "I wanna make football clash royale." Built as our own game in that genre: never use its name, characters, art, music, levels or look. Rules `sim.ts` (20 steps a second, same seed and same orders = same match, so online play can run it on both phones), stickers and prices `cards.ts`, computer gaffer `bot.ts`, album, packs and divisions `save.ts`, picture and sound `view/`, screens `components/gaffers/`. Locked by DevGate in app/gaffers/layout.tsx; to open it to everyone, take that out and link it from the home. How the art and sound are remade: tools/gaffers/README.md. One patch note for the whole job: 0.152. Not built: online play, saving to an account.
