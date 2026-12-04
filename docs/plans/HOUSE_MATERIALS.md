# House materials

3 Dec 2026. The follow-on to `docs/plans/TEXTURE_AUDIT.md`. The lighting has one house look
(`docs/plans/LOOK_FOUNDATION.md`). This is the same idea for surfaces: one grass, one tarmac, one tile,
one wall, used by every 3D area.

Nobody has seen this on a phone yet. Every picture here is from a computer, at phone size (390 x 844, 2x).

## The one rule

**A surface is measured in metres.** Each house material knows how many metres one repeat of its picture
covers. The area gives the surface its size in metres. Nothing is stretched, and a tile is the same size
in every room.

## The list

Code: `lib/star/houseLook/materials.ts` (the table is `HOUSE_SURFACES`). Painters: `materialCanvases.ts`.

| Name | One repeat covers | Picture size | Sharpness | Comes from |
|---|---|---|---|---|
| lawn | 2.4 m | 512 px | 213 px per metre | The scanned Look H grass (`public/star/h3d/grass-col.webp`), tinted to a mown green |
| pitch | 2.4 m | 512 px | 213 px per metre | The lawn, with mown stripes |
| meadow | 4 m | 512 px | 128 px per metre | Painted rough grass |
| tarmacRoad | 4 m | 512 px | 128 px per metre | Painted dark tarmac with stone grit (the street's recipe) |
| tarmacYard | 4 m | 512 px | 128 px per metre | The road tarmac, paler, with soft patches |
| paving | 2.4 m | 1024 px | 427 px per metre | The garden's photo pavers |
| brick | 0.68 x 0.45 m | 256 px | 376 px per metre | Painted brick, drawn about 1.5 times real size so it reads on a phone |
| plaster | 2 m | 256 px | 128 px per metre | Painted wall, slight unevenness |
| boards | 2.2 m | 1024 px | 465 px per metre | The shop's photo parquet |
| tile | 2.4 m (16 tiles of 0.6 m) | 512 px | 213 px per metre | Painted tile, grout lines, light wear |
| carpet | 1.5 m | 512 px | 341 px per metre | Painted pile, plus the casino's pile bump |
| rubber | 2 m (1 m mats) | 512 px | 256 px per metre | Painted gym rubber |
| concrete | 2 m | 256 px | 128 px per metre | Painted concrete |
| kerb | 0.7 x 2 m | 64 x 256 px | 128 px per metre | Red and white racing kerb, 1 m of each |

All 14 are above the 90 px per metre target. Five room materials (casino carpet, panelling, marble,
felt, damask) are listed under "Room materials" below. Extra: `rubberLine()` is the dark racing line on a track.

Colour: every material takes a tint (`mats.tile({ colour: "#dfe6e6" })`). One picture, many colours.

Sharing: each picture is made or loaded once for the whole game. Two areas that use tile share one
picture in memory.

Download: the 5 photo kinds (lawn, pitch, paving, boards, carpet) use files the game already has. No new
file was downloaded or added to `public/`. An area lists the photo kinds it needs (`photos: ["lawn"]`);
it gets a painted version if it does not ask.

Low quality: colour picture only. No bump pictures. Seen in the 2 Low stills.

## Dirt, damp and grit (second round, 3 Dec 2026)

Harry: "still flat concrete, pathing and nuance needed."

- **Dirt and damp patches.** Concrete, paving, both tarmacs and plaster get a large soft map of darker and
  lighter patches. It is laid by world position (one copy covers about 31 m), not by the surface's own tile,
  and read twice at two sizes and turns. So it never repeats with the tile and no copy shows. Strength:
  concrete 0.55, paving 0.45, road tarmac 0.7, yard tarmac 0.9, plaster 0.22. Damp patches are a little
  smoother (they shine) on Medium and High. Code: `withGrime` and `GRIME` in `materials.ts`, the picture is
  `grimeCanvas` in `groundCanvases.ts`. Turned on for every area that uses these surfaces; nothing to ask for.
- **Grit bumps.** Concrete and tarmac get a fine grit bump picture (1 m a copy) on Medium and High.
- **New photo kind: "trees".** `photos: ["trees"]` loads the garden's leaf-card pictures once
  (`mats.leafAtlas()`). The scenery's trees use it on Medium and High. Not loaded on Low.
- **Ground detail kit.** Paths, worn walks, kerbs, slab joints, gutters, drains, manholes, worn paint and
  wall grime: `lib/star/houseLook/ground.ts`. Two draws for a whole area. See `LOOK_FOUNDATION.md`
  section 10b.

Low quality: the dirt patches stay (colour only); no grit bumps, no shine.

## Room materials (third round, the casino, 3 Dec 2026)

Harry: "casino needs alot of work texturally and to look interesting." Five painted materials, all in
`materials.ts`, painters in `roomCanvases.ts`. No photo, no download, no Higgsfield (0 credits).

| Name | One repeat covers | Picture size | Sharpness | What it is |
|---|---|---|---|---|
| casinoCarpet | 2 m | 1024 px | 512 px per metre | Red ground, gold and teal medallions on a half-drop, a vine lattice, tufted pile. The carpet pile bump. World tone patches (`GRIME.casinoCarpet`, 0.55) break the repeat; the casino tints it `#d2c4be` |
| panelling | 2.4 x 1.2 m | 1024 x 512 px | 427 px per metre | Mahogany, two raised panels a copy, lit and shaded bevels, a brass bead. v counts up from the floor: a dado |
| marble | 1 m | 512 px | 512 px per metre | Clouds and forked veins, painted in the asked colours (`colour` ground, `vein` veins). One picture per colour pair |
| felt | 0.8 m | 512 px | 640 px per metre | Near-white fibre and mottle; the material colour makes it green, blue or red. Wear is laid per table on top |
| damask | 0.6 x 0.9 m | 512 x 768 px | 853 px per metre | A flower on a half-drop, in tone; the material colour sets it (wallpaper, ceiling) |

Round 6 (4 Dec 2026), the casino only, painted in `casino3d/carpet.ts` and `casino3d/dressing.ts` (not house
kinds): the carpet's border band (0.56 x 0.28 m a copy, 512 x 256 px), the runner (1.1 m a copy, 512 px), and
the mirrors' painted reflection (an equirect 512 x 256 px room). The carpet itself is laid in pieces: each piece
turns, scales and offsets the same casinoCarpet picture (`carpetFloorGeometry`).

Use: `const mats = await loadHouseMaterials(T, { area, tier, photos: ["carpet"] })`, then
`mats.marble({ colour: "#16241f", vein: "#c9a45a" })`. UVs in metres (`metresUV`, `boxGeometryM`).
Low: colour pictures only, no pile bump.

## How a new area uses one

1. Load the kit once, after `startArea3d`:
   `const mats = await loadHouseMaterials(THREE, { area: "my-area", tier: area.tier, anisotropy: prof.anisotropy, photos: ["lawn"] });`
2. Make the surface in metres with a helper from the same file:
   - ground or floor: `groundGeometry(THREE, width, depth)`
   - pitch with mown stripes: `stripedGround(THREE, width, depth)` (stripes 5.5 m wide unless told)
   - wall: `wallGeometry(THREE, width, height)` (darker at the floor and ceiling, optional lower band)
   - a box, such as a brick wall: `boxGeometryM(THREE, w, h, d)`
3. Give it the material: `mats.lawn()`, `mats.tile({ colour })`, `mats.plaster({ colour, tones: true })`.
   `tones: true` turns on the soft light and dark patches. They hide the picture repeating.
4. A pitch lies 4 mm above its lawn. White lines lie 8 mm above the pitch.
5. Run `npm run materials:guard`. It lists who is on the house materials and who is not. It never fails
   the build (report only, for now).

## What moved (first round)

| Area | Before | After |
|---|---|---|
| Karting | Flat mid-grey track, flat lime grass | Dark grit tarmac, a dark racing line, the same red and white kerbs, scanned grass with mown bands 8 m wide |
| Physio room | Flat cream floor and walls | 0.6 m tiles with grout, wall with a teal lower band, a rail and a skirting board |
| Kit room, hotel room, team coach, legends lounge | Flat or blotchy floor | House carpet, tinted per room |
| Café | Large pale planks | Photo parquet (herringbone) |
| Old club room | Planks | Photo parquet in oak |
| Away tunnel | Flat grey | House concrete |
| Park pitch | Painted stripes, speckled path | Scanned grass, 10 mown stripes of 3.3 m, concrete path (second round: a curved gravel path instead) |
| Cage pitch | Flat green, pale-dot yard | Scanned grass (tinted like an artificial pitch), yard tarmac |
| Den corner | Painted grass and brick | Scanned grass, house brick, photo pavers |
| Town mural | Painted paving and road | Photo pavers, road tarmac, house brick |

Pictures: `docs/plans/material-shots/<area>-before.webp` and `-after.webp`, 13 pairs, same camera.
Low quality: `karting-after-low.webp`, `physio-room-after-low.webp`.

Also removed: one grass picture (77 KB) that a cut-scene file downloaded and never used
(`lib/star/cutscene/transitionSets.ts`). The file stays in `public/`: another cut-scene file uses it.

The count (`npm run materials:guard`): 3 files on house materials, 18 to move, 2 left alone on purpose.
Before this round: 0 on.

## What is still weak

- The grass is strong and busy close to the camera. It may shimmer when the camera moves. Not checked in
  motion.
- The lawn green differs from the garden's green. The garden still uses its own tint ("#e6f2d2"). They
  will be made one when the garden moves.
- Karting: the racing line is faint. The karts and trees are still blocks (another builder has the karts).
- Brick is about 1.5 times real size, on purpose. Say if it should be real size.
- Café and club room parquet has a slightly visible repeat at low camera angles.
- Each room used to set its own floor shine. That number is no longer used; the house material sets it.
- The private "make a texture" helpers: 22 copies still exist. They were replaced only in the code that
  moved. Each goes when its file moves.

## What is left, in order

1. Crossbar challenge pitch (`lib/star/training3d/scene.ts`), farewell and ovation pitches
   (`farewell3d.ts`, `ovation3d.ts`): flat green today. Small jobs: `stripedGround` + `mats.pitch()`.
2. Gym and rooms (`world3d/gymPlace.ts`, `roomsPlace.ts`): rubber, plaster, boards.
3. Street (`street3d/scene.ts`): road, paving, brick, plaster, its pitch.
4. Compound (`world3d/compoundPlace.ts`): lawn, pitch, road, car park, slabs, brick. Moves with the
   compound's look step.
5. Garden (`garden3d/scene.ts`, `levelZones.ts`): it is the source of the grass and pavers, so the risk is
   low, but it is the most seen. Do it with a before/after of every zone.
6. House and shop (`home3d/roomBuild.ts`, `shop3d/scene.ts`): floors and walls.
7. Casino (carpet), arena (concrete), the drive (after the drive's own rebuild lands), cut-scene sets.
8. Signing room, awards night, Golden Ball night: flat colours today.
9. Then make `materials:guard` fail the build on a new private painter, as `look:guard` does.

Left alone on purpose: `garden3d/sceneOld.ts` and `components/star/legacy/` (frozen).

## Taking the pictures

`node scripts/material-shots.mjs <before|after> light [names]`. `light` needs no dev server: the script
packs the one area by itself and serves it. Use it when memory is short (the full dev server needs about
4 GB for this page and was stopped twice by the machine in this round). `LOOK_TIER=low` in front gives
the Low stills. The stills have no page buttons.
