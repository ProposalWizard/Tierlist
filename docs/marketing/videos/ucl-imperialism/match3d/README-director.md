# The camera director (director.mjs)

`shotsFor(track, opts)` turns one moment into a film: a shot list, cut points, and a camera
(`pos`, `at`, `fov`, `dof`) for every output frame. It covers the live action and, for big moments,
two slow replays. It is pure: no imports, no browser, no randomness at draw time. The same track
and seed always give the same film.

- Shot types: `SHOTS` in director.mjs (15). Editing rules: `plan()`.
- Who films with it: `film.mjs` (Look H engine view, through `takeFor`) and `moves/film-moves.mjs`
  (the 22-man moves page, which reads `cam` directly).
- Test bench: `director-test.mjs` (fake 22-man moments, a reel with each shot's name and its
  caption-safe box drawn on).
- Captions: each shot has `safe` = the screen box (0..1) that stays clear of players for that shot.
  `overlay.mjs` does not read it yet.

## Using it in the game (Road to the Golden Ball goal replays, cut scenes): not done yet

The game's goal replays choose their cameras in `lib/star/goalClip/cameras.ts` (`rigFor`, one angle
per clip) and `edit.ts` (the cut list). To let the game use this director:

1. Copy `director.mjs` to `lib/star/goalClip/director.ts` (add types). It needs no other code.
2. Write a small adapter from a `GoalTrack` (`track.ts` `frameAt`) to the director's track:
   `frames: [{ t, men: [{ id, team, role, x, y }], ball }]`, `beats` from `track.events`
   (pass, touch, shot + finish, goal or save), `meta: { keeper, scorer, goalY: 0 }`.
3. Convert the director's camera to the game's: `FpCamera` uses position + forward + pitch + focal
   length, so `forward = normalise(at - pos)` on the ground, `pitch = atan2(pos.y - at.y, ground distance)`,
   `focal = (H / 2) / tan(fov / 2)`. The 3D look takes `pos/at/fov` as it is (as film.mjs does).
4. In `edit.ts`, add one more edit style that reads the director's `shots`/`cuts`, behind a setting,
   so the current goal videos stay as they are until someone decides (RUL-UI-001, RUL-UI-003).
5. Goal videos must stay recordings, never re-runs (Leo, 7 Oct 2026): the director only reads the
   recording, so this rule still holds.
6. The close-up focus (`dof`) needs the High tier's post pass (`lib/star/style3d/real/post.ts`
   `dof`, `dofNear`, `dofFar`); on other tiers it is simply off.

Not done on purpose: no file in `lib/star` is changed yet.
