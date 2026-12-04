# Accessory fit: one way to put things on people

Harry, 3 Dec 2026: "across all accessories and things that sit on people's heads/bodies you seem to struggle, why is this?"

## Why it kept going wrong (for Harry)

1. Each item measured the body for itself, at the moment it was put on, so it depended on the pose he was in.
2. The jaw and chin are moved mostly by the neck, not the head. The old helmet looked only at "head" points, so the jaw came out through it.
3. The face is moved about 70% by the head and 30% by the neck. Glasses fixed to the head alone slid off the face when he turned his head.
4. The head and neck are drawn bigger than the file. The old code guessed a margin for that ("not understood yet"). That margin was really reason 3.
5. Nothing checked every item on every head in more than one pose, so each fix was right for one head and wrong for others.

## How it works now

**Measured once.** `scripts/fit3d/measure-bodies.mts` reads every Style A body file and writes `lib/star/style3d/fit/fitData.json` (67 KB, 24 bodies). For each body it stores, in the file's own space (mm):
- the head: a cage round skull, face, jaw and chin (16 × 9 directions); brow, eye, nose, chin, ears, jaw; the face's front as a relief map; the side of the head
- which bones carry the skull, the face and the jaw, with their shares (for example the face: Head 0.72, neck 0.28)
- the neck and waist rings, both wrists (ring, bones and shares), both hand grips, shoulders, feet

It also writes `hairMatch.json` (4.7 KB): every head against every hair scalp.

To measure the women's new files (or any body file):

```
npx tsx scripts/fit3d/measure-bodies.mts public/star/women3d/toon-w1.glb public/star/women3d/toon-w2.glb public/star/women3d/toon-w3.glb
```

With no files it measures every Style A body. With files it merges them into the table.

**One attach API.** `lib/star/style3d/fit/attach.ts`:

```ts
attachToPerson(T, person, item, socket, fitMode)
```

- `item`: a ready object made in the socket's frame, or a builder that makes its shape from the fit
- `socket`: `head`, `neck`, `wristL`, `wristR`, `gripL`, `gripR`
- `fitMode`: `aroundHead` (helmet, hood), `onCrown` (cap, hat, headband), `onFace` (glasses), `onWrist` (watch, band), `neck` (chain, scarf), `inHand` (phone, cup, can, remote, pen, ball, parcel)

The item becomes skinned meshes on his skeleton. Each point is carried by the same bones, in the same shares, as the skin it sits on. So it stays put in every clip and every turn of the head, and the bones' drawn scales reach it the same way they reach the skin. Nothing is measured off the posed body. A body not in the table (another build, an old body) is measured when it is first used.

**The check.** `tests/star/accessoryFit.mts` puts every item on every head (12 men's heads, 3 women's bodies) in 3 poses (stand, mid-stride, head and wrist turned) and counts:
- `inside`: item points more than 3 mm inside the body (a second ray test stops a hair flap's underside from counting)
- `poke`: body points more than 3 mm outside an item that must cover them (the face through the helmet, hair through the cap)

A pair fails at 3 points in any pose. The check also tests the hair rule.

**The pictures.** `node scripts/fit3d/bench-sheet.mjs sheet <item>` draws every head in the 3 poses (`docs/plans/accessory-fit/bench-<item>.webp`). `node scripts/fit3d/bench-sheet.mjs pick <tag>` draws 4 heads, standing and turned, for each item. No dev server: it packs a small page with esbuild.

**Hair.** Each hair file already stores the scalp it was built on (`base`). `hair.ts` now refuses hair whose scalp does not match the head by more than 15 mm in or 20 mm out (`style3d/fit/hairMatch.ts`). Every head that wears hair today passes. 11 of 12 wrong pairs are refused. The long-face head's 22 mm hair lift is the measured crown difference.

## Moved onto the new way

| Item | Where | How |
|---|---|---|
| Kart helmet | `karting/driver3d.ts` `addHelmet` | `attachToPerson(..., "head", "aroundHead")`. A shell from the head's cage, 2 cm clear, open underneath. Same colours and materials |
| Cap | `toon/accessories.ts` | Built in bind space, carried by the skull's shares. Hair press works on the bind geometry |
| Glasses | `toon/accessories.ts` | Built in bind space, eye height from the file. Each point carried like the skin under it. The side of the head comes from the table. The guessed margin is gone |
| Watch | `toon/accessories.ts` | Built in bind space. Each point carried like the skin under it |
| Phone, can, cup, remote in the house | `world3d/handProps.ts` `holdProp`, used by `houseLife.ts` | `attachToPerson(..., "gripR", "inHand")` in the palm's frame |

Not moved, because it is not a straight swap:
- Chain and headphones drape over the cloth point by point. They are now built in bind space too, but not through `attachToPerson`.
- The street moments' shirt and parcel are placed in the world, and the hands reach to them (`drive3d/footScene.ts`).
- The cut-scene phone and pen use their own grip handles (`cutscene/props3d.ts`, `hold.ts`).

## Results (3 Dec 2026, measured with `tests/star/accessoryFit.mts`)

Item × head pairs that fail (of 15 per item, 3 poses each):

| Item | Before | After |
|---|---|---|
| Kart helmet | 15 | 0 |
| Cap | 1 (m1) | 0 |
| Glasses | 15 (5 not put on at all: h4, h5, m1, m2, m3) | 1 (m1, head turned, a rim corner 3 to 4 mm into the brow) |
| Watch | 1 (m1) | 3 (m1, m2, m3) |
| Phone | 13 | 0 |
| All | 45 of 75 | 4 of 75 |

The watch fails on the three bodies whose suit sleeve is part of the body mesh: the strap sits on the cuff and the cuff's lip covers its edge. m1 failed before too. m2 and m3 are new (12 points standing, 54 turned).

Pictures: `docs/plans/accessory-fit/{helmet,cap,glasses,phone}-{before,after}.webp` (4 heads, standing and turned) and `bench-helmet-{before,after}.webp` (every head, 3 poses).

## Weak points

- The helmet takes the shape of hair that is part of the body mesh: on h2 (quiff) and h4 (bun) its top is lumpy. Hair from a separate hair file (the women's) is not in the cage: w1's ponytail comes out of the top. Kart drivers are men with shaved heads, so the game does not show this today.
- The helmet's lower sides have small ripples.
- The cap and glasses still measure their shape from the body's points (in bind space now). Only the helmet is shaped purely from the table.
- The watch on a suit sleeve (above).
- `bodyFit` keys on the body file's name. A rebuilt file must be measured again (the check fails if a bench body is missing).

## Adding a new item in 3 steps

1. Choose the socket and fit mode: a hat is `head` + `onCrown`, a wristband is `wristL` + `onWrist`, a ball in the hand is `gripR` + `inHand`.
2. Make the item. A rigid thing: model it in the socket's frame (`inHand`: y along the fingers, z out of the palm) and pass the object. A thing that must follow the body's shape: pass a builder `({ fit }) => object` that reads the fit (`cageRadius`, `faceFront`, `headSide`, `ringRadius`).
3. Add it to `scripts/fit3d/benchPeople.ts` `benchItems`, then run `npx tsx tests/star/accessoryFit.mts` and `node scripts/fit3d/bench-sheet.mjs sheet <item>`. Look at every picture.

## v2: the game way (3 Dec 2026)

Harry: "there has to be a better way to do accessories". v1 shaped each item from the body's points, so every head got a slightly different, lumpy item. v2 does it the way games do.

**1. Every item is one modelled shape.** The item is built once in its own unit space (`lib/star/style3d/fit/rigid.ts`). It is then placed with ONE scale, one offset and one tilt, taken from the fit table (`fitData.json`). No item is moulded point by point. The test compares each item's shape on every head with the first head: they must match to 0.002 (unit space).

| Item | The shape | Placed by |
|---|---|---|
| Kart helmet | Round smooth shell (superellipsoid), dark visor, rubber seal, two white stripes, chin vents, inner liner | Smallest scale whose shell clears the whole head cage by 14 mm; visor lined up with the eyes |
| Cap | Six-panel crown, button, stiff peak with a rim, plain badge disc (no brand) | Brim over the brow; crown wall 4 mm clear of the skull band |
| Beanie (new, `wearables.ts`) | Ribbed dome, turned-up cuff, pompom | As the cap, lower and rounder |
| Sunglasses | Rigid front (two lenses, rims, bridge, hinges); arms on hinges | Scale from the temples; lens plane 10 mm off the face; arms swing out 4 mm clear of the head |
| Watch | Oval strap (4 faces) + case | The slimmest ring 2 to 5 cm above the wrist joint, skin or sleeve, cut through the arm's triangles; the oval turned every 15° to suit it; 2 mm clear |
| Headphones | Oval band + two cups | The neck loop; the band grown to clear every point at its own height (11 mm, room for the neck to turn); cups lifted off the collarbone and pushed out to clear the jaw as the head turns 45° |

**2. Hat hair.** A covering item presses the head, never the other way round (`lib/star/style3d/fit/cover.ts`, `coverHead` / `uncoverHead`):
- Hair that is part of the body mesh is pressed inside the item's lining, on his own copy of the mesh (the outline copy deeper). The press follows the lining exactly as it is modelled.
- A separate hair file is hidden under the helmet, and pressed under a cap or beanie (long hair hangs from under the edge).
- Taking the item off gives everything back.

**3. Carried as games carry them.** The cap and beanie ride the Head bone alone. The measured shares (4 to 10% neck) lagged the skull by 3 to 7 mm when the head turned. The helmet keeps its blend from crown to jaw. The glasses keep the face shares, because on these bodies the cheeks under them are about half neck. The watch rides the wrist shares.

**4. The same API.** `attachToPerson(T, person, item, socket, fitMode)` is unchanged. The karting `addHelmet` now builds the modelled helmet through it. `wearAccessories` (toon/accessories.ts) uses the same builders.

### Results (measured, `npx tsx tests/star/accessoryFit.mts`)

12 men's heads + 3 women's bodies, 3 poses each (stand, mid-stride, head and wrist turned). The test now counts three things: item points inside the body, body AND loose hair points poking through a covering item, and the shape against the first head.

| Item | v1 fails | v2 fails |
|---|---|---|
| Kart helmet | 0 of 15 (lumpy, per head) | 0 of 15 |
| Cap | 0 | 0 |
| Beanie | (new) | 0 |
| Glasses | 1 | 0 |
| Watch | 3 | 0 |
| Headphones | (not tested) | 0 |
| Phone | 0 | 0 |
| All | 4 of 75 | **0 of 105** |

Pictures (every head × 3 poses, and 4 heads standing and turned):
`docs/plans/accessory-fit-v2/bench-{helmet,cap,glasses,watch}-before.webp` (v1), `bench-{helmet,cap,beanie,glasses,watch,headphones}-after.webp`, `{helmet,cap,beanie,glasses,watch,headphones}-after.webp`.

### Assets and cost

No outside assets: kenney.nl, poly.pizza and quaternius were blocked from the build machine (403), so every item is modelled in code. Nothing to credit, no LICENSE file needed. Higgsfield: not used, 0 credits.

### v2 weak points (updated after the cap rework, 3 Dec 2026)

- Fixed: long hair under a cap is kept. What hangs below the band (long loose hair, a low ponytail, locs) stays as it is; a HIGH ponytail (w1, and w2 with `highPony`) is moved down as one piece to come out of the cap's back opening. Under a beanie a high ponytail still leaves loose strands at the back (not built yet).
- The headphone cup that clears the jaw sits out from the collar on bearded heads (m2, m3): it reads as floating. The bench's neck camera crops the far cup.
- Fixed: the cap's peak is a curved plate with a thickness, and the beanie is lighter with ribs.
- When the head looks down hard (the turned pose), the bill moves a little against the crown (it is carried partly by the face, which the neck partly carries): a faint crease can show at the bill's root.

## Cap rework (Harry, 3 Dec 2026: the cap "still struggles")

- **Faces forward:** the cap's yaw is the average of the ear line and the nose line from the fit table, not the Head bone's axes. The badge and the peak are centred on the face.
- **Seated to the skull:** the band's front sits just above the brows, its back over the tops of the ears; width, depth and height come from the skull cage at brow height (baked hair ignored). The crown is no taller than the skull. One matrix per head (2-axis band plus height): no per-point moulding, so the shape is the same on every head (shape 0.0000).
- **The peak:** curved down at its sides (the droop grows with the peak's length, so the corners never hang as flaps), 4.5 mm thick, with a rolled edge.
- **The look:** every modelled item (cap, beanie, helmet, glasses, watch, headphones) uses the clothes' toon material (three bands) and the same ink line. Only the helmet keeps a small shine spot.
- **Movement:** the bill and the band's low front are carried partly by the face (the cheek and brow skin are partly the neck's on these bodies). Without it the bill dipped into the nose when he looked down.
- **Women v2 (merged 2feb784f5):** the phone was in w2's hip. Her file's hand frame was turned about 40 degrees, because her round hand made its length look like its width. The measurer now checks the file's hand frame against the line from the wrist to the fingertips and measures it again from the mesh when they are more than 20 degrees apart (`fit/measure.ts`). The left grips of w2, mgr2 and mgr3 changed.
- **Testing other hair:** `--hair=w1:longLoose,w2:highPony` on the test, `BENCH_HAIR=…` on the sheet. Four hair sets on the women, 105 pairs each: 0 failed.

Stills: `docs/plans/accessory-fit-v2/` cap-after, beanie-after, bench-cap-after, bench-beanie-after, cap-side, cap-women, cap-women-longhair, cap-women-ponytail-back, cap-women-longhair-back, beanie-women-longhair(-back), and helmet, glasses, watch, headphones and phone on the women (`*-women.webp`).

## Photo study (3 Dec 2026)

Harry: "this hat is gonna be the death of me man, there has to be a way to understand this, can u scrape and look at like 100 pictures in each accessory category 70 men 30 women".

**What was done.** Real photos of people wearing each item were measured by an open-source face model, and our own 3D people were measured by the SAME code. Every number is in head units: heights in face heights (FH: between the eyes to the chin), widths in face widths (FW: the face's sides at the ears). Scripts and how to re-run: `tools/accessory-study/README.md`. The photos were only measured: they stayed in the session's scratch folder and none is in the repo.

### Photos used (kept after the checks)

| Item | Men | Women | Sources (downloaded) |
|---|---|---|---|
| Cap | 70 | 92 | Openverse 176, Apify Google Images 180 |
| Beanie | 50 | 48 | Openverse 20, Apify 100 |
| Glasses | 38 | 92 | Openverse 204, Apify 50 |
| Headphones | 2 | 35 | Openverse 72, Apify 50 (too few men to compare) |
| Kart helmet | 1 | 15 | Openverse 7, Apify 49 (too few; mostly closed visors) |
| Watch, phone | - | - | not done (time; head items first, as asked) |

Dropped automatically: no face found, face under 40 px, the item not found or not on the head. Dropped by eye on the cap contact sheet (every kept cap photo was looked at): 30 photos (bucket hats, flat caps, military caps, caps worn backwards, the mask on another person). 9 labels were corrected (the search word "woman" or "man" was wrong). Wikimedia Commons refused (rate limit), so it was not used. Apify cost about $1.25 (430 pictures).

### Cap: real against ours (measured, same camera height as the photos: head pitch about 4°)

| Measure | Real men, median [10th..90th] | Real women | Ours before | Ours after |
|---|---|---|---|---|
| Lower edge over the brow (FH) | +0.24 [+0.03..+0.41] | +0.12 [-0.02..+0.34] | +0.02 (−0.11 from the bench's high camera) | **+0.22** |
| Forehead covered (share) | 0.00 [0..0.82] | 0.31 [0..1.00] | 0.87 | **0.00** |
| Top over the skull's top (FH) | +0.04 [-0.11..+0.34] | +0.14 [-0.09..+0.30] | +0.19 | **+0.14** |
| Top over the brow (FH) | 0.82 [0.66..1.10] | 0.89 [0.67..1.05] | 0.92 | 0.86 |
| Width (FW, front views) | 1.09 [0.97..1.29] | 1.18 [1.02..1.34] | 1.33 OUT | **1.26** |
| Edge at the face's sides: share of the ear covered | 0.08 [0..0.26] | 0.11 [0..0.24] | 0.33 OUT | **0.16** |
| Peak length, side-on (FH) | 1.01 [0.56..1.22] (12) | 1.13 [0.66..1.48] (26) | 1.57 OUT | 1.26 → **1.14** (round 2) |
| Peak tilt down from the face's forward line (°) | +3.5 [-8..+17] | +4.1 [-4..+15] | +7.2 | +12.2 → **+4.9** (round 2) |
| Peak root over the brow (FH) | +0.24 | +0.03 | +0.01 | +0.19 |

OUT: our median outside the photos' 10th to 90th spread. Before: 3 measures out (width, ear cover, peak length) and the forehead fully covered. After: none out.

The 3 biggest things we had wrong:
1. **The cap sat too low at the front.** Real caps sit up on the forehead: the band's front is about a fifth of a face height over the brows, and the forehead under it is usually not covered at all. Ours put the band 12 mm over the brow, so the peak sat over the eyes.
2. **It was too wide and too tall.** Ours was 1.33 face widths wide against 1.09 to 1.18, and on heads with hair in the body mesh (curls, quiff, bun, fringe) the crown grew to hold the hair. Real caps press the hair flat.
3. **The peak was too long and hung over the sides of the face.**

What changed (`lib/star/style3d/fit/rigid.ts`, `CAP`):
- The band's front: 4 mm + 0.20 FH over the brow (`frontUpFH`), following the forehead back at that height (it was 12 mm at the brow's depth). The back: 5 mm over the ears' middle (was 30 mm), so the band slopes down to the back like a real cap's strap.
- Room over the skull 4 mm (was 7); the band's shape a little squarer (n 2.6, was 2.3).
- The crown's height comes from the skull, not the hair: never more than the ears' middle + 1.24 × the head's half width (`skullK`; bald heads measure 1.20 to 1.25). Baked hair over that is pressed under the crown.
- The peak: 0.44 of the band's half depth (was 0.58), and it drops a little more.
- `crownPress`: a high ponytail's root brought down to the back opening was sometimes left where it was (a point moved inside the crown counted as "already inside"). Fixed; it showed once the crown was lower (w1: 9 hair points out of the top).

Beanie (`BEANIE`): its front also goes up (`frontUpFH` 0.12, 6 mm) and its height comes from the skull. Real: edge +0.29 FH (men), +0.17 (women); ours +0.09 → +0.16. Forehead covered 0.59 → 0.27 (real 0.00 to 0.03). Width 1.28 → 1.24 (real 1.08 / 1.25). All inside the spread before and after.

Glasses: already right, not changed. Real lens middle at the eyes (−0.01 FH), width 1.00 FW; ours +0.03 FH and 0.97 FW. Every glasses measure is inside the real spread.

Headphones: real people wear them on the head (35 of 37 kept photos; cups 0.17 to 0.59 FW out from the face's side). Ours hang round the neck, by design (the game's headphones look); not compared. Helmet: too few photos (16, mostly closed visors).

Women's hair under a cap (seen on the contact sheet, about 85 women, counted roughly): most show long hair hanging out from under the band at the sides and back; about 12 show a ponytail or bun through the gap over the strap; a few have short hair; none clearly has all the hair tucked in. Our cap does the same: long hair hangs from under the edge, a high ponytail comes out of the back opening.

Checks: `npx tsx tests/star/accessoryFit.mts`: 105 pairs, 0 failed (also with `--hair=w1:longLoose,w2:highPony,w3:pixie` for the cap). Shape 0.0000 on every head.

Stills (our renders only, phone size): `docs/plans/accessory-study/cap-h3-front.webp`, `cap-h5-q.webp`, `cap-m1-front.webp`, `cap-w2-front.webp`, `beanie-h1-front.webp` (before and after, with the photos' spread drawn on: green the cap's edge, orange its top), `cap-after.webp`, `beanie-after.webp` (4 heads, standing and turned), `cap-after-back.webp` (from behind: the ponytail out of the back).

### Round 2: the peak (3 Dec 2026)

The first round left the peak 12° down and 1.26 FH long; the "head turned / looking down" sheet showed the cap swallowing the face on m1 and h5.

- **The peak** (`CAP`: `peak` 0.38, was 0.44; `pitch` −0.05, was 0.15; `curve` 0.12, was the built-in 0.5). Measured on the three-quarter renders (14 heads, same camera as the photos): tilt down 12.2° → **4.9°** (real 3.5° men, 4.1° women), length 1.26 → **1.14 FH** (real 1.01 / 1.13). Most of the measured "down" was the sides of the peak bending down (`curve`), not its middle. `pitch` is now slightly up in the band's own frame because the band itself tips down to the back.
- **Does the cap swing with the head wrongly? No** (measured with `tools/accessory-study/swing.mts`). The cap is carried like the skull's skin (93% Head bone, 7% neck), and it keeps the same distance from the skull skin under it in every pose (within 1.5 mm). The face's skin is carried 72% Head, 28% neck, so in the turned pose the face turns 2° to 9° less than the skull and the cap. Real skin does the same, and a cap carried like the face would push into the skull. The swallowed look came from the peak's droop and a head bowed about 25° (the idle's 11° plus the pose's 14°), seen from above. With the flatter, shorter peak the eyes show on m1, h5 and h3 (seen: `docs/plans/accessory-study/cap-turned.webp`).

### Photo study weak points

- The face model's skull top is an estimate (between the eyes + 0.93 FH, from adult head tables). Our cartoon heads have bigger skulls for their faces, so a cap that just clears the skull still measures higher than most real ones. People sizes do not change (RUL-3D-006), so this stays.
- The width of ours (1.26) is still above the real median (1.09 / 1.18), for the same reason: a cartoon skull is wide for its face.
- Peak length and tilt come from three-quarter views only (38 photos) and are noisy.
- The labels come from the search word (man / woman); only the cap photos were checked one by one by eye. Beanie and glasses were spot-checked on one page each.
- The idle pose looks down about 11°: our renders were taken from a lower camera so the head's pitch matched the photos (about 4°).
- A baked bun (h4) is now pressed under the cap; a real bun would sit at the back opening.
- Headphones, helmet, watch and phone: not enough photos, or not done.
