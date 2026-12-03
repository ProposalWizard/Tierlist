# Story play report (job Q)

Every story in the book played in the new story player (/star-stories-dev) by a headless Chromium at phone size (390 x 844), 3D on. Machine run, 2026-11-29. **Nobody has looked at these on a real phone.**

## The numbers

- **259 of 259** stories play start to finish with the first answer each time.
- **259** stories with a cut scene on an answer were played a second time with the last answer each time (another branch, other cut scenes). **259 of 259** stories ended in every run.
- **495** different endings reached; 518 runs; 78 minutes of play.
- **0** runs broke (red). **33** runs ended but left a note (amber).
- The rules check with no screens (`npx tsx tests/star/storyPlayer.mts`, every playable story by the dice, first and last answers): story player: 518 of 518 runs reached an ending (259 stories; map 6391 nodes, 8541 lines)

How a run plays: the player makes a test career that suits the story (age, league, club, season, Europe, captain, caps, partner, injury, the story it follows played first), opens each beat on the game's own screen (3D talk, phone, game screen, mini-game, cut scene, card, invitation), answers, rolls each mini-game by the dice, plays each cut scene for about a second, and jumps the time between beats at once. It stops at the story's ending, or at the first thing that breaks.

Not counted above: **5** stories wait for a game that is not built yet (they never play in the game either): arc-head-tennis, arc-legends-boots, arc-the-charity-match, arc-the-lift, arc-wednesday-fives. **0** runs could not finish because the browser ran out of memory on the shared machine (not a story fault): none.

## What broke (red)

Nothing.

## Notes (amber: the story ended, something on the way is worth a look)

### A 3D talk showed no 3D picture (14 stories)

- arc-dads-last-note (last answers): t:dln-1-book:a: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-derby-week (first answers): t:dby-1-mural:d1: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-his-boots (last answers): t:hbt-1:v1: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-players-player (first answers): t:ppy-1d-deep:a: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-released (last answers): t:rel-1-bootroom:b1: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-chairmans-car (last answers): t:chc-1:k1: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-chairmans-secret (first answers): t:chs-2-buyer:a: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-delay (last answers): t:dly-1-gate:g1: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-ex (last answers): t:exx-1-ask:m1: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-last-number (last answers): t:lnm-1-offer:a: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-old-club-room (last answers): t:ocr-1-door:a: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-stopped-watch (first answers): t:sw-3-minute:m1: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-tattoo (first answers): t:tat-1d-deep:a: no 3D picture (the place has no 3D yet, or the 3D failed)
- arc-the-whip-round (first answers): t:whp-1-envelope:w-big: no 3D picture (the place has no 3D yet, or the 3D failed)

### An error on the page (10 stories)

- arc-dads-last-shift (first answers): cs:dads-last-shift-cs-seen: the cut scene showed no picture
- arc-the-academy-wall (first answers): cs:aw-1-wall:w1:yes: the cut scene showed no picture
- arc-the-academy-wall (first answers): cs:aw-2-tuesday:card:go: the cut scene showed no picture
- arc-the-bad-car (first answers): cs:bcr-1: the cut scene showed no picture
- arc-the-coach-leaves (first answers): cs:cch-1-news: the cut scene showed no picture
- arc-the-court (first answers): cs:court-2-stop:card:wait: the cut scene showed no picture
- arc-the-ex (last answers): cs:exx-1-ask: the cut scene showed no picture
- arc-the-groundsmans-dog (last answers): cs:gdg-2:card:in: the cut scene showed no picture
- arc-the-group-chat (last answers): cs:gch-2:card:leave: the cut scene showed no picture
- arc-the-kids-team (first answers): cs:kt-2-kit:card:buy: the cut scene showed no picture
- arc-the-snow (first answers): cs:the-snow-cs-seen: the cut scene showed no picture

### A blank screen (10 stories)

- arc-play-through-it (first answers): r:ptt-1d-deep:fine: blank screen
- arc-play-through-it (first answers): r:ptt-3-blame:stood-by-her: blank screen
- arc-the-aria (first answers): r:ar-3-night:conduct: blank screen
- arc-the-christmas-lights (last answers): r:xms-1-ask:did-it: blank screen
- arc-the-curfew (last answers): r:crf-2-hotel:ask: blank screen
- arc-the-farewell-lap (first answers): r:fl-3-another:laugh: blank screen
- arc-the-first-session (last answers): r:fs-1-saturday:build: blank screen
- arc-the-lights (last answers): r:the-lights-cs-seen:on: blank screen
- arc-the-new-signing (first answers): r:the-new-signing-cs-seen:on: blank screen
- arc-the-pundit-offer (last answers): r:po-1-offer:@let-it-ring: blank screen
- arc-the-tea-towel (first answers): r:tt-1-steps:yes: blank screen

### Checked by eye

Two notes checked by eye at normal speed (a phone picture each, not in the repo): the "blank screen" on arc-play-through-it `r:ptt-1d-deep:fine` shows its result card with the 3D physio room behind it, and "the cut scene showed no picture" on arc-the-bad-car `cs:bcr-1` shows the car-park cut scene. So these two kinds of note come from the fast run checking a screen mid-change (it moves on every third of a second); they are listed, not counted as faults. "No 3D picture" mostly means the place has no 3D room yet (places.ts), which shows the place's name instead, as designed.

## Fixed in the story player while playing

- **A skipped cut scene pulled an old screen back.** A cut scene the player had already moved past could still call "done" a moment later and bring back the screen before it, so the story looked finished early ("the story stops here" on the boots for a kid, ten minutes, free-kick duty, the agent's party). Now only the screen on show can move the story on (page.tsx `live`). All four now play to an ending.
- **Stories waiting for a game that is not built** (head tennis, the legend's boots, the charity match, karting, the lift, Wednesday fives) said "its people cannot be cast". They now say plainly that they wait for their game, and the grid marks them "game not built".
- **New story shapes (job L) were not choices.** The ringing phone (Pick up / Let it ring, and ringing again colder) and the earned gate (Earned it / Never earned it) are now choices in the player, nodes on the map, and covered by Walk and Every.
- **Blank-screen check fired on cut scenes still loading**: cut scenes have their own check now.
- **The Vercel build ran out of memory** with this page in it. The page now holds only the grid (a 113 KB list in `public/star/stories/index.json`); the player and the book load when a story is tapped. First load 252 kB. With `experimental.webpackBuildWorker: true` the build completes here at 6,370 MB peak; without it, it was killed at 6,566-6,954 MB. See the commit "Build out of memory".

## How to run it again

```bash
npm run dev   # or any dev server
node scripts/life/story-play-all.mjs --base http://localhost:3000 --out story-play-out
node scripts/life/story-play-report.mjs story-play-out/results.json
```
