# Job 7: every screen, every size, and no lag

Harry, 24 Dec 2026: "think about how this affects lag, how this actually runs in-game, how it works on PC, laptop,
different phones, screen sizes, everything." And: "every scene needs to be able to work full screen on PC and mobile."

Read first: `0-ground-rules.md` in this folder, then `docs/plans/LAG_PLAN_NEXT_STEPS_2026-11-28.md`, the `3d-building`
and `ui-house-style` skills, and `grep brain/_index*.md` for "lag", "size", "full screen".

You own: a new tool in `scripts/screenwalk/`, the CSS and layout of the screens you find broken, and the lag items
below. You do NOT own (someone is in them): `lib/star/style3d/gameCam.ts` + `engineView.ts` (camera builder),
`components/star/talk/**` and `lib/star/life/talk*.ts` (talk builder), `components/star/storyMode/**` (story builder),
`lib/star/people*` (people builder), anything in `lib/star/loading/` or the boot intro (nobody touches those), the
frozen folders (`legacy/`, `legacy-ui-2026-12/`, `garden3d/sceneOld.ts`). A fault you find in one of those: write it
down with the picture and message the lead, do not fix it.

## Part 1. The screen walk (build it, about an hour)

One tool that opens every main screen at every size and says what is wrong, so nobody has to find it by eye again.

`flock -w 600 /home/user/wt/gl.lock node scripts/screenwalk/walk.mjs --port=3127 [--only=home,shop] [--sizes=phone,small,…] --out=<scratch>`

Sizes: 390x844, 360x640 (the smallest phone we support), 430x932, 844x390 (phone on its side), 820x1180 (tablet),
1280x720, 1440x900, 1920x1080.

Screens (the player's path, not the admin's): title screen, new career form, Home, League (table, fixtures, squad),
Match week, team sheets, the match (2D and 3D, aiming), full-time, Training choices, one drill, the shop, the store,
casino, sponsors, Media and the phone, Trophies, Stats, Settings, the garden, the house, the street, a career talk
(`/star-talk3d-dev/ui`), a story moment (`/star-life-dev?...&full=1`), the story mode (`/star-story-mode-dev?ch=1&auto=1&bare=1`
and its chapters, endings and what-you-did pages), season awards. Get there with a saved career put into localStorage
(`scripts/star-sandbox/menu-save.mts` and `lunch-save.mts` show how), not by clicking through a season.

For each screen and size it checks, and prints one line per fault:
- the page is not wider than the screen, and nothing important hangs off an edge;
- no text is cut off, and no two pieces of text overlap (compare the boxes of the visible text nodes);
- words are at least 12 px on a phone and 13 px on a computer; anything you must tap is at least 40 px high;
- nothing sits on top of a button (what is under the middle of each button is that button);
- the whole screen is used: no letterbox bars on a computer or a phone on its side, unless the screen is a phone;
- no errors in the console.
It saves one picture each and one contact sheet per screen (all sizes side by side) so a person can judge in seconds.
Keep a small allow-list with a reason for each line (a carousel may hang off the edge). Keep a run of one screen under
30 seconds and the whole walk under about 6 minutes; split it into parts.

## Part 2. Look, then fix

Open every contact sheet yourself. The tool finds overlaps; it does not find ugly. Fix in this order: anything a player
cannot use, anything unreadable, wasted space on a computer, then polish. Known already (seen by the lead):
- the match: "Drag back from the ball…" sits on top of the commentary; at phone width "ASSISTS" and "PASS" run into
  each other;
- places on a computer: check the talk, the shop, the casino and the garden really fill 1920x1080;
- the first-time message about Simple mode is done and checked at five sizes (`components/star/life/SimpleModeCard.tsx`).
House rules that catch people out: no new scrolling on Home, one style with the league table screens, a sheet for a
chooser is a full page, no toggles for a look (RUL-UI-001).

## Part 3. Lag

This machine has no graphics chip: count work (draws, triangles, megabytes, main-thread milliseconds at 4x and 6x CPU
slow-down), never frames a second, and say so.
1. `node scripts/size-guard.mjs` after a `next build`: today's first download was 1,333 KB against a 1,400 ceiling. The
   story mode, the talk screen, the people and the skill moves have all landed since: find out what they cost. None of
   them may be in the first download. If it grew, find out what pulls it in and make it late (`lazyScreen`).
2. The media feed off the first download (plan item 2, about 100 KB gzipped).
3. Draws and triangles for every 3D place, the talk close-up and the match, at "medium", from the camera the player
   sees. Compare with `lib/star/places/placeBudgets.json`. Over budget: fix or tell the lead what it would cost to.
4. New files since 24 Dec: every GLB and picture under `public/star/` that is bigger than it needs to be
   (`scripts/perf3d/shrink-models.mjs`, `pictures-webp.mjs`). The people files may not grow (women 2,150 KB together).
5. Moving from place to place 20 times: does memory come back (`renderer.info`, `performance.memory`)? A leak kills an
   iPhone tab. Story mode changes place about 70 times in a play: this matters most there.
6. When a tab goes to the background everything stops; when it comes back it carries on (3D, sounds, the talk clock).

## Hand back
The faults found and fixed with before/after contact sheets, the numbers table (before, after, budget), what you did not
fix and why. Commit each fix by itself on `wt-screens`. Say "nobody has seen it on a phone" where that is true.
