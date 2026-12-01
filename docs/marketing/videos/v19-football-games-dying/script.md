# Knowitball short v19: "Everyone says football games are dying" (script v2, made)

- Stage: `check`. Made 1 Dec 2026: `knowitball-v19-football-games-dying.mp4` (34.6 s, 1080×1920, 30 fps, about 14 MB), `cover.png`, `contact-sheet.png`.
- What it is (Harry, 1 Dec 2026, rejecting v1): a simple **dev diary**. Not a version ladder, not a beta pitch. His words: "Everyone says football games are dying. So we are building one, with your help. We had a problem where the keeper was saving absolutely everything (show the crazy keeper saving free kicks). One on ones were also way too hard to score, so we fixed it. We are also starting to look into using motion capture to build our own 3D models and engines. Think of GTA 6 when you're not playing games, that's our aim. That's all we need to show, then some screenshots."
- Voice: ElevenLabs v4 through Higgsfield, preset voice Callum. 2.07 credits, one take. Whisper read the clean take back word for word (`build/vo-words.json`). Three silences were made longer so the saves and the goal have room (+0.96 s, +0.6 s, +0.3 s).
- Captions: CS-1 (Schibsted Grotesk 700, lower case, one word at a time, emphasis words 3× in #F8C86C). A soft shadow was added so they read over the grass. The game footage sits under a dark top band (y 0–330) so the toolbar of the test page never shows and the goal never hides behind the top line.
- Gens: **0**. No AI images. Every picture is the real game, a real capture, or a real repo still.

## Script v2

| Time (s) | Voice-over | On screen | Picture (all real) | Sound |
|---|---|---|---|---|
| 0.0–2.8 | "Everyone says football games are dying." | Top line from frame 1: "what should we fix next? 👇". Words one at a time; "dying" big and gold. | `patch-notes/pages/0.150/clips/walk22.mp4` (the 3D walk-out), black and white, slow push in | Hit on "dying" |
| 2.8–6.05 | "So we're building one. With your help." | "help" big | Colour comes back: the title screen (`public/home/site/game-title.webp`), then the 3D knee-slide goal (`game-goal.webp`), each as a card on a blurred copy | Whoosh per cut |
| 6.05–11.75 | "We had a problem. The keeper was saving absolutely everything." | Tag "free kicks · real game footage". "SAVED 1/3", "2/3", "3/3" as each one is saved. "everything" big. | **Fresh recording**: three free kicks in a row, each saved, filmed frame by frame from the real engine (Infinite Highlights, only free kicks). Wide on the strike, push in on the keeper, slowed on the save. | Kick, keeper save, crowd groan on the third |
| 11.75–14.75 | "One-on-ones were also way too hard to score." | Tag "one-on-ones · real game footage". Aim arrow, "WHERE DO YOU STRIKE IT?", then "SAVED". "score" big. | **Fresh recording**: a close one-on-one, the keeper dives and saves it | Kick, save, groan |
| 14.75–17.15 | "So we fixed it." | "GOAL", then, once the game's GOAL banner has gone (16.1 s), a box "one-on-ones scored (v0.1)" counting 9.8% → 47.6%. "fixed" big. | **Fresh recording**: a one-on-one past the keeper, confetti | Net, crowd |
| 17.15–19.4 | "We're also starting to use motion capture…" | Tag "real motion capture data". "capture" big. | A real capture (CMU Motion Capture Database, subject 11, trial 01, a kick) drawn as a marker skeleton. This is the source the game's `mocap.glb` clips are built from (`tools/mocap3d`). | Whoosh |
| 19.4–22.95 | "…to build our own 3D players and our own engine." | Tag "our 3D player, frame by frame". "3D" big. | The walk-cycle posture sheet (`patch-notes/pages/0.151/img/walk.jpg`), then the 3D player walking out (`0.150/clips/walk1.mp4`) | |
| 22.95–26.45 | "Think GTA 6, for when you're not playing matches." | "GTA 6" big. | Fast cuts of the off-pitch 3D life: garden and car (`trees.mp4`), the drinks fridge (`walkhouse.mp4`), the sofa and TV (`fp.mp4`), falling off the treadmill (`gym.mp4`, "WHOA!") | Whoosh per cut |
| 26.45–27.9 | "That's our aim." | "aim" big | The walk-out again, now in colour | |
| 27.9–29.3 | "Here's where it's at." | | Four quick real screenshots: the in-game phone (sponsors), the bench press, keepie-uppies in the garden, the 3D garden (`0.150/img/phone-p.jpg`, `0.151/img/gym-bench.jpg`, `0.150/img/loadgarden-p.jpg`, `0.150/img/trees-p.jpg`) | |
| 29.3–31.7 | "What should we fix next? Comment below." | The top line grows to the centre: "what should we fix next? 👇", then "comment below" | The last screenshot, blurred and dimmed | |
| 31.7–34.6 | "Follow for more." | End card: logo, **JOIN THE DISCORD / discord.gg/4kvXDZRBnh** (biggest), green pill "knowitball.co.uk/beta", "FOLLOW FOR MORE" | `public/brand/knowitball-icon.png` | |

VO: 79 words. Final mix -14.4 LUFS, true peak -1.2 dB. Whisper on the finished video read every line right except "building one", which it heard as "building them" under the game sound; the clean take reads "one".

## Where each claim comes from

| Claim | Source |
|---|---|
| The keeper saved almost every free kick | v0.135 (Leo, 1 Nov 2026): "A perfect free kick into the very top corner was saved almost every time" (11% → 79%). In the first filming run the keeper saved all 8 free kicks first time (the second run: 4 of 5, one hit the wall), so the footage shows the game as it is today (an ordinary free kick still goes in about 16% of the time, v0.135). |
| One-on-ones were too hard, then fixed: 9.8% → 47.6% | v0.1, "Scoring was halved. Now it isn't." (`lib/patchNotesData.ts`, bars "One-on-one" was 9.8, now 47.6). The footage is today's game, not v0.1. |
| Motion capture | `tools/mocap3d/README.md`: real CMU captures retargeted onto our 3D people (`public/star/anims3d/mocap.glb`). The skeleton shown is CMU trial 11_01 (the `kick_r` source in `clipdefs.py`), free for all uses (`public/star/anims3d/LICENSE-mocap.txt`). |
| GTA 6 | Said as an aim only ("that's our aim"). No GTA footage, logo or claim. |

## Post caption

Everyone says football games are dying. So we're building one, with your help. The keeper used to save absolutely everything, one-on-ones were way too hard, and now we're starting on motion capture. What should we fix next? Join the Discord: discord.gg/4kvXDZRBnh #football #indiegame #gamedev #footballgame #knowitball

## Pinned comment

What should we fix next? Every answer gets read by the three of us. Beta and updates in the Discord: discord.gg/4kvXDZRBnh

No fake comments or accounts (RUL-KIB-009).

## How it was made (to redo it)

1. Footage: `build/fk.mjs` films chances from `/star-highlights-dev` frame by frame with `scripts/film/vclock.mjs` (`node fk.mjs "FREE KICK" 10 <out>`; `"ONE ON ONE"` for one-on-ones), on a local dev server, signed out, at 3× (1170×2532). Takes used: free kicks t03, t04, t05; one-on-ones t04 (save) and t05 (goal).
2. Two filming-only guards were added in the throwaway copy of the game, NOT committed: `popupTone` and the pop-up `Caption` skip an undefined word. Under the frame-stepped clock a pop-up arrived with no word and crashed the page ("Cannot read properties of undefined (reading 'startsWith')", `lib/star/mikeyPopups.ts`). Not seen in real time. Worth a look.
3. `build/sticks.py` draws the CMU capture. `build/segs.json` is the edit; `build/compose.py` (frames, audio), `build/overlay.html` + `overlay.cjs` (captions), `build/endcard.html`.

## Rejected v1 (kept for the record)

Harry, 1 Dec 2026: "don't think u rlly understand what this vid is." v1 told a version ladder and a beta pitch; v2 is the dev diary he described.

### Knowitball short v19: "Everyone says football games are dying" (script v1)

- Stage: `script` (not locked). Nothing made yet: no voice, no frames, no gens.
- Format: the "everyone tells you… but…" explainer from `decode.md`, cut to 40 s. White void, one indigo (#2A0E8F) for breather cards, flat diagrams drawn in HTML canvas, real game pictures popping into them.
- Captions: CS-1 (clean grotesk, lower case, one word at a time, `docs/marketing/knowitball-editing-style.md`) with the reference's one serif-italic emphasis word per beat. A fixed small top line from frame 1 carries the comment bait (RUL-KIB-009).
- Voice: voice E (FACT-KIB-010). Read pace about 2.7 words a second.
- Rules: real game pictures only (RUL-KIB-002); no badges or real player names on screen (RUL-KIB-003); every number from a patch note, nothing claimed that is not built (RUL-KIB-004); ends "Follow for more." (RUL-KIB-005).
- Gens: **0 needed.** Every game picture is real (`assets.md`). The future beats show the CURRENT game, framed as what the beta grows into (Harry, 1 Dec 2026). Higgsfield stays off anyway (RUL-3D-002).
- Format: 1080×1920, 30 fps (FACT-KIB-003); captions inside the safe area (FACT-KIB-004).

#### The three hooks (premise check)

| # | Hook (first 3 s) | The story | Why it might win |
|---|---|---|---|
| **A (chosen)** | "Everyone says football games are dying. So three mates are building one. In public." | Belief → we started here (v0.1) → it's this now → beta starts you back at the start → watch it grow | Closest to the reference's shape (belief, then the turn). Only talks about us. |
| B | "Everyone says football games are dying. Here's version 0.1 of ours." | Opens on the worst early picture (the goal missing off screen), then the version ladder | Funnier first frame; weaker turn, because the "so" is missing |
| C | "This keeper saved almost everything. Ten weeks later, it's this. And beta players start back here." | Pure before/after; the "dying" line drops to a caption | Strongest picture contrast; loses the debate bait of "dying" |

No line says anything about another game or company. "Dying" is put as what people say, not as a fact we claim.

#### Script (hook A)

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

#### Post caption

Everyone says football games are dying. 3 of us are building one in public: 146 patch notes in. Closed beta players start on the early build and watch it grow. Codes in our Discord: discord.gg/4kvXDZRBnh #football #indiegame #gamedev #footballgame #knowitball

#### Pinned comment (suggested)

What would bring you back to football games? Best answers go to the team. Beta codes: discord.gg/4kvXDZRBnh

No fake comments or accounts (RUL-KIB-009). No date promised for any feature (RUL-KIB-004).

#### Open points before lock

1. "Start on the early build" is Harry's word in chat (1 Dec 2026), not in a patch note yet. Put it in the next patch note before posting (RUL-KIB-004).
2. One word to confirm: is the beta's first build called "v0.1" or "version 1" on screen? The script says "BETA · DAY 1" to avoid both.
3. Recount the patch notes on render day (146 on 1 Dec 2026).
