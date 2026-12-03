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

### v2 weak points

- Long hair under a cap or beanie is pressed away almost completely (w1's ponytail, w2's afro). A game would swap in a short "hat hair" cut. Not built.
- The headphone cup that clears the jaw sits out from the collar on bearded heads (m2, m3): it reads as floating. The bench's neck camera crops the far cup.
- The cap's peak is thin and its crown stiff: closer to a baseball cap drawing than cloth.
- The beanie reads dark and smooth; the rib shading is faint at bench distance.
