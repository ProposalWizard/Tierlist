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

1. **Low and High disagree on painted-light things.** The painted sky and the lamp's floor glow are drawn "as is". With the pass on (High) they come out paler; on Low they stay strong. So karting's sky is deep blue on Low and pale on High. The garden's sky has the same behaviour today. One fix in the helper would cover every area. **The sky is fixed for every area on the house scenery (section 10).** The lamp's floor glow is not.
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
5. Evening is strongly orange (section 6). It is the garden's own sunset. If it is too much, it is one number in the baseline and every evening area follows. **Done in section 10.**

## 10. Scenery: the sky, the trees and what is past the play area

3 Dec 2026, after your note on the material stills: "need the same for background — look at those dead trees, should be the low polygon ones we have in house and garden. And off-screen grass / sky / lighting still needs some tweaking."

Nobody has seen this on a phone yet. Every picture is from the build machine at phone size (390 x 844, 2x).

**Key point:** the house look now has a third part. Light (section 2), surfaces (`HOUSE_MATERIALS.md`), and now scenery: one sky per lighting, one set of trees, one far backdrop. Karting and the four outdoor story places use it. Nothing new is downloaded.

Code: `lib/star/houseLook/scenery.ts`. The sky's numbers: `baseline.ts` (`HOUSE_SKY`).

### What an area can ask for

| Piece | What it is |
|---|---|
| Sky | Painted in code for each lighting: day, golden hour, evening, night, floodlit. A colour fade, soft clouds lit from the sun's side, a sun disc with a glow where the sun light really is. Night has a moon and 260 stars. Floodlit has no moon and 70 stars |
| Trees | The garden's low-poly trees (the "facet" kind picked on 28 Nov). 5 kinds: oak, lime, chestnut, poplar, pine. Real heights: 6 to 12 m against a 1.8 m man. Each tree has its own height, width, turn and tint. One draw for each kind |
| Bushes, hedge | The garden's low-poly bush and the garden's hedge picture |
| Far backdrop | "country": gently rolling far fields and a far tree line. "town": a low row of far rooftops with trees between. It starts under the area's own ground and rises out of it |
| Ground detail | Grass tufts in loose drifts, and a timber post-and-rail fence |
| Soft shadow patch | For a kart, a person or a tree where there is no shadow map. It lies a little away from the sun |

**The trees are not a new model.** The garden does not draw a tree file: it builds its low-poly trees in code (`garden3d/lowPolyTrees.ts`). The scenery uses that same builder, so there is no file to fetch and no place budget changes (see "Size" below). The garden's other tree look, the scanned leaf cards, is not used here: it needs 437 KB of pictures and see-through cards, which are slow on Android.

> **Changed in the second round (3 Dec 2026, section 10b):** Medium and High now use the leaf-card trees. Low keeps the faceted trees.

**Low quality:** about half the trees, 2 kinds (oak and pine), the plainest shape, a smaller sky picture (1024 x 256, not 2048 x 512), about a third of the tufts, no chimneys on the far roofs.

### The sky is now the same strength on Low and High

This was fault 1 in section 6. The cause: the sky was drawn "as is". On Low it stayed deep. On Medium and High the finishing pass put it through the tone curve once more, so it came out pale.

The fix is in the scenery, so every area that uses it is covered: the sky goes through the tone curve like everything else, on every quality. Its colours were chosen for that.

- `karting-after.webp` and `karting-after-low.webp`: the same blue, the same clouds.
- `sky-day-after.webp` and `sky-day-after-low.webp`: close. High is a little lighter and more cyan. That last gap is the colour grade itself (Low uses a short formula for it).
- Before: `karting-before.webp` (pale) against `karting-before-low.webp` (deep blue).

The horizon is always the lighting's haze colour. The far ground fades into the same haze. So the ground and the sky meet with no line.

### Lighting numbers changed (in `baseline.ts`, for every area on the house look)

| Lighting | Number | Before | After | Why |
|---|---|---|---|---|
| day | Sky light | 0.55 | 0.46 | Less flat fill, so shapes have a light side and a dark side |
| evening | Sun colour, strength | `#ffa45a`, 2.7 | `#ffc898`, 2.6 | The strong orange made the red shirt orange-red and white shorts cream |
| evening | Sky light colour | `#ffcfa4` | `#f1dccd` | The same: the fill was orange too |
| evening | Haze colour | `#eeb789` | `#ecc4a4` | Matches the softer sunset |

Seen: `park-pitch-before.webp` against `park-pitch-after.webp`. The shirt is red again and the shorts are off-white. It is still a warm sunset.

Karting also gets the sun's shadow map on Medium and High (it had none). The map follows your kart. Low keeps a soft patch under each kart, moved a little away from the sun.

### What moved

| Area | Before | After |
|---|---|---|
| Karting | 26 ball-on-stick trees, flat green to a hard horizon, an empty pale sky, no shadows | About 65 low-poly trees in clumps and a ring (and about 90 small ones in the far line), a timber fence round the site, bushes, tufts, far fields and a far tree line in the haze, clouds, real shadows |
| Park pitch | 9 two-ball trees, an orange flat sky | 9 low-poly trees in the same spots, 15 more past the hedge, tufts by the hedge, far rooftops and trees, a sunset sky with clouds |
| Cage pitch | Flat sky | Street trees down each side, far rooftops and trees, the sky |
| Den's corner | 7 ball bushes, flat sky | 7 low-poly bushes, 7 neighbours' trees over the walls, tufts at the walls, far rooftops, the sky |
| Town mural | Flat sky | Trees behind the terrace and across the road, 2 street trees, far rooftops, the sky |

Not touched: the drive town, the compound, the test scene, the garden and the house (they are the source of the trees).

### Pictures

Folder: `docs/plans/scenery-shots/`. Each is a `-before.webp` and `-after.webp` pair, same camera, same moment. Retake: `node scripts/scenery-shots.mjs after light` (no dev server).

| Picture | What I saw in the after |
|---|---|
| `karting` (race camera) | Pines and round trees behind a fence, a pale tree line in the haze, blue sky, clouds. The sun is behind the camera in this frame, so the karts' shadows fall away from you and are hard to see |
| `karting-wide` | Tree shadows lie across the grass in one direction. Far hills are a pale shape in the haze |
| `park-pitch` (evening) | Faceted trees, long shadows on the pitch, red shirt, off-white shorts |
| `park-pitch-day` | The same park under the day sky |
| `cage-pitch`, `den-corner`, `town-mural` | The game camera looks down, so little sky shows. The bushes and the light are the change |
| `park-pitch-up`, `cage-pitch-up`, `den-corner-up`, `town-mural-up` | The same places with the camera lifted to look over the walls: trees, far roofs, clouds |
| `sky-day`, `sky-goldenHour`, `sky-evening`, `sky-night`, `sky-floodlit` | Each sky on its own, over a field, with a red post 1.8 m tall (a man's height) |
| `karting-after-low`, `park-pitch-after-low`, `sky-day-after-low`, `sky-evening-after-low` | Low quality: the same sky strength as High |

### Cost of one frame (measured on the build machine)

| Area, quality | Draws before | Draws after | Triangles before | Triangles after |
|---|---|---|---|---|
| Karting, High | 37 | 45 | 41,472 | 87,750 |
| Karting, Low | 34 | 44 | 41,304 | 55,524 |
| Park pitch, High | 17 | 33 | 63,324 | 78,368 |
| Park pitch, Low | 15 | 24 | 34,660 | 37,232 |

Karting High doubles its triangles. Most of that is the new shadow map: everything solid is drawn once more for it. These are small numbers for a phone, but nobody has measured the frame rate on one.

### Size

No file was added to `public/`. The trees, clouds, hills, roofs and tufts are built in code. So no place budget in `scripts/size-guard.mjs` changes, and karting and the story places fetch no garden file. Size guard: passes, same numbers as before.

### The count

`npm run materials:guard` now ends with a scenery count: 1 file on house scenery (karting), 1 part moved (the story places: they still use a picture of near houses), 8 with their own sky or trees (garden, street, drive, the 2 drive-town files, crossbar, compound, cut-scene sets), 2 left alone on purpose. Report only.

### Still weak

- The game camera in the story places looks down, so the new sky shows only at the top of the screen.
- Far hills in karting are mostly lost in the haze on High. On Low they read greener. Not the same yet.
- Clouds are a little soft: the sky picture is about 3 times less sharp than the screen.
- The sun in the story places stands 31 degrees up in the evening. A real sunset sun is lower. The shadows match the sun disc, but the disc is high for that sky colour.
- Shadows in karting may shimmer as the map follows the kart. Not checked in motion.
- Trees past a place's edge have no collision. You cannot reach them, so it should not matter.
- Tufts are small. At phone size they are hard to see past 10 m.
- No path was added (your note said grass, sky and lighting; a path needs a place to lead to).

### Reasoned, not seen

- Nothing was seen moving: no shimmer check, no frame rate.
- Medium quality was not pictured. It uses the High sky and the middle tree detail.
- Golden hour, night and floodlit skies were seen only on the sky bench, not in an area. No area uses them yet.
- The governor's last step turns the shadow map off. The soft patches under the karts then come back. Read from the code, not seen.

## 10b. Scenery, second round: the other tree, ground detail, paths

3 Dec 2026, after your note on the scenery stills: "still flat concrete, pathing and nuance needed. Try the other tree."

Nobody has seen this on a phone yet. Every picture is from the build machine at phone size (390 x 844, 2x).

**Key point:** the trees are now the garden's leaf-card trees (Medium and High). Every hard surface gets large soft dirt and damp patches that do not repeat. A shared ground kit adds paths, worn walks, kerbs, slab joints, gutters, drains, manholes, worn paint and grime at wall feet. Karting and the four outdoor story places use it.

### The other tree

- Medium and High: the garden's leaf-card trees (`garden3d/cardTrees.ts`), the same picture the garden uses. One copy in memory for the whole game. One draw for each tree kind. Leaves are cut out, not blended, so they cast leaf-shaped shadows. Heights stay 6 to 12 m against a 1.8 m man (RUL-3D-006: no size changed).
- Low: the faceted low-poly trees, as before. The faceted trees are also the fallback if the leaf pictures fail to load.
- One switch: `SCENERY_TREES` in `lib/star/houseLook/scenery.ts` ("cards" or "facet").
- Download: the leaf pictures are `public/star/garden3d/h/trees-atlas.webp` (289,678 bytes) and `trees-atlas-nrm.webp` (147,042 bytes): about 437 KB. They were already in the game. Karting and the four story places now fetch them on Medium and High. If you have been in the garden, they come from the cache.

### The ground kit (shared, not per area)

Code: `lib/star/houseLook/ground.ts` (the kit), `groundCanvases.ts` (the pictures, painted in code), `areaGround.ts` (where each area puts things).

| Piece | What it is |
|---|---|
| Dirt and damp patches | A large soft map laid over concrete, paving, tarmac and plaster in world position. It never lines up with the surface's own tile. It is read twice at two sizes and turns, so no repeat shows. Damp patches are smoother (shine a little) on Medium and High |
| Grit bumps | Fine grit on concrete and tarmac, Medium and High only |
| Path | A strip along a curve: gravel, packed earth, or a worn walk across grass (a desire line). Soft ragged edges. Cut at whole copies of its picture, so there is no seam |
| Worn edge | Bare soil where grass meets a hard edge, with grass tufts over the line |
| Grime band | The dark band at the foot of a wall, fence or kick board, on the wall and on the ground in front |
| Kerb | Stones 0.915 m long with a 6 mm joint, a chamfer on the road side, each stone its own shade, and the gutter (a damp dark line and pale grit) beside it |
| Slabs | Concrete slabs with expansion joints every 1.7 to 3.6 m, each slab its own shade, darker at its edges |
| Marks | Oil, cracks, rain stains, worn earth, drain grates, manhole covers |
| Painted line | Worn at its edges, with gaps; dashed if asked |

Cost: two draws for an area, however many pieces. One for the see-through layer (all paths, marks, edges, grime in one picture), one for the solid layer (kerbs and slabs). The town-mural grass verge is one more.

Low: colour only. No grit bumps, no shine on the damp patches. Paths, kerbs and marks stay.

### Where it went

| Area | What was added |
|---|---|
| Karting | A slab paddock by the garage with joints, a kerb on the track side, parking lines and bays, oil and marks, a drain and a manhole, worn grass at its edges, a worn walk from the paddock to the fence |
| Park pitch | A curved gravel path through gates in the hedge (the hedge now has two gaps with posts), a worn ring round the pitch to the bench, a corner shortcut, worn goalmouths, scuffs at the bench and bin, grime at the hedge foot. The old straight concrete path is gone |
| Cage pitch | A slab apron at the gate, a kerb, worn turf at the gate and goalmouths, grime at the kick boards (both sides), marks, a drain, a manhole, a faint worn walk |
| Den corner | Edging stones along the patio, a gravel path to the shed door, a worn walk to the goal, a worn goalmouth, grime at the walls, the fence and the house |
| Town mural | Kerbs both sides of the road with gutters and drains, manholes, a worn dashed centre line, oil and cracks, grime at the mural wall and the terrace, a grass verge across the road with a worn walk and a far kerb |

### Pictures

Folder: `docs/plans/ground-shots/`. Before and after, same camera, High. Retake: `LOOK_OUT=docs/plans/ground-shots node scripts/scenery-shots.mjs after light <names>` (no dev server).

| Picture | What I saw in the after |
|---|---|
| `karting` (race camera) | Leaf-card trees behind the fence, no halos round the leaves, trunks on the ground. The track has soft darker patches |
| `karting-wide` | Card trees with leaf shadows on the grass. The track has soft dirt patches; a few pale ones on the far bend read a little like sun spots |
| `karting-paddock` (new, no before) | Slabs with joints, parking lines, oil marks, the kerb, tufts at the edge, a worn earth walk to the fence |
| `park-pitch` (game camera) | Curved gravel path with soft dirt edges, a worn walk across to the pitch, card trees. Before: a straight flat concrete strip |
| `park-pitch-up` | Card trees over the hedge, worn centre spot |
| `cage-pitch` | Slab apron with joints, grime at the kick board foot |
| `den-corner` | Curved gravel path to the shed, worn earth under the ball bag, patio edging stones |
| `town-mural` | Kerb stones with joints and chamfer, worn dashed line, a crack, grime at the mural foot |
| `close-kerb` | Standing height: chamfered stones and joints. The gutter is there but faint at this angle |
| `close-edge` | Standing height: gravel path edge into soil and grass, tufts |
| `close-slab` | Standing height: slabs with joints and stains |
| `karting-after-low`, `park-pitch-after-low` | Low: faceted trees, paths and kerbs still there, no grit bumps |

### Cost of one frame (measured on the build machine, before this round and after)

| Area, quality | Draws before | Draws after | Triangles before | Triangles after |
|---|---|---|---|---|
| Karting, High | 45 | 45 | 87,750 | 92,266 |
| Karting, Low | 44 | 44 | 55,524 | 55,524 |
| Park pitch, High | 33 | 35 | 78,368 | 84,074 |
| Park pitch, Low | 24 | 26 | 37,232 | 40,138 |
| Cage pitch, High | 36 | 38 | 70,666 | 72,500 |
| Den corner, High | 34 | 37 | 70,340 | 72,648 |
| Town mural, High | 30 | 35 | 73,106 | 103,308 |

Town mural grows most: two kerbs 140 m long, each stone with its chamfer, plus the verge. Karting's race camera does not see the paddock, so its draws do not change there; looking at the paddock it is 61 draws.

### Size

The leaf pictures already live in `public/star/garden3d/h/` and count in the "garden" budget (2,644 of 2,800 KB). No file was added. No budget changed. Size guard passes. There is no place budget for karting or the story places; they now fetch the same 437 KB on Medium and High.

### Still weak

- The gutter is faint at standing height on the dark road. Seen from above it is clear.
- A few pale dirt patches on the karting track read a little like spots of sun.
- Kerbs stand 12 cm above both the road and the pavement in the town mural (the pavement is at road level). A real pavement is level with the kerb top.
- Karting paddock: the outer fence passes very close to the slab corner.
- The leaf cards may shimmer at a distance when the camera moves. Not checked in motion.
- Paths do not change how you walk. They are pictures on the ground.

### Reasoned, not seen

- Nothing was seen moving. No frame rate on a phone.
- Medium quality was not pictured. It uses the cards and the grit bumps, like High.
- The fallback to faceted trees when the leaf pictures fail was read from the code, not seen.

## 11. Third round: six more areas moved (3 Dec 2026)

The look guard went from 2 areas on the house look and 26 to move, to 7 on the house look and 22 to move.

| Area | File | Lighting | Notes |
|---|---|---|---|
| Crossbar challenge | `lib/star/training3d/scene.ts` | day | Lawn and a striped pitch (4 m stripes), scuffs, worn paths, hedges, trees and far fields. Its own governor stays: `govern:false`, `onRung` calls `area.setPass`. |
| Farewell | `lib/star/farewell3d.ts` | floodlit | Keeps its own renderer, passed in as `renderer`. Concrete stands and tunnel, the house sky, a worn walk out of the tunnel, grime at the boards. |
| Ovation | `lib/star/ovation3d.ts` | floodlit | Same pattern as the farewell. |
| 3D drills | `lib/star/play3d/scene.ts` | day | The drill's own pitch only. The bare scene (Look H callers) stays listed in TO_MOVE. Its own haze starts at 70 m (the garden's 30 m turned the hedge milky), recorded as an `own` reason. |
| Gym | `lib/star/world3d/gymPlace.ts`, `testScene.ts` | indoorCool (home gym: indoorWarm) | The room uses the house sky light and sun, and the sun sits at the high window. |

New shared pieces:
- **`startArea3d`** has two new options:
  - `renderer` ("bring your own surface"), for a scene that must keep its own WebGL renderer.
  - `setPass(mode)`, for an area that keeps its own governor.
- **`trainingPitchSurrounds`** (`houseLook/areaGround.ts`) builds everything past a training pitch: the sky, hedges, trees, far fields, tufts and grime. The crossbar and the drills share it.
- **Floodlit sky** (`baseline.ts`): now darker and greyer. The old sky rendered royal blue, with dark cloud blobs.
- **Stills tool:** `scripts/look-moves.mjs` with `scripts/look-moves-harness.ts`. The pictures are in `docs/plans/look-moves/` (before and after for each area, at 390x844 @2x).

Frame cost (measured, draw calls / triangles, before → after):

| Area | High | Low |
|---|---|---|
| Crossbar | 26/62k → 38/95k | 24/33k → 28/45k |
| Farewell | 63/380k → 55/385k | 48/145k → 40/150k |
| Ovation | 67/561k → 58/566k | 41/161k → 32/166k |
| Drills | 34/117k → 48/161k | 30/59k → 35/75k |
| Gym | 19/85k → 19/85k | – |

Medium and High also pay for the finishing pass now.

Weak points (seen):
- On High, the red shirts read lighter and pinker under the house grade. Low keeps a deep red.
- The farewell on Low shows a faint reddish smudge at the player's feet.
- One faint cloud blob is left in the wide ovation shot.
- No picture of the home gym was taken (the indoorWarm look is reasoned, not seen).

Not moved, and why:
- The shop, casino, office, signing and cut-scene sets: big files, already on Look H by hand, with light baked in. The cut scenes have their own pass, so they move last.

## 12. Fourth round: the shop and the casino moved; the signing room and the office kept their own look (3 Dec 2026)

The look guard went from 7 on the house look and 22 to move, to 9 on the house look and 17 to move. Two files went onto the own-look list with a reason.

| Area | File | Result | What I saw (stills in `docs/plans/look-moves/`, 390x844 @2x) |
|---|---|---|---|
| 3D shop | `lib/star/shop3d/scene.ts` | **Moved.** indoorWarm, no own look | `shop-*`. Same picture. 6% brighter, a touch warmer; the spotlight pools still read. I also tried the shop's old numbers as an own look: almost the same picture, so the plain house look won |
| Casino | `lib/star/casino3d/scene.ts`, `hRoom.ts` | **Moved.** indoorWarm with an own look: "a dark red gaming room, lit low and warm ... (exposure 1.12)" | `casino-*`. Same picture (2% darker: the weak 0.25 front fill is gone). The key light from high up is now the house look's sun, placed by `hRoom.ts` |
| Casino horse race | `lib/star/casino3d/games3d.ts` | **Own look (whole file)** | A small daylit track drawn into the big screen's picture, not a place you stand in |
| Signing room, manager's office | `lib/star/signing3dScene.ts` | **Not moved. Own look (whole file)** | `office-*-house-tried*`. On the house look the toon faces went flat and pale on High and yellow on Low (seen). These are face close-ups, so the old look stays until the house grade handles faces |

What the shop and casino keep of their own: their spotlights, chandeliers and sconces (lamps, not a second sun), their own governor (it now turns the finishing pass light through `area.setPass`, which they could not do before), the casino's room reflections, the shop's photo parquet and the casino's carpet (the house materials were copied FROM these two rooms, so there was nothing to swap).

New in `startArea3d`:
- `bake: "shop" | "casino"`: the set's baked light (corner shade, bounce), as `enhanceH` did. The bounce follows the area's sun.
- `msaa`: real antialias samples for the pass (the casino asks for 4 on Medium).

### Red shirts on High (the known issue from round 3): fixed for the house look

Cause (measured): the broadcast colour cube lifts a bright red's green and blue. The cube turns (0.95, 0.30, 0.28) into (1.00, 0.54, 0.50): salmon. Low uses a fitted copy of the cube that does this less.

Fix: `HOUSE_LUT_KEEP = 0.85` in `baseline.ts`. Colours with strong chroma (a kit, a cone) are spared most of the cube on Medium and High. Grass, sky, skin and stone take the full cube as before. Code: `lutKeep` in `style3d/real/post.ts` (0 for everything not on the house look, so the garden, street and stadium are unchanged).

The crossbar's #d62828 shirt, middle of the shirt (measured): before the house look 211,21,31; house look High 250,108,84; now 233,54,44. Low 238,74,60. Re-taken and looked at: crossbar (High, Medium), farewell, ovation, drills. The red is deep again; the grass and sky did not change.

### Cost of one frame (measured on the build machine, draw calls / triangles)

| Area | High before → after | Low before → after |
|---|---|---|
| Shop | 70/99k → 70/99k | 70/84k → 70/84k |
| Shop, wide | 73/135k → 73/135k | – |
| Casino | 54/118k → 54/118k | 45/45k → 45/45k |
| Casino, wide | 66/119k → 66/119k | – |

The casino has one directional light fewer. Both already drew through the finishing pass.

### Still weak
- **Skin under the house grade on Low goes yellow-pale** (seen on the office; a lighter version shows on the crossbar's Low still). The Low tone map has no special case for skin; the High pass does. This is why the signing room did not move. It touches every area on the house look on Low.
- The stills tool shows the signing scene's held shots without the "room drawn once" backdrop (a still is one frame). The live backdrop path was not tested on the house look, because the area did not move.
- Nobody has seen the moved shop or casino on a phone.

### Reasoned, not seen
- The shop and casino governors turning the pass light (`area.setPass`) on a slow phone.

## 13. Fifth round: the shop's bloom, real-size jewellery, the casino dressed (4 Dec 2026)

Harry: "casino needs alot of work texturally and to look interesting, that shop also has crazy bloom on the
cars and the jewellery is massive". Stills: `docs/plans/look-moves/r5-*` (390x844 @2x). Shop-only fixes; the
shared house grade did not change, so the crossbar, drills and other areas were not re-taken.

### The bloom on the cars
- **Cause (measured from the model files, seen in the stills).** The picture-made cars, bike and jet carry a
  metal/rough map that marks the whole body as metal (metalness about 1). Metal paint is a mirror: it showed the
  bright studio reflections and the turntable spot as foil and pin-points, and the spot (150) lit the roofs of
  pale paints far over the glow threshold. Result: white stars on the blue hatch, a yellow halo round the sports
  car, the white jet glowing.
- **Fix.** `shop3d/scene.ts` `showroomPaint`: vehicles drop the metal/rough maps (metalness 0.18 or less,
  roughness 0.38 to 0.45, reflections 0.75). The turntable spot is 75. The yellow, orange and white paints are
  a little darker (`HF_TONE` 0.45 / 0.45 / 0.5, hatch 0.8).
- **Measured.** Pixels at full white (>= 250) in the car crop, before → after: jet 1.55% → 0.02%, orange
  supercar 0.11% → 0.01%, blue hatch 0.15% → 0.09%, yellow 0.07% → 0.06% (no halo; the roof is still the
  brightest part), bike 0.04% → 0.03%. Seen on High, Medium and Low (car1, car4).
- **Second pass (4 Dec 2026): gloss back, glare still gone.** The first fix read matte (a toy car, seen). Now
  the paint is a rough base (roughness 0.5, metal 0.12 or less) under a clearcoat layer (0.8, blurred 0.16):
  the clearcoat gives a long soft highlight along the flanks and the rear, the rough base gives no pin-points.
  Low keeps the plain paint without the clearcoat (one less layer to light). Full-white pixels in the car crop,
  first fix → clearcoat: hatch 0.12% → 0.20%, yellow 0.08% → 0.19%, orange 0.01% → 0.07%, jet 0.02% → 0.03%
  (the jet was 2.18% before any fix). Seen on all 8 vehicles on High (`r5-shop-car0..7-after`), and car1/car4
  on Medium and Low. Same cost (63 draws). The shared house grade did not change.

### The jewellery
| Piece | Real size | Before (largest side) | Now |
|---|---|---|---|
| Watches (smart, gold, luxury) | case 4 cm, standing on its bracelet about 8 cm | 0.8 m | 0.08 m |
| Necklaces (silver, diamond) on a bust | about 0.3 m | 0.8 m | 0.3 m |

Each piece stands in a lit glass case on the counter (0.28 m for a watch, 0.36 x 0.4 m for a necklace) on a
navy velvet riser, at 1.2 to 1.45 m: eye height for a man leaning over a counter. The wall niches hold closed
presentation boxes. The card camera comes in over the case (0.35 m away). Other display items checked: boots
0.30 m (real 0.29-0.30), cars at real length (4.1 to 4.95 m), bike 2.05 m, homes 1.0 m table models, the jet a
5.2 m model on the turntable: none changed.

### The casino (Look New)
Gained: a patterned carpet (medallions on a half-drop, a vine lattice, world-tone patches so the repeat does not
show), damask walls and ceiling, mahogany panelling to 1.2 m with a brass rail, deeper coffer beams with brass
undersides and warmer bays near the chandeliers, cream marble bar and cage tops, two marble pillars with
antique mirrors and four half-pillars in the side walls, three slot machines each side of the doors (lit
screens and toppers, invented names), a cashier cage (bars, a lit back office, a CASHIER sign), velvet rope
lanes, light pools under the chandeliers, on the felts, at the slots, bar and cage (all one draw), felt wear on
both tables. New materials: `HOUSE_MATERIALS.md`, "Room materials". Credits spent on Higgsfield: 0 (balance
557 before and after).

Second pass (4 Dec 2026): the CASHIER sign stands on its own board on top of the cage header at 3.2 m (at
2.7 m the BLACKJACK sign over the table hid it from the middle of the room: seen in `r5-casino-cage-after`).
The carpet is calmer: a deeper teal, the big medallions 13% smaller, the world tone patches stronger (0.55,
was 0.4) and the floor tinted darker (`#d2c4be`), so the light pools carry the contrast.

### Cost of one frame (measured on the build machine, draw calls / triangles)
| View | High before → after | Low before → after |
|---|---|---|
| Casino (start) | 54/118k → 72/124k | 45/45k → 62/52k |
| Casino, view 2 | 67/96k → 87/102k | 58/38k → 77/45k |
| Casino, view 3 | 81/128k → 97/134k | – |
| Casino, wide | 66/119k → 83/125k | – |
| Shop, a car | 60/66k → 63/63k | 60/51k → 63/49k |
| Shop, wide | 73/116k → 83/117k (the counter cases) | – |

The casino costs about 17 to 20 draws more on every tier (new materials: slot bodies, screens, neon signs,
marble, mirrors, ropes). The light pools were 11 draws, now 1. Medium casino: 68/66k.

### Still weak
- The carpet's medallion grid still shows in long views; the tone patches soften it but do not hide it.
- The pillars' antique mirror panels read as grey boards.
- Low cars have no clearcoat: clean, but closer to matte.
- The casino's three neon signs and three slot body colours are a draw each; an atlas would save about 4.
- The wall niches behind the counter are emptier now the pieces are real size.
- Nobody has seen any of this on a phone.

### Reasoned, not seen
- Walking: the pillars and half-pillars are added to the room's walk boxes and circles; the casino tests pass,
  but no one has walked round them.

### Round 6: jewellery that reads, the carpet laid in pieces, mirrors that reflect (4 Dec 2026)
Asked: the jewellery "barely reads" (a grey speck in its case, the niche behind it empty), the carpet's medallion
grid shows in long views, the pillar mirrors read as grey boards; optional, an atlas for the neon signs and slot
colours. Stills: `docs/plans/look-moves/r6-*` (390x844 @2x; `-low` = Low). Every after-still was looked at.
Credits spent on Higgsfield: 0.

**The counter card is a jeweller's counter shot** (`shop3d/jewelDisplay.ts` `closeShot`). The lens eases to 26
degrees as the card opens (`lensK` in `shop3d/scene.ts`) and the camera stands outside the case at the distance
that fits the piece's measured size (watch about 0.45 m, necklace on its bust about 1.4 m). The piece stays real
size (`SHOWPIECE_M` unchanged). Seen: the watch fills about 40% of the frame's width (was about 18%), the
necklace and bust fill the frame (`r6-shop-watch-card-*`, `r6-shop-jewellery-card-*`, `r6-shop-necklace-card-*`).
Soft glints (`makeSparkle`, one Points draw, only while the card is open): nine points on the piece's bright metal
(read from its own picture), each flashing briefly, peak 0.75 in linear light (under the glow threshold). Seen on
the gold watch and the necklace; no glare. The case's velvet is a navy you can see (`#26315c`, was near black).

**The niches are dressed** (`dressNiches`): a burgundy velvet back; a navy velvet board with five 45 cm chains
hanging from hooks, each with a stone pendant, and drop earrings between them; a ring tray with eight rings (2 cm,
some set with a stone); a bust (31 cm) with a necklace and pendant; a watch stand with three 38 mm watches. Gold
and silver alternate niche by niche. All real size. Four shared materials (velvet, gold, silver, stone), joined by
freezeStatic, plus one glint draw for the stones. Seen: `r6-shop-niche-*`, `r6-shop-jewellery-*`.

**The carpet is laid like a real one** (`casino3d/carpet.ts`). The floor is cut into lays of the same pattern: the
roulette and blackjack rugs turned 45 degrees and 1.3x larger, the racing rug 1.15x, the field left and right of
the main runner a quarter turn apart. Every seam lies under a navy-and-gold border band (0.28 m) or a runner
(1.1 m, navy with a gold trellis, burgundy edges): one from the doors to the racing rug, two across the room
between the tables and the slots. Still one floor draw; bands and runners two more. `tests/star/casinoCarpet.mts`
walks the floor at 5 cm and checks that no seam is bare, the tables sit on their rugs, nothing crosses a pillar
and no runner lies on a rug. Seen: the grid no longer runs across the room (`r6-casino-long-*`, `r6-casino-wide-*`).

**The mirrors reflect a painted casino** (`dressing.ts` `reflectCanvas`): an equirect picture of the room (lit
walls and lamps at eye height, chandeliers above, red carpet below) as the mirror's reflection map; smoked bronze
glass (metal 1, roughness 0.04) with the old foxing over it. No real-time reflection on any tier. Each face shows a
different part and it slides as you walk (reasoned; the stills are single frames). Seen: warm glass with a bright
streak, not a grey board (`r6-casino-pillar-*`). The first try was magenta (the slot glow): repainted.

**Atlases**: the three neon signs share one picture and material; the three slot cabinet colours are one material
with a 3-pixel swatch picture. 4 draws fewer where they are in view (reasoned from the material count; the door
view was not measured before).

#### Cost of one frame (draw calls / triangles, build machine)
| View | High before → after | Low before → after |
|---|---|---|
| Shop, watch card | 52/41k → 55/58k | 51/27k → 54/38k |
| Shop, necklace card | 53/43k → 58/59k | – |
| Shop, a niche | 54/42k → 52/55k | 53/27k → 51/35k |
| Shop, wide | 84/117k → 86/133k | 84/103k → 86/113k |
| Casino (start) | 72/124k → 73/124k | 62/52k → 63/52k |
| Casino, long view | 71/124k → 72/124k | 61/52k → 62/52k |
| Casino, wide | 83/125k → 84/125k | – |
| Casino, a pillar | 46/93k → 49/94k | 38/36k → 41/36k |

The shop gains 2 to 5 draws (the glint draws, the dressing's gold, silver and stone) and 12k to 17k triangles
on High (the niche dressing; Low builds it at 60% of the segments). The casino gains 1 to 3 draws (the bands and
runners) where the atlases are not in view.

#### Still weak
- The watch sits a little right of the frame's middle as it turns (its bracelet is off its turning axis).
- The board in each niche is a flat navy panel; from across the shop it reads as a dark rectangle.
- Glints flash on a beat: a still catches two or three of nine; nobody has watched them move on a phone.
- The mirrors show a painted room, so a person walking past is not in them.
- The pillar's bright marble hotspot on Low was there before this round.
