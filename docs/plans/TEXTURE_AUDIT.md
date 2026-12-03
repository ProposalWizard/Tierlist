# Texture audit: how the surfaces of the 3D areas are made

3 Dec 2026, for Harry. Read-only. No game code was changed. Numbers come from the code on branch Harry. Pictures come from the stills already in `docs/plans/look-audit-shots/` and `docs/plans/look-shots/`. No new stills were taken.

Contact sheet (same surface, different areas, labelled): `docs/plans/texture-audit-sheet.webp`.

## 1. Key point

1. **The same real surface is made in many ways.** Grass: 10 ways in 3D. Tarmac: 6. Floors: 6. Wood: 5. Paving: 4. Walls: 3. Sky: 4. Trees: 3.
2. **The best versions already exist and are free.** Grass: the scanned grass (match, drills, garden lawn). Floor and wood: the shop's photo parquet and planks. Paving: the garden's photo pavers. Nothing else is needed from outside the repo.
3. **The worst surfaces use a pebble picture, or no picture.** Karting and the cage pitch use a gravel picture as tarmac. The crossbar, farewell and ovation pitches are flat colour. Story rooms have blank walls and a pale floor.

## 2. The table

Counts are 3D areas only, read from code. Best = what looks best on the stills (or by the code where the still does not show it). Worst = looks worst on the stills.

| Surface | Ways it is made | Best | Worst |
|---|---|---|---|
| Grass | 10 (see below) | Scanned grass with mown stripes (match, drills). Same scanned grass, plain, in the garden. | Flat green with no picture (farewell, ovation, crossbar) |
| Tarmac | 6 | The street's grit tarmac (122 pixels per metre). The drive's lined road reads fine on the still. | Karting: gravel picture used as tarmac (45 px per metre, pale blobs) |
| Paving | 4 | Garden and street photo pavers with a normal map | Drive: one flat grey colour |
| Brick | 1 (shared painted brick) | Same everywhere. Fine. | None |
| Wall (inside) | 3: pale fade picture, flat colour, flat colour + bump map | Casino: paper with bump map. Shop: photo plank panels. | Story rooms and gym: one pale fade, nothing else |
| Floor | 6: painted boards, photo parquet, painted carpet, painted chequer, rubber, flat colour | Shop: photo parquet + bump map | Physio and kit room: white or pale stone; awards, Ballon d'Or, signing: one flat colour |
| Wood | 5: painted boards, photo planks, painted fence boards, signing grain, compound timber | Shop planks (photo + bump map) | Gazebo and stable boards (small painted tile) |
| Sky | 4: painted 3-colour fade, sky photo, painted golden plate, flat colour | Sky photo (Look H) | Flat blue colour (crossbar) |
| Trees | 3: photo leaf cards, free 3D trees, ball-on-stick shapes in one colour | Garden and street leaf cards | Karting and park pitch: ball on stick |
| Kit and cloth | 1 (one toon shader) | Consistent already | None |

### The 10 grass ways

1. Look H pitch (match, 3D drills, free roam): scanned grass at two scales, 18 mown stripes, painted lines.
2. Look H lawn (garden): the same scanned grass, plain, one copy every 2.4 m.
3. Cut scenes: a second copy of the same scanned grass file (77 KB), colour only, plus faint painted stripes.
4. `lawnCanvasSoft`: painted lawn (karting, compound, world-kit garden, story park and gardens, garden fallback).
5. `lawnCanvas`: older, harder painted lawn (old garden, one cut-scene set).
6. `meadowCanvas`: painted long grass (garden beyond the fence, drive, world kit).
7. `stripeCanvas`: two-colour stripes (garden turf patches).
8. Compound `pitchCanvas`: one 1024 px picture per pitch with the lines painted in.
9. `turfCanvas`: speckled flat green (cage pitch).
10. Plain colour, no picture (crossbar, farewell, ovation).

The 2D match screens add 5 more painted grass tiles (`grassTile` in `scenarioRender`, `firstPersonRender`, `trainingRender`, `fiveASide/render`, `CanvasMatch`). They are out of scope here.

### The 6 tarmac ways

1. Street: `asphaltCanvas` in `street3d/textures.ts`, 512 px, one copy every 4.2 m.
2. Drive: its own `asphaltCanvas` (a second copy of the idea), 256 x 512 with lines, across a 7 m road.
3. Karting, cage pitch, story street: `gravelCanvas` with a grey base, used as tarmac.
4. Compound car park: one 2048 px picture for the whole car park.
5. Compound road: a 256 x 128 strip.
6. Cut-scene car: a 64 x 512 flat strip with dashes.

### Scale: pixels per metre (higher is sharper)

| Surface | px per metre | Source |
|---|---|---|
| Garden lawn (scanned) | 213 | 512 px over 2.4 m |
| Shop parquet (photo) | 465 | 1024 px over 2.2 m |
| House floor (painted) | 320 | 512 px over 1.6 m |
| Casino carpet (painted) | 365 | 256 px over 0.7 m |
| Street tarmac | 122 | 512 px over 4.2 m |
| Cut-scene grass | 128 | 512 px over 4 m (on a 240 m plane, repeat 60) |
| Karting grass | 82 | 512 px over 6.25 m |
| Story park lawn | 85 | 512 px over 6 m |
| Karting tarmac | 45 | 256 px over about 5.6 x 6 m |
| Drive tarmac | 37 | 256 px across 7 m |
| Drive meadow | 28 | 256 px over 9 m |
| Compound pitch | 16 | 1024 px over 65 m |

Rule of thumb from the stills: below about 90 px per metre it looks blurry or blobby when the camera is near.

## 3. The 10 worst-looking surfaces

| # | Where | Why it looks bad | Fix |
|---|---|---|---|
| 1 | Karting track | Gravel picture used as tarmac. Pale beige dots on dark grey, 45 px per metre. Reads as confetti or snow. (Seen.) | House tarmac: grit tarmac at 4 m per copy, dark dots only, plus kerb and line paint. |
| 2 | Karting grass | 6 m copies with 1.5 m stripes, flat, no blades. Stripes shimmer at the horizon. (Seen.) | House lawn: scanned grass, 2.4 m per copy. Keep the stripes wide and faint. |
| 3 | Cage pitch (story) | Ground is the same beige gravel picture as tarmac, so it looks pink-brown. Turf is a speckle of 2 px dots. (Seen.) | House tarmac for the ground, house lawn for the turf. |
| 4 | Crossbar pitch | Two flat greens, no grass picture. (Seen on the sheet.) | House pitch grass. |
| 5 | Farewell and ovation pitch | One flat green (0x2e7a3c) on a 90 to 120 m plane. No grass, no stripes except painted ones. (Seen.) | House pitch grass with the Look H stripes. |
| 6 | Physio room floor and walls | White marble tile with a few faint veins, no wear, no tone; walls are a pale fade with nothing else. (Seen.) | House tile floor and house plaster wall with skirting. |
| 7 | Story rooms: kit room, cafe, hotel, others (7 indoor rooms) | Same pale fade wall and pale floor, so every room looks the same and near white. (Seen.) | House plaster wall in each room's colour, house floors per room kind. |
| 8 | Compound pitches | 1024 px for a 65 m pitch: 16 px per metre. Blurry up close. Lines are baked in the picture. (Reasoned from code, not seen close.) | House pitch grass; lines drawn as thin meshes as the story park pitch does. |
| 9 | Drive road and meadow | 37 and 28 px per metre. A second private copy of the asphalt picture. (Seen: road reads fine from far, soft near the car.) | House tarmac with lane lines as an option; house meadow. |
| 10 | Awards night, Ballon d'Or, signing office | Floors and walls are single flat colours (`0x2a1a10`, `0x0a0b10`, `0x272c38`). Dark rooms with no surface at all. (Seen on the sheet.) | House floor (dark wood or stage carpet) and house wall tinted per room. |

Also found: `cutscene/transitionSets.ts` downloads `grass.webp` (77 KB) and never uses it (`void grassT`). It paints with `lawnCanvas` instead. Wasted download, reasoned from code.

## 4. Proposed "house materials"

One shared material per surface kind, like the house look does for light. Each is built from a version that already exists. **No new download from the internet. No paid service.** "New size" is what a phone would have to fetch on top of today.

| # | Material | Based on | New size |
|---|---|---|---|
| 1 | `lawn` (mown, plain, 2.4 m per copy) | Look H scanned grass (`h3d/grass-col`, `grass-nrm`) | 0. Files exist (315 KB WebP, colour alone 108 KB packed). Karting etc. fetch them once. |
| 2 | `pitch` (stripes and lines) | Look H pitch shader (`style3d/real/pitch.ts`) | 0 |
| 3 | `meadow` (long grass) | `meadowCanvas`, bigger tile, same colours | 0 (painted in code) |
| 4 | `tarmac` | Street `asphaltCanvas`, dark dots only | 0 (code, about 2 KB) |
| 5 | `tarmacLined` (road with edge lines and dashes) | Drive's asphalt with lines | 0 (code) |
| 6 | `paving` | Garden photo pavers + bump map | 0 (167 KB already in garden) |
| 7 | `brick` | Shared `brickCanvas` | 0 |
| 8 | `plaster` (interior wall, any colour, skirting line) | `wallCanvas` plus fine grain; the casino wall bump map (51 KB, exists) for rich rooms | 0 to 51 KB |
| 9 | `floorBoards` (wood) | Shop parquet or planks (photo, exists). Plain rooms keep the painted `oak`. | 0 (shop files are 149 KB + 24 KB, already counted) |
| 10 | `floorTile` (stone, marble, chequer) | `floorCanvas` stone and marble, with grout and wear | 0 (code) |
| 11 | `carpet` | Casino carpet + `pile-nrm` (5 KB, exists) | 0 |
| 12 | `rubber` (gym) | Gym `rubberCanvas` | 0 |
| 13 | `concrete` and `kerb` | Arena `concreteCanvas` (128 px, grow to 256) | 0 |
| 14 | `sky` | Painted 3-colour fade; outdoors with Look H, its sky photo | 0 |

Rules that go with it:

1. One scale rule: at least 120 px per metre for anything the camera gets near.
2. Low quality skips the bump and roughness maps and keeps the colour only, as Look H does.
3. One `repeat` call per material. The 13 private copies of the "make a texture" helper go.

## 5. Order to move areas, and what it costs

| Step | Areas | Why this order |
|---|---|---|
| 1 | Karting | Worst two surfaces. Already on the house look, so the least risk. |
| 2 | Story places (all 12) | One file (`storyPlaces/build.ts`) fixes 7 rooms, the park, the cage, the tunnel and the street. Already on the house look. |
| 3 | Compound, world-kit house and garden | One file each; the pitch fix is the biggest change you will see. |
| 4 | Crossbar, farewell, ovation | Flat green to scanned grass. Small files. |
| 5 | Gym, reception, canteen, barber, house | Floors and walls only. Painted already; they gain skirting, grout, grain. |
| 6 | Drive | Tarmac, meadow, lines. Has its own copy of the asphalt picture to remove. |
| 7 | Awards, Ballon d'Or, signing | Flat colour to house floor and wall. Own renderers, so last. |
| 8 | Cut scenes | Drop the second grass file (saves 77 KB) and the unused one. |
| 9 | Garden, street, shop, casino | Already the best. Only change where they read from. |

**First-load size.** The 3D textures live in `public/`, not in the JavaScript that `size-guard --first-load` measures (limit 1400 KB gzipped for `/star-dev/page`; today 1333 KB; 67 KB of room). The new shared file is code, about 10 KB raw and 3 KB gzipped. Scene files load on demand, so it should not reach the first load. I did not run a build, so this is reasoned, not measured. Check with `node scripts/size-guard.mjs --first-load` after the build.

**Place budgets** (`lib/star/places/placeBudgets.json`):

| Budget | Now | Limit | Effect |
|---|---|---|---|
| people (includes `star/h3d/`, the scanned grass) | 27,039 KB | 28,400 KB | 0. Grass files already counted. |
| garden (includes the paving) | 2,644 KB | 2,800 KB | 0 if paving stays where it is. Moving it into a shared folder needs a new budget line, not a raised one. |
| casino | 201 KB | 250 KB | 0 to 5 KB |
| shop | 17,584 KB | 18,500 KB | 0 |
| cut scenes | no budget line | none | Saves 77 KB |

What a phone downloads extra: karting, story places, compound and the others that move to scanned grass fetch 315 KB of WebP once (about 108 KB colour-only on Low). That is the whole cost. It is already inside the "people" budget.

## 6. Technical appendix (for the builder)

**Shared painted textures, one file, used by 10 files:** `lib/star/garden3d/textures.ts`
- `lawnCanvas` line 27 (512 px, 9000 blades); `gravelCanvas` 48 (256 px, beige dots); `pavingCanvas` 64; `strawCanvas` 84; `boardsCanvas` 102; `skyCanvas` 123; `lawnCanvasSoft` 164 (512 px); `meadowCanvas` 199 (256 px); `brickCanvas` 222; `hedgeCanvas` 247; `stripeCanvas` 263; `slateCanvas` 275.
- Users: `karting/scene3d.ts` 17, 49, 65-66; `world3d/compoundPlace.ts` 19, 419; `world3d/testScene.ts` 36, 504-522; `world3d/storyPlaces/build.ts` 164-165, 446, 456, 574; `drive3d/scene.ts` 25, 217; `street3d/scene.ts`; `garden3d/scene.ts` 78-79; `cutscene/transitionSets.ts` 66-72.

**Look H scanned grass (best grass):** `lib/star/style3d/real/assets.ts` `grassMaps` 79-86 loads `public/star/h3d/grass-col.webp`, `grass-nrm.webp`, `grass-orh.webp` (512 px each; ambientCG Grass004, CC0). Pitch shader: `style3d/real/pitch.ts` `buildRealPitch` 168-205, called from `style3d/real/look.ts` 304. Garden lawn: `garden3d/scene.ts` 519-530 (`realLawn`, 2.4 m copy, falls back to `lawnCanvasSoft` at 530).

**Other photo files in use:**
- `public/star/garden3d/h/paving.webp` (1024), `paving-nrm.webp` (512): `garden3d/realNature.ts` 40-41; `garden3d/scene.ts` 555-566; `street3d/scene.ts` 322, 342.
- `public/star/shop3d/h/parquet.webp` (1024), `planks.webp` (512) and bump maps: `shop3d/hRoom.ts` 28-56. The base shop floor is painted at `shop3d/scene.ts` 411-413.
- `public/star/casino3d/h/wall-nrm.webp` (512), `pile-nrm.webp` (256): `casino3d/hRoom.ts` 59-77.
- `public/star/cutscene/grass.webp` (512, second copy of Grass004): `cutscene/locations3d.ts` 266-267; `cutscene/transitionSets.ts` 69-71 (unused, `void grassT` line 71).
- Skies: `public/star/h3d/sky-{day,golden,night}.webp` (2048 x 640), `env-*.hdr` (256 x 128): `style3d/real/look.ts` 226, 463.
- Tree leaf cards: `garden3d/cardTrees.ts` 21-22, `public/star/garden3d/h/trees-atlas.webp` (2048 x 1024).

**Painted per area (the "roll your own" list):**
- Street tarmac: `street3d/textures.ts` 27 `asphaltCanvas` (512 px, 26,000 grit specks, a repair strip, 3 cracks); used at `street3d/scene.ts` 337-340 (4.2 m per copy).
- Drive tarmac: private copy `drive3d/scene.ts` 714 (256 x 512, lines) used at 224-226. Drive tile helper 200-207.
- House floors and walls: `home3d/textures.ts` `floorCanvas` 32 (512 px), `wallCanvas` 80 (64 x 256 gradient); used at `home3d/roomBuild.ts` 605-616, 909-917; and by `world3d/gymPlace.ts` 20, 210-233; `world3d/roomsPlace.ts` 11, 204-226; `world3d/storyPlaces/build.ts` 13, 117, 144.
- Casino carpet: `casino3d/textures.ts` 15 (256 px), used at `casino3d/scene.ts` 309.
- Barber floor: `barber3d/scene.ts` 163-165 (256 px chequer, 1.2 m copy); walls flat colour 167.
- Compound: `world3d/compoundPlace.ts` `pitchCanvas` 107-130 (1024 wide), `carParkCanvas` 135 (2048), `roadCanvas` 160, `slabCanvas` 232, `timberCanvas` 212, `renderCanvas` 224; material set at 419-441, 729-732.
- Cage turf: `world3d/storyPlaces/canvases.ts` 215 `turfCanvas`; used at `storyPlaces/build.ts` 525.
- Story outdoor ground: `storyPlaces/build.ts` 158-170.
- Karting: `karting/scene3d.ts` 17, 37, 47-50, 65-70; ribbon UV at 53-58 (6 m per repeat along the track).
- Flat colours: `farewell3d.ts` 126; `ovation3d.ts` 146; `training3d/scene.ts` 146-156; `awardsNight3d.ts` 138-163; `ballonDor3d.ts` 122-135; `signing3dScene.ts` 422-427; `shop3d/scene.ts` 417 (wall base).
- Arena concrete: `style3d/real/arena.ts` 126 (128 px), used at 153-155.
- Cut-scene road and verge: `cutscene/locations3d.ts` 333-340.

**The "make a texture" helper is copied 13 times** (CanvasTexture + sRGB + anisotropy + repeat). Examples: `karting/scene3d.ts` 37, `drive3d/scene.ts` 200, `world3d/gymPlace.ts` 188, `world3d/roomsPlace.ts` 184, `world3d/storyPlaces/build.ts` 80, `barber3d/scene.ts` 117, `casino3d/scene.ts` 272, `street3d/scene.ts` 199, `home3d/roomBuild.ts` 130, `garden3d/scene.ts` 377. Loader for photo files: `shop3d/hRoom.ts` 24-33 and `casino3d/hRoom.ts` 55-60 each have their own; a shared one (`loadPicture3d`, `three3d/ktx2.ts` packed twins) exists.

**Where the house materials file would sit:** next to `lib/star/houseLook/startArea3d.ts`, e.g. `lib/star/houseLook/materials.ts`, called as `area.materials.lawn(...)`. Areas that already call `startArea3d` (karting, story places) are the first to take it.

**Guard idea:** copy `scripts/look-guard.mjs`'s method. List files that build their own `CanvasTexture` for a surface kind, with the same "to move" / "own look on purpose" lists.

## What I saw, what I reasoned, what I did not check

- **Saw** (pictures read): the full look-audit sheet (25 areas), physio room, park pitch, karting stills.
- **Reasoned from code only:** every pixels-per-metre number, the counts of ways, the unused cut-scene grass, the first-load effect, the compound pitch blur, the street tarmac quality (barely visible in its still).
- **Ran:** `node scripts/look-guard.mjs`, `node scripts/size-guard.mjs` (place budgets). Not run: a build, the first-load check.
- **Not checked:** the old garden (`sceneOld.ts`, frozen), Podium (needs sign-in), bench pages, the neighbourhood buildings in the drive, how a phone on Low tier looks with any of this, new stills.
