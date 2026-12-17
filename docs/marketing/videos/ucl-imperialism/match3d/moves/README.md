# Moves: the moment generator for the UCL imperialism video

One important moment of a simulated game becomes a per-frame track of the whole pitch, and the track is filmed in
the game's own 3D world (look H stadium). Nothing here changes a game file (one-engine rule).

- 22 men in their clubs' shapes (`data/managers.json`), plus a referee. Shape men slide with the ball.
- A build-up of 2 to 5 passes (ground, switch, through ball, cross, cutback, knockdown) before the finish.
- Every man plays a named mocap clip at a clip time. Strikes are placed so the clip's foot or head meets the ball.
- After it: celebrations with a hug, the other side dejected, reactions to misses, the referee and the card.
- The overlap check (RUL-3D-005) runs on every frame and every pair, and moves men until nothing passes through.

## Files

| File | What it does |
|------|--------------|
| `generate.mjs` | `makeMoment(spec)`, `trackOf(M)`, `specFromMoment(ev, m, clubs)` (from engine.mjs + moments.mjs) |
| `lib.mjs` | maths, the clip database (measured joints), shapes, line-ups, likeness (`data/likeness.json`) |
| `check.mjs` | the overlap check, the ball-contact check (saves too: the glove) and the motion check `checkMotion` (`node check.mjs <track.json>`) |
| `motion-test.mjs` | no teleporting: the nine reel moments + N random ones, every man's top speed and jumps (`node motion-test.mjs 30`, must print 39/39) |
| `broadcast-test.json`, `render-broadcast.sh`, `reel.mjs` | the ten-moment broadcast test reel (`.recordings/ucl-imperialism/broadcast-test/`) |
| `run.mjs` | makes tracks: `node run.mjs builtin` (the test reel's nine) or `node run.mjs specs.json <dir> [ids]` |
| `page/entry.ts`, `build-page.mjs` | the moves page: draws a track in look H (glue only) |
| `film-moves.mjs` | films a track frame by frame; cameras from `../director.mjs` when it is there |
| `render-test.sh` | renders the test reel's moments |
| `clips/build_clips.py` | the extra keyed clips: `bicycle_kick`, `show_card` (with their own overlap report) |

## First run (in a fresh container)

```bash
cd docs/marketing/videos/ucl-imperialism/match3d/moves
python3 clips/build_clips.py                  # -> .recordings/.../moves-cache/extra-clips.glb (+ a sheet)
node build-page.mjs                           # -> .recordings/.../moves-www/
node film-moves.mjs --measure /home/user/Tierlist/.recordings/ucl-imperialism/moves-cache/clipdb.json \
  --extra=/home/user/Tierlist/.recordings/ucl-imperialism/moves-cache/extra-clips.glb
node run.mjs builtin && ./render-test.sh      # tracks, then frames at 960x540, 15 fps
```

## Moment kinds

Goals: placed, power, tap_in, header (he leaves the ground), diving_header, volley, half_volley, chip, finesse
(curl), long_shot, worldie_50y, bicycle, penalty, panenka, free_kick; howlers spill, through_legs, fumble_cross.
Own goals: deflection, back_pass_miss, header_into_own_net, keeper_palm_in.
No goal: save (fingertip_over, low_dive, point_blank, one_on_one_spread, double_save), woodwork (post, bar,
post_and_out_along_line, bar_down_not_in), offTheLine (slide_clear, header_clear, overhead_hook), openGoalMiss
(skied, wide_from_2_yards, fell_over), red (two_footed_slide, studs_up, last_man_trip, elbow, second_yellow),
shootout (scored, or `saved: true`). Left foot: `foot: "left"` (or likeness `foot`) plays the clip mirrored or `kick_l`.
Since 17 Dec 2026: yellow (late_tackle, trip, shirt_pull: a booking, no red), injury (knock, collision: the man
stays down, the referee waves, the physio (`id: "physio"`, `team: "staff"`) runs on, kneels, he gets up), var
(goal_checked, penalty_checked: the goal, then everyone waits, the referee goes to the screen (`props`: a
`monitor`), the decision; `decision: "goal" | "no_goal"` or seeded; `meta.var`).

## How men move (no teleporting, Harry 17 Dec 2026)

Every man starts where a footballer's run reaches his first job (`startOf`, `REACH_IN`), runs at most 8.6 m/s
(`RUN.top`, the game's sprint at pace 100 is 8.2) with limited speeding up and slowing down (`RUN.acc`,
`RUN.stop`), brakes into a strike to arrive at the clip's own pace, and joins every clip on a smooth curve (no
jump in where he is or how fast he goes). A strike whose run-up starts where he cannot be has its run-up cut
shorter (the contact keeps its time and place); a reaction that would start before he is there waits for him.
`checkMotion` measures the drawn hips of every man every frame: fail over 9.5 m/s, or a jump (a change of
speed beyond what the clip itself does). Measured 17 Dec: the nine reel moments + 30 random all pass (top
8.6 m/s); a second seed (`node motion-test.mjs 40 other`) passes 47/49 (two clip joins at 87-91 m/s², well
under the old teleports of thousands).

## Track format

`{ id, fps, tod, kits, men: [{ id, pid, team: att|def|ref, role, name, club, slot, keeper, kit, look }], meta,
beats: [{ t, kind, who, ... }], events: [{ t, type, who, ... }], frames: [{ t, ball: { x, y, z, vx, vy, vz, inNet },
men: [{ id, team, role, x, y, z, facing, clip, clipT, blend?, rx, ry, rz, mirror?, card? }] }], props? }`.
Men also carry `number` (shirt number, by position: GK 1, RB 2, LB 3, CB 4/5, DM 6, RW 7, CM 8, ST 9, AM 10,
LW 11) and `shirtName` (his surname), which the page prints on the back of the shirt. Page switches on the
track: `vivid: false` (the plain look H grade), `shirtNames: false`, `nameTag: false` (or `?tag=0`),
`ballGlow: false`.
Pitch metres: x across (goal centre 34), y along (the attacked goal at y = 0), z up. Facing is a pitch angle.

## Shared with the game

- The new clips (`bicycle_kick`, `show_card`) live in `tools/mocap3d/keyed_moves.py` and are in the game's
  `public/star/anims3d/mocap.glb` and `mocap-ual.glb`. `clips/build_clips.py` only checks them and writes a small
  copy for the page.
- The planning (`generate.mjs`, `lib.mjs`, `check.mjs`) has no browser or page code: maths over measured joints.
  To use it in the game (`lib/star/...`) it would need three things, none done yet (on purpose):
  1. the clip database (`clipdb.json`, measured by `film-moves.mjs --measure`) shipped as a data file or measured
     at load, instead of read from the git-ignored cache with `fs`;
  2. club data (`managers.json`, `squads.json`, `likeness.json`) passed in, instead of read with `fs`;
  3. `.mjs` to `.ts` and the kits from `lib/star/data` instead of `../kits.mjs`.
  The page side (`page/entry.ts`) is the glue a game scene would replace: it puts each man on his named clip at his
  clip time every frame.
