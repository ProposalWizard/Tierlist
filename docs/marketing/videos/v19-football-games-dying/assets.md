# v19 assets: real visuals we already have

Every picture below is in the repo and shows the real game. Era = the patch note it comes from.
Gens needed for game features: **0** (Harry, 1 Dec 2026: "potential gameplay is our current gameplay").

## The 15 best

| # | Path | Era | Shows | Use in v19 |
|---|---|---|---|---|
| 1 | `patch-notes/pages/0.1/img/gallery-home.png` | v0.1 (21 Sep 2026) | Flat 2D one-on-one: green pitch, dots for men, the keeper in yellow, dev buttons | "Day one" and "you start here" |
| 2 | `patch-notes/pages/0.1/img/sim.png` | v0.1 | Same chance after "Simulate" | 9.8% → 47.6% beat |
| 3 | `patch-notes/pages/0.1/img/editor.png` | v0.1 | Chance editor, "not a one-on-one" warning in red | Version ladder montage |
| 4 | `patch-notes/pages/1.0/img/0.1-before-goal-missing.jpg` | v0.1 (shown in 1.0) | The goal not even on screen | "Where it started" laugh beat |
| 5 | `patch-notes/pages/0.4/img/played.png` | v0.4 (22 Sep) | First played chance, top-down | Ladder |
| 6 | `patch-notes/pages/0.9/img/trial-aim.jpg` | v0.9 (24 Sep) | Trial penalty, "drag back to aim" | Ladder |
| 7 | `patch-notes/pages/0.9/img/match-pen.jpg` | v0.9 | Penalty in a match | Ladder |
| 8 | `patch-notes/pages/0.10/img/kit-clash.jpg` | v0.10 (24 Sep) | Kits clashing, white v white | Ladder (honest early bug) |
| 9 | `public/home/site/game-title.webp` | current | Title: KNOWITBALL, ROAD TO THE GOLDEN BALL, "Every legend starts with a trial" | "It's this now" opener |
| 10 | `public/home/site/game-goal.webp` | current | 3D goal celebration, knee slide, crowd | "It's this now" |
| 11 | `patch-notes/pages/0.150/clips/walk1.mp4` (5 s) | v0.150 (28 Nov, live) | 3D player walking out | Hook picture (mirrors the ref's walking man) |
| 12 | `patch-notes/pages/0.151/img/gym-bench.jpg` + `clips/gym.mp4` in 0.150 (5 s) | v0.151 (live: gym from Training, 13 exercises) | 3D bench press mini-game | "It's this now" |
| 13 | `patch-notes/pages/0.150/img/phone-p.jpg` | v0.150 (live: apps in the 3D phone) | Hand holding the in-game phone: sponsors, signing-on payment £1,900 | "It's this now" |
| 14 | `patch-notes/pages/0.150/img/trees-p.jpg` | v0.150 (live) | 3D garden, your player running | "It's this now" |
| 15 | `public/home/site/rtgb-icon.webp` | current | The Road to the Golden Ball trophy icon | End card logo |

## Kept out, and why

- `public/home/site/game-home.webp`, `docs/stills/full-ui/now-home.png`, `patch-notes/pages/0.150/img/loadmatch-p.jpg`: real club badges (Arsenal, Man City) on screen. A game ad follows RUL-KIB-003. Usable only cropped below the badge row.
- `docs/stills/golden-ball-rename/05-night-drawn.png`, `06-night-result.png`: real player names (Saka, Mbappé) and a cookie banner.
- `public/home/site/hero-player.webp`: marketing art, not gameplay. If used, it carries ILLUSTRATION (RUL-KIB-002).

## Numbers and where each comes from (RUL-KIB-004)

| Number | Source |
|---|---|
| One-on-ones scored 9.8%, then 47.6% after four bugs | v0.1, "Scoring was halved. Now it isn't." (`lib/patchNotesData.ts`, the v0.1 entry, bars "One-on-one" was 9.8, now 47.6) |
| v0.1 published 21 Sep 2026 | v0.1 `publishedAt` |
| 146 patch notes so far | Count of `"version":` entries in `lib/patchNotesData.ts` on 1 Dec 2026. Recount on the day of the render. |
| Closed beta: Discord, codes; updates only add, saves carry through | v0.149, "60 days: closed beta in Discord…", "Game updates only add, never take a finished feature away" |
| Beta starts on an early build and grows | Harry, chat 1 Dec 2026 (not in a patch note yet; add it to the next one before posting) |
| Gym: 13 exercises, in a real career | v0.151 stats and summary |
