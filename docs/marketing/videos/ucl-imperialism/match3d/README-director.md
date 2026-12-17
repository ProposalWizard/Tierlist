# The camera director (director.mjs)

`shotsFor(track, opts)` turns one moment into a film: a shot list, cut points, and a camera
(`pos`, `at`, `fov`, `dof`) for every output frame. It covers the live action and, for big moments,
two slow replays. It is pure: no imports, no browser, no randomness at draw time. The same track
and seed always give the same film.

- Shot types: `SHOTS` in director.mjs (21). Editing rules: `plan()`.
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

## Harry's notes, 17 Dec 2026: new cameras, the net, the ball, saves, VAR, injury

New shots in `SHOTS` (21 now):

| Shot | What it is | Used by `plan()` |
|---|---|---|
| `goPro` | a wide (92 degree) lens strapped inside the goal's top corner (`s.corner` -1/+1), 0.3 m behind the line, 2.3 m up | a big save's flight (the corner the ball goes to), a save replay |
| `refCam` | the referee's chest: 0.6 m in front of his hips, 1.45 m up, the way he faces, swung towards `s.look` (a man's id, a point, or the ball), a small walking/running bob | a card (as he goes to the man), an injury (as he waves for help), VAR (going to the screen) |
| `saveCam` | side-on to the dive at the keeper's height, 6.5 m off, from the pitch side: the glove and the ball | the first replay of every save, at 0.33x or slower |
| `monitorCam` | over the referee's shoulder at the pitch-side screen (`meta.var.monitor`), always on the pitch side of it | VAR review |
| `wideWait` | the main camera pulled in on the men standing about (and the referee) | VAR check, the physio |
| `injuryClose` | low beside the man on the grass | an injury |

- **The net (note 3).** A shot can carry `net` (the net's opacity on that shot): `netcam` 0.12 (and its
  lens now sits inside the net, 1.7 m back of the line, was 2.5 m behind it), `goPro` 0.08, `behindGoal` 0.3.
  Every output frame copies it as `cam.net`; the moves page sets the net material's opacity from it.
  `NET_SEE` lists them.
- **Jumps in time.** `plan()` may return `extra` segments (kind `live`, played after the replays): VAR
  (`var_check`, `var_review`) and an injury (`down`, `physio`, `back_up`). The live part of a VAR moment ends
  before the check. Reads `meta.var` ({check, review, decision, result, reason, monitor}) and the beats
  `injury`, `physio`, `back_up`, `whistle`.
- **Saves (note 5).** `c.saved`: the flight on `goPro` (or `keeperPov`), the keeper's reaction, then the
  replays `saveCam` and `goPro`/`keeperPov`, slower (at most 0.33x). `keeperPov` no longer follows a ball
  tipped over the bar up into the roof (it stops at the save).
- **Brighter ball (note 4)** is drawn by the page, not the director: the ball's own pattern lit from inside
  (emissive, the size never changes, RUL-3D-006), a soft additive glow and a trail of nine fading sprites when
  it moves faster than 10 m/s. `moves/film-moves.mjs` hands the page the trail (`trailAt`).

### Taking these into the game's goal replays later (`lib/star/goalClip/cameras.ts`)

Each new camera is a pure function of (moment, time, shot settings) with no state, the same shape as
`rigFor`'s angles, so it can move over as one more `ClipAngle`:

1. Add the names to `ClipAngle` (`"goPro" | "refCam" | "saveCam"`), and a case in `rigFor` that builds
   the same `pos`/`at`/`fov` as `SHOTS.goPro.cam` etc. The helpers they use are `smoothBall` (= the director's
   `r.win(r.ball, ...)`) and the track's men (`frameAt`). The referee's facing comes from his track; a
   recording without a referee skips `refCam`.
2. Convert to `FpCamera` as in step 3 above (`forward`, `pitch`, `focal = (H / 2) / tan(fov / 2)`).
3. The net: the game's goal scene would need the same `net` number per angle (the net material's opacity
   for that angle). The ball's glow and trail: an emissive on the ball material plus a few additive sprites,
   as `moves/page/entry.ts` `setupDeco` does; sizes never change.
4. Behind a new edit style in `edit.ts`, so today's goal videos stay as they are until someone decides
   (RUL-UI-001, RUL-UI-003). No game file is changed by this round.

### Fix round (17 Dec 2026): nothing blocks the lens

- `goPro` carries `near: 0.75` (cam.near): the camera's near clip cuts the post and bar it is strapped to out of
  the picture (they filled about a third of the frame).
- `refCam` carries `hide: <referee id>`: the page hides the referee while he is the camera.
- Shots name their subject (`who`: the closeup, dolly, ots, goPro and saveCam man; refTwo both men).
- The page's lens guard (`moves/page/entry.ts` `guard`), on every camera, every frame: a man who is not the
  subject and comes within 1.2 m of the lens, or stands in front of the aim point covering more than 15% of the
  frame, is hidden for that frame (the subject only within 0.45 m). `film-moves.mjs` writes what it hid to
  `<out>/guard.json`.
- `saveCam` is 21 degrees (was 36): the keeper about 30-47% of the frame height (measured median, by bones).
