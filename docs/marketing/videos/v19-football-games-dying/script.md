# Knowitball short v19: "Everyone says football games are dying" (script v1)

- Stage: `script` (not locked). Nothing made yet: no voice, no frames, no gens.
- Format: the "everyone tells you… but…" explainer from `decode.md`, cut to 40 s. White void, one indigo (#2A0E8F) for breather cards, flat diagrams drawn in HTML canvas, real game pictures popping into them.
- Captions: CS-1 (clean grotesk, lower case, one word at a time, `docs/marketing/knowitball-editing-style.md`) with the reference's one serif-italic emphasis word per beat. A fixed small top line from frame 1 carries the comment bait (RUL-KIB-009).
- Voice: voice E (FACT-KIB-010). Read pace about 2.7 words a second.
- Rules: real game pictures only (RUL-KIB-002); no badges or real player names on screen (RUL-KIB-003); every number from a patch note, nothing claimed that is not built (RUL-KIB-004); ends "Follow for more." (RUL-KIB-005).
- Gens: **0 needed.** Every game picture is real (`assets.md`). The future beats show the CURRENT game, framed as what the beta grows into (Harry, 1 Dec 2026). Higgsfield stays off anyway (RUL-3D-002).
- Format: 1080×1920, 30 fps (FACT-KIB-003); captions inside the safe area (FACT-KIB-004).

## The three hooks (premise check)

| # | Hook (first 3 s) | The story | Why it might win |
|---|---|---|---|
| **A (chosen)** | "Everyone says football games are dying. So three mates are building one. In public." | Belief → we started here (v0.1) → it's this now → beta starts you back at the start → watch it grow | Closest to the reference's shape (belief, then the turn). Only talks about us. |
| B | "Everyone says football games are dying. Here's version 0.1 of ours." | Opens on the worst early picture (the goal missing off screen), then the version ladder | Funnier first frame; weaker turn, because the "so" is missing |
| C | "This keeper saved almost everything. Ten weeks later, it's this. And beta players start back here." | Pure before/after; the "dying" line drops to a caption | Strongest picture contrast; loses the debate bait of "dying" |

No line says anything about another game or company. "Dying" is put as what people say, not as a fact we claim.

## Script (hook A)

| Time (s) | Voice-over | On screen (CS-1 + emphasis) | Visual source | Sound |
|---|---|---|---|---|
| 0.0–2.4 | "Everyone says football games are dying." | Top line, whole video until the end card: "what would bring you back? 👇". Words build one at a time above the player: "everyone says football games are", then "*dying.*" huge, black serif italic. | REAL: `patch-notes/pages/0.150/clips/walk1.mp4`, cut out onto a white void, walking left to right (the reference's walking man). | Hit on frame 1; soft whoosh |
| 2.4–4.6 | "So three mates are building one. In public." | Indigo card, small white "so…" (0.5 s). Then white: three black dots slide in, "three mates", then "*in public.*" | DRAWN (HTML canvas, no gen). The dots echo the reference's "you" dot. | Pop per dot |
| 4.6–7.6 | "Day one. September. The keeper saved almost everything." | Stamp "v0.1 · 21 SEP". Ring round the yellow keeper. "*saved*". | REAL: `patch-notes/pages/0.1/img/gallery-home.png` (crop to pitch). | Game keeper-save sfx (`public/sfx/`) |
| 7.6–9.6 | "One-on-ones went in nine point eight percent." | Huge red "9.8%". | REAL: `patch-notes/pages/0.1/img/sim.png`. Number: v0.1 "Scoring was halved" bar, One-on-one was 9.8. | Low hit |
| 9.6–11.6 | "Four bugs later? Forty-seven point six." | Counter 9.8% → 47.6% in green. | REAL: same still, zoom punch. Number: v0.1 bar, now 47.6. | Riser, net sfx |
| 11.6–16.0 | "Then we kept going. A hundred and forty-six patch notes." | The reference's growth bars, re-made: four tilted indigo bars grow, labelled v0.1 → v0.4 → v0.10 → v0.151, a real still popping above each (as the reference pops thumbnails). Counter "146 patch notes". | REAL: `0.1/img/gallery-home.png`, `0.4/img/played.png`, `0.9/img/trial-aim.jpg`, `0.10/img/kit-clash.jpg`. Count: `lib/patchNotesData.ts` (recount on render day). | Tick per bar |
| 16.0–17.0 | "Now?" | Indigo card, white "now?" | DRAWN | Silence, 0.3 s |
| 17.0–24.0 | "A whole career. From a trial… to the Golden Ball. Your own gym. Sponsors on your phone. A 3D home." | One picture a second, each with one caption word: "*career*", "trial", "gym", "sponsors", "home". | REAL: `public/home/site/game-title.webp` (ROAD TO THE GOLDEN BALL), `public/home/site/game-goal.webp`, `patch-notes/pages/0.150/clips/gym.mp4` (v0.151: gym live from Training), `patch-notes/pages/0.150/img/phone-p.jpg` (v0.150: apps in the 3D phone, live), `patch-notes/pages/0.150/img/trees-p.jpg` (v0.150, live). | Crowd swell (game sfx), whoosh per cut |
| 24.0–25.4 | "But you won't start here." | Indigo card, huge white "but…" | DRAWN | Whoosh, then cut the bed |
| 25.4–28.4 | "You start here." | Hard cut back to the v0.1 pitch. Stamp "BETA · DAY 1". "*here.*" | REAL: `patch-notes/pages/0.1/img/gallery-home.png` | Single click |
| 28.4–34.4 | "Closed beta. Codes through our Discord. Everything you just saw is already built. You unlock it, update by update. And your save carries through." | The growth bars again, now filling from the v0.1 still towards the gym still. Words: "closed beta", "*already built*", "update by update", "your save carries through". | REAL stills as above. Claims: v0.149 (closed beta in Discord with codes; updates only add, so saves carry through); "start early, grow" = Harry, chat 1 Dec 2026. | Tick per bar, riser |
| 34.4–37.4 | "So what would bring you back to football games? Comment below." | The top line grows to full size, centre: "what would bring you back to football games? 👇" Small pill later: "❤️ if you'd play v0.1". | DRAWN | 0.4 s pause after the question (style guide §6) |
| 37.4–40.5 | "Follow for more." | End card: RTGB trophy icon, "Join the Discord / discord.gg/4kvXDZRBnh" (biggest line), green pill "knowitball.co.uk/beta", "FOLLOW FOR MORE". | REAL: `public/home/site/rtgb-icon.webp` | Hit, then silence |

VO: 96 words, about 36 s at voice E pace; the end card holds 3 s.

## Post caption

Everyone says football games are dying. 3 of us are building one in public: 146 patch notes in. Closed beta players start on the early build and watch it grow. Codes in our Discord: discord.gg/4kvXDZRBnh #football #indiegame #gamedev #footballgame #knowitball

## Pinned comment (suggested)

What would bring you back to football games? Best answers go to the team. Beta codes: discord.gg/4kvXDZRBnh

No fake comments or accounts (RUL-KIB-009). No date promised for any feature (RUL-KIB-004).

## Open points before lock

1. "Start on the early build" is Harry's word in chat (1 Dec 2026), not in a patch note yet. Put it in the next patch note before posting (RUL-KIB-004).
2. One word to confirm: is the beta's first build called "v0.1" or "version 1" on screen? The script says "BETA · DAY 1" to avoid both.
3. Recount the patch notes on render day (146 on 1 Dec 2026).
