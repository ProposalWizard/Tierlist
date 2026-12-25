# Lane: the match camera and the match's feel (workspace `/home/user/wt/cam`, port 3121)

Harry: "Why is the gameplay camera angle not working? Anything that needs animations, camera, or just look-wise." Also: build in what we agreed from Mini Soccer Star.

## What is wrong (SEEN, same chance, phone 390x844)
Pictures: `/tmp/claude-0/-home-user-Tierlist/81462a7b-f613-5fd6-b373-720f213a6d58/scratchpad/cam/off-phone-first.png` (the game today) and `on-phone-first.png` (the test look on `/star-mss-dev`).
1. **Today's camera is a map, not a camera.** It must show exactly the rectangle the 2D shows (`match2dCam.ts`), so on a tall phone it hangs far away, 55 to 60 degrees down. Men are about 20 px tall. No goal, no faces, no crowd, no sense of depth. The 3D cost is paid and none of it is seen.
2. **The Mini Soccer Star test camera is too low** (2.5 m up, 5.6 m back). Your own man hides the ball and the lane you aim down. Half the screen is empty stand and roof. The goal is about a tenth of the width. Everybody ahead is squashed into one thin band, so you cannot tell who is free. Little room to drag.

3. **The men are far too bright** (Harry saw it at once): a white shirt sits at 94% brightness on grass at 14%, red shorts turn pink, faces go blank white. Cause: every match man is lit by the Home screen's own strong light whatever the stadium's light is doing, the stadium's colour grade is then put on top, and his shading is the two-tone kind made for men 20 px tall. **The lead is fixing this now** (`toon/shader.ts` HOME light block, `real/post.ts`, `homeLight()` in `engineView.ts`). Leave those three places alone; you will get a message when to `git merge Harry`.

## What to build: one good game camera
New pure file `lib/star/style3d/gameCam.ts` (no three.js, tested), used by `engineView.ts` for the 3D match in place of the 2D-rectangle framing. The old maths stays for the wide end of the zoom. Targets, to tune by eye:
- Behind and above the ball, looking the way you attack (towards the goal when it is near), **22 to 32 degrees down**, about 9 to 15 m back, offset to the side so **you never cover the ball** or the line to the goal.
- **Ball at 62 to 72% of the way down**, with room under it for a full-power drag (`dragRoomShare`, `keepDragRoom`: keep that promise and its test).
- **You 14 to 22% of the screen height; the men ahead 5 to 12%.** Sizes in metres never change: only the camera moves.
- When the goal is within about 35 m: both posts and the bar on screen, the goal mouth at least 25% of the width on a phone shot from 20 m, its bar 15 to 28% from the top. Stand and sky together never more than about 22% of the screen.
- The team-mates you can pass to on screen. If one cannot fit, pull back and up smoothly rather than lose him; a quiet edge arrow (there may be one already: search) for anybody still off screen.
- Penalties, free kicks, corners, byline crosses, cutbacks and tight angles keep their own cameras only if they still look better after you compare them side by side. Same family, same angle range, so cutting between chances never feels like another game.
- **Aim must still work exactly.** Every touch goes through `groundAt` → `to2dClient`. At a lower angle one pixel far away is many metres: check that a drag and a tap on a far man still land (existing tests plus a new one over all chance kinds: tap each visible man, get that man).
- Calm: eases between chances, holds still while a finger is down, slight slow drift when nothing happens. After the strike it follows the ball from behind and above (the `mss/shotCam.ts` idea), and on a goal goes to the net, then to you for the celebration (`celebCam.ts`). No cut that hides the ball.
- Wide screens: on a laptop or PC and on a sideways phone the match box is still a narrow column. Work out the best honest answer: the 3D picture may be wider than the 2D canvas under it as long as touches still map right (`EnginePlay` and the real match both use `dragReferenceHeightPx`; read `engineProfile.ts`). If a full-width 3D pitch is possible without touching the kick, build it for the 3D view. If not, say why with a picture.
- The 2D view (switch in the stats bar) is untouched.

## Then the feel (from `/star-mss-dev`, all off in the game today)
Judge each effect by eye in the new camera and turn on for the 3D match the ones that help: swerve trail, goal moment, flight and net camera, celebration close-up, kick screen from the ball, slow flight, kick thump and small shake, keeper dive, coach hints for the first three chances. Drop what does not. The engine's results must not change (looks only): prove it with the existing tests. Rewind, target bar and win/draw bar stay on the test page: they change the match.

## Research (an hour at most, before the final tune)
What good football and arcade games do with the camera and why: height, angle, lens, distance, look-ahead, lag, how much is sky. Use WebSearch and WebFetch first. Apify only if a page or video cannot be read otherwise: the network adds the login for `api.apify.com` by itself (send no key), at most $1 in total, write down what you spent. Facts with sources in `docs/research/game-cameras-2026-12-25.md` (one page, numbers first).

## Yours
`lib/star/style3d/{gameCam,match2dCam,engineView,camZoom,broadcastCam,setPiece3d,smallMen,figureFollow}.ts`, `lib/star/style3d/mss/**`, `components/star/Match3DLayer.tsx`, `app/star-mss-dev/**`, `scripts/cam3d/**`, `tests/star/*Cam*.mts`, `tests/star/setPiece3d.mts`.
`components/star/CanvasMatch.tsx`: additive only.

## Load first
Skills `3d-building` and `one-engine`. `docs/3D_HANDBOOK.md`: "3D match camera", "One fixed size", "Camera: corners, zoom, penalty", "Sizes are absolute". A ready-made photographer: copy `/tmp/claude-0/-home-user-Tierlist/81462a7b-f613-5fd6-b373-720f213a6d58/scratchpad/cam/shoot.js`.

## Proof
One sheet of before and after for eight chance kinds at 390x844, and the best three at 844x390 and 1440x900. For each: the man's height in % of the screen, where the ball is, how many passable team-mates are on screen, how much is stand. Save in `docs/research/pictures/2026-12-25-camera/` as small WebP files.
