# One look for every 3D area: the foundation

3 Dec 2026, for Harry. Nobody has seen this on a phone yet. The pictures here are from the build machine at phone size.

**Key point:** there is now ONE description of the house look, and ONE call that puts it on a 3D area. Two areas use it today (karting, the story rooms). 26 files still set their own look by hand; a new guard counts them and stops any new one.

The numbers behind this are in the audit: `docs/plans/LOOK_AUDIT.md` (25 areas, side by side).

## 1. Why the areas looked different

1. **Each area set its own picture.** The game has one shared drawing surface. Each time an area opens it, the surface is handed over blank: no brightness, no tone curve. So every area typed its own numbers. About 40 files did.
2. **The glow was never per area.** The glow (bloom) is part of one finishing pass called Look H. It also adds the contrast curve, richer colour, a warm or cool tint, dark corners and fine grain. The garden, the shop, the street, the house and the casino draw through it. 16 areas never did. They draw straight to the screen.
3. **So the gap was two things:** 16 areas with no finishing pass, and every area with its own light numbers. Sky light alone ran from 0.25 to 1.25 by day (5 times apart).
4. **Sizes were not the problem.** One man is 1.8 m everywhere already (`lib/star/style3d/size3d.ts`).

## 2. What the house look is

One file: `lib/star/houseLook/baseline.ts`. No new taste: every number is copied from an area you already like, and the file says which.

| Lighting | Copied from | Brightness | Sky light | Sun | Finish (glow) |
|---|---|---|---|---|---|
| day | the garden's day | 1.0 | 0.55 | warm white, 3.1 | day: 0.25, starts at 1.5 |
| goldenHour | the garden by day under Look H (your 9 Oct ask) | 1.0 | 0.5 | gold, 3.3, low | golden: 0.4, starts at 1.2 |
| evening | the garden's sunset | 1.02 | 0.45 | orange, 2.7, low | golden |
| night | the garden's night | 1.15 | 0.42 | blue, 0.45 | night: 0.7, starts at 0.9 |
| indoorWarm | your house once lived in | 0.92 | 0.7 | warm, 2.1 | indoor: 0.35, starts at 1.1 |
| indoorCool | the gym's colours at the house's strengths | 0.92 | 0.7 | white, 2.1 | indoor |
| floodlit | the stadium at night | 1.05 | 0.35 | cold white, 2.4 | night |

Also in the file, one value each:

- **Tone curve:** ACES everywhere.
- **Finishing pass:** Look H's own. The glow, contrast, colour, tint and dark-corner numbers are READ from Look H, not copied, so there is still only one set.
- **Reflections:** the plain studio room, as the shop.
- **Shadows:** one soft sun shadow; 1024 for a room, 2048 for a wide outdoor place; the quality tier scales it.
- **Haze:** the garden's colours; rooms have none.
- **Painted sky:** the garden's three sky colours per lighting.
- **Outline round people:** 0.006 (the walk-around places). Written down, not yet applied by the helper.

Two lightings are **not yet seen on any area**: indoorCool and floodlit. Their numbers are a first guess from existing areas. Check them by eye when the first area uses them.

**Weak phones:** unchanged rule. On Low the pass is off, so no glow. The colour grade still shows, carried in the tone curve, exactly as the garden does it. Medium and High get the pass.

## 3. How a new area gets the look

One call: `startArea3d` in `lib/star/houseLook/startArea3d.ts`.

1. The area names itself and picks a lighting: `{ area: "karting", lighting: "day" }`.
2. It gets back: the drawing surface at the right sharpness for the phone, the tone curve and brightness, the sky light and the sun, the haze, the reflections, the shadows, the finishing pass.
3. It also gets the frame-rate governor. A phone that cannot keep up loses sharpness first, then the pass goes light, then off. It climbs back when it can.
4. The area builds its world, places the sun for its own space, and draws each frame with `area.render(...)`.

Nothing new is downloaded except one 30 KB colour picture outdoors (the garden's own). Nothing was added to the first load: the area's file asks for the look only when the area opens.

## 4. How an area keeps a look of its own, on purpose

It says so in the same call, with a reason:

`own: { exposure: 1.12, reason: "casino: a neon room" }`

1. It can change: brightness, sky light, sun, reflections, haze, background, glow, contrast, colour, dark corners.
2. The reason is not optional. Without one the call fails.
3. Every own look is listed. Run `npm run look:guard`: it prints each area on the house look and each reason.

Today's own looks:

| Area | What it changes | Reason |
|---|---|---|
| Karting | haze distance only | the track is 200 m across, so the haze starts at 90 m, not the garden's 30 m |
| Story room at night (team hotel) | less sky light, a weaker and warmer key | lamp light only |
| Podium | everything (its own file) | your decision: it keeps its studio look |
| Old garden, Old UI | everything | frozen, never restyled |

## 5. The guard

`scripts/look-guard.mjs` (`npm run look:guard`). It is separate from the one-engine guard.

1. It reads every file under `lib/`, `components/` and `app/`.
2. It finds files that set a tone curve, a brightness, a finishing pass, or their own sky light and sun.
3. Each such file must be on a list: the shared look itself (9 files), own look on purpose (2 files and the Old UI folder), still to move (26), or a test bench (12).
4. A file on no list **fails**. So does a listed file that starts setting something new.
5. The "still to move" list may only shrink.

Today it prints: `2 area file(s) on the house look, 26 still to move, 3 keep their own look on purpose, 12 test bench file(s).`

**It is not in the build yet.** To switch it on, add `&& node scripts/look-guard.mjs --quiet` after `node scripts/admin-look-guard.mjs` in the `build` line of `package.json`. From then on a new area with its own undeclared look cannot deploy.

## 6. The two areas moved, as proof

Pictures: `docs/plans/look-shots/`, each area `-before.webp` and `-after.webp`. Phone size 390 x 844, High quality, the same moment before and after. Retake them with `node scripts/look-shots.mjs after <port>`.

| Picture pair | Before | After (what I saw) |
|---|---|---|
| `karting` | Own light: sky light 1.25, sun 1.5, no pass, no reflections. Tree backs are near black. Deep blue sky | The garden's day. Grass and karts are brighter and warmer, tree backs are green, the horizon is a warm haze, a faint glow on the white helmets. The sky is paler. The two pictures are 0.6 s apart in the race, so the karts are not in the same spots |
| `story-physio-room` (a room by day) | Walls and floor near white, a cold grey cast, a hot white patch on the floor | Warm cream walls, the white patch gone, the man's shadow on the floor reads, the red shirt is a deeper red |
| `story-hotel-night` (a room at night) | Bright, grey-white walls for a night room | Warmer and a little dimmer. The lamp's pool of light on the carpet is fainter than before |
| `story-park-pitch` (evening) | Flat light, short blob shadows, a dull brown-pink sky | The garden's sunset: long tree shadows across the pitch, an orange sky. **Strong orange:** the red shirt reads orange-red, the white shorts cream |
| `story-cage-pitch` (evening) | Grey ground, flat | Warm ground, real shadows from the fence posts and the man, same orange shift on the kit |

Also taken on **Low** quality (`karting-after-low.webp`, `story-physio-room-after-low.webp`): no glow, the same warm grade, both draw correctly.

What did not change: sizes, the camera, the people, the race, the rooms, what you can tap. The same number of things is drawn. On Medium and High the finishing pass is extra work each frame that these two areas did not do before.

I could not take the kit room pair: the test browser ran out of memory on that room three times. The cafe too.

Two things I saw that are not right yet:

1. **Low and High disagree on painted-light things.** The painted sky and the lamp's floor glow are drawn "as is". With the pass on (High) they come out paler; on Low they stay strong. So karting's sky is deep blue on Low and pale on High. The garden's sky has the same behaviour today. One fix in the helper would cover every area.
2. **Evening is very orange** (see section 9, point 5).

## 7. Every area

| Area | File (under `lib/star/`) | State |
|---|---|---|
| Karting | `karting/scene3d.ts` | **Moved** |
| Story places (12 rooms and pitches) | `world3d/storyPlaces/` | **Moved** |
| Garden | `garden3d/scene.ts` | To move. Already Look H by hand: the picture should not change |
| Shop | `shop3d/scene.ts` | To move. Already Look H by hand |
| Street | `street3d/scene.ts` | To move. Already Look H by hand |
| House | `home3d/scene.ts` | To move. Already Look H by hand |
| Casino | `casino3d/` (3 files) | To move. Already Look H by hand. Will declare its own: darker, red, 1.12 |
| Barber | `barber3d/scene.ts` | To move. No pass today |
| Drive | `drive3d/scene.ts` | To move. No pass today |
| Crossbar challenge | `training3d/scene.ts` | To move. No pass today |
| Compound, gym, reception, canteen, world-kit house | `world3d/testScene.ts` + 3 place files | To move. No pass today. Another builder is in these files now |
| Key items | `world3d/keyItems3d.ts` | To move |
| Signing, manager's office | `signing3dScene.ts` | To move. Own drawing surface |
| Awards night, Ballon d'Or night | `awardsNight3d.ts`, `ballonDor3d.ts` | To move. Likely an own look: a dark stage |
| Farewell, standing ovation | `farewell3d.ts`, `ovation3d.ts` | To move. First users of "floodlit" |
| 3D drills, the match 3D view | `play3d/scene.ts`, `style3d/engineView.ts` | To move last. The stadium has its own tuned Look H |
| Cut scenes | `cutscene/` (3 files) | To move last. They have their own pass (ink lines, colour bands) and moods |
| Home screen player | `components/star/ToonHomePlayer.tsx` | To move |
| Podium | `components/star/Podium3D.tsx` | **Keeps its own look: your decision** |
| Old garden | `garden3d/sceneOld.ts` | **Frozen. Never touch** |
| Old UI | `components/star/legacy/` | **Frozen. Never touch** |
| Test benches (12 files) | bench pages, headshot maker, scene editor | Tools, not places. Listed, not moved |

## 8. The order to move the rest

One area at a time, with a before and after picture each, checked by eye.

1. **The no-pass walk-around places** (the biggest visible gain): barber, then drive, then crossbar. Low risk: small files, no pass to unpick.
2. **The world-kit places**: compound, gym, reception, canteen. One file runs all of them, so one move covers five. Wait until the click-to-move work in those files has landed. The gym is the first "indoorCool".
3. **The five already on Look H**: house, garden, shop, street, casino. The picture should stay the same; the gain is that their numbers come from the one file. Higher risk: they are the biggest files, with baked light and their own frame-rate logic. The helper needs two more parts first: the real sky photo for reflections, and baked shade.
4. **The ceremonies**: farewell and ovation (floodlit), awards and Ballon d'Or (decide: house look, or a declared dark stage). They have their own drawing surface, so the helper needs a "bring your own surface" option first.
5. **Signing and office, key items, the Home screen player.**
6. **The stadium** (drills, match). Its Look H is tuned by the look-tuner. Move only the wiring.
7. **Cut scenes**, last. Decide first whether the ink-line pass stays as a declared own look. My guess: yes.

Then switch the guard on in the build (section 5).

## 9. Not done, and open questions

1. Nobody has seen any of this on a phone. Frame rate on a real phone is not measured. The finishing pass costs time on Medium; the governor is there to catch it, but only a phone can say.
2. The outline width is written in the baseline but areas still set their own.
3. Textures (flat colour against photo detail) are not part of this. That is a separate job: the audit's point about karting's flat green stands.
4. An own look's contrast and colour changes do not show on Low (Low has four fixed grades). Brightness and lights do.
5. Evening is strongly orange (section 6). It is the garden's own sunset. If it is too much, it is one number in the baseline and every evening area follows.
