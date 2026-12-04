# Women rebuild (3 Dec 2026)

Harry: "that is not a WOMAN, the models, the hair, the arms, the clothes etc. Very bad."

Cause: every woman was the man's "Buzz & beard" body (head h3), squeezed by `tools/women3d/build_women.mjs`.
The squeeze was guessed by hand. Her clothes were the men's cut. Her hair was mostly the men's styles.

The sheet: `docs/plans/women-options/women-options-sheet.webp`. Every still: `docs/plans/women-options/`
(`A-*`, `B-*`, `C-*`). Each shows one woman, the physio, in the physio room, at phone size (390 x 844, 2x).
The shots are front, three-quarter, side, full body, walking, head and shoulders, then 3 hairstyles.

> **Superseded the same day by v2** (each woman her own generated body and head): see "v2: made like the men" at the end.

## The pick: C, built. It is better, not finished

C is in the game files now, on this branch only. It uses the same switch, the same files and the same names
as before, so nothing else had to change.

**Honest verdict: C is clearly the best of the four. But from the front, C still half-reads as a young man.**
The body, the neck, the hair and the clothes now read as a woman's. The face does not: it is still the
man's head sculpt with a wide, flat nose and thin lips. The head is the next job (see "What is weak").

## The options

| | What it is | What I saw | KB per woman | Same skeleton and clips? |
|---|---|---|---|---|
| **A** | Today's women | Reads as a boy or a man. Big round head, wide nose, no neck (chin on the collar), flat boxy polo. The tied-back style looks like a boy's crop from the front. The bob is a flat helmet. | body 275 + hair 25 to 50 | yes |
| **B** | MakeHuman's own body set to female (a new "female" shape in `human.glb`) | A slimmer face, a long neck and a small bust from the side. But it is a different art style (realistic skin, no toon outline). The skin picture has painted stubble. The clothes are men's (a man's suit shirt). The hair is MakeHuman's short styles. **Still reads as a man in the face.** | +200 KB on the shared `human.glb` (5.5 MB), outside the women budget | yes: a shape in `human.glb`; the joints move with it |
| **C** | Today's women, rebuilt with sizes measured from MakeHuman's female body, a woman's cut of the clothes, 3 new hairstyles | A neck, a narrower jaw, shoulders 0.84 to 0.88 of the man's, a waist, slimmer arms, smaller hands, lashes that flick out. The new hair frames her face. Still a man's face (nose, lips) and a flat chest. | body 275 + hair 25 to 50 (same as A) | yes: the same file shape, every joint moved with the skin |
| **D** | A free (CC0) woman model already in the repo | **None exists.** The repo's free packs (Kenney, Quaternius) hold no person who is a woman. MakeHuman is the only free human, and that is B. Nothing was downloaded. | | |

## What C changed

1. **Her body** (`tools/women3d/build_women.mjs`). The sizes come from MakeHuman's own female body (CC0).
   `tools/human3d/female_shape.py` measures it against MakeHuman's male body into `tools/women3d/mh_measures.json`:
   torso width front and back at each height, arm and leg thickness, hands, head, jaw. Measured on w1: waist
   to hip 0.82 (the man 0.93), shoulders to hips 1.13 (the man 1.28). Heights: w1 1.67 m, w2 1.64 m,
   w3 1.51 m. The men are unchanged at 1.83 m (RUL-3D-006).
2. **Her clothes** (`lib/star/style3d/toon/clothes/outfits.ts`). Only on a woman's body: the polo, tee
   and shirt sit closer, with shorter sleeves and a smaller, open collar. The polo hem sits just over the
   trousers (no jagged edge). The trousers are slimmer. The men's cut is unchanged.
3. **Her face** (`faceId.ts`, `faceIdApply.ts`, `faceIdShader.ts`). A thicker lash line with a flick past
   the outer corner (`lashFlick`; a girl gets half). The men get 0, so they are unchanged.
4. **Her hair** (`tools/women3d/build_hair_women.py`). There are 3 new styles, built on each woman's own scalp:
   - long, straight, tied back (`longTied`: a full top with a side part, hair framing the face, a low tie, a long tail)
   - shoulder locs (`locsLongW`: a centre part, 52 locs)
   - a bob with a fringe (`bobW`)

   They replace tied back, shoulder locs, bob and shoulder length, which read as a boy's crop or a helmet.
   Every build prints `crossing 0` (no hair inside her head). The physio and every role now pick from the new
   styles (`hairsFor` in `lib/star/people/women.ts`).

## Costs

| | Before | After |
|---|---|---|
| Women budget (size guard) | 1890 of 1950 KB | **1877 of 1950 KB** (passes; 4 old styles retired to make room) |
| One woman on screen (body + 1 hairstyle) | about 300 to 330 KB | about 300 to 330 KB (`bobW` 38 KB, `locsLongW` 50 KB, `longTied` 27 KB) |
| Hair files | 36 | 33 (11 styles x 3 bodies) |
| Build time | | `tools/women3d/build.sh` about 45 s (bodies, packing, 33 hairstyles in Blender) |
| Physio stills, one option | | about 70 s with the light harness (no dev server) |
| Option B | | +200 KB on `human.glb` (not built into the game) |

## Where women show (all get C)

12 roles (mum, nan, partner, sister, physio, canteen, reporter, broadsheet writer, young fan, neighbour,
fan, club doctor). They appear in 4 places in the game:

1. The 12 story rooms (`lib/star/world3d/storyPlaces/cast.ts`).
2. The 3D story talks (`lib/star/life/talk3d.ts`).
3. The story cut scenes (`lib/star/cutscene/casting.ts`, `lib/star/life/storyCutscenes.ts`).
4. The test page `/star-people-women-dev`.

## What is weak (and what breaks)

- **The face still reads as a man's** (seen). The nose is wide and flat, with a hard edge at its sides. The lips are
  thin. It is the man's head sculpt pushed around; pushing it further breaks the drawn face's landmarks. Fix:
  a woman's head made for the toon style (a new head file with its own face landmarks). That is a bigger job.
  Doing it with Higgsfield needs Harry's yes (RUL-3D-002).
- **A flat chest** (seen, side view). I built a bust (2.2 cm), but it pushed her own forearm 9 cm into her body
  in 60% of the hug frames (measured). So it is off. A real bust needs the hug and handshake clips moved
  out for her.
- **Arm clearance after the rebuild** (measured, `tools/motionref/arm_clearance.mts`, 10 fps), forearm or hand into the body:
  - w1 hug: 1.6 cm in 20% of frames (was clear)
  - w2 sit-down: 1.8 cm in 19% (was clear)
  - w2 hug: now clear (was 1.3 cm in 10%)
  - w3 hug: 8.4 cm in 10% (was 2.4 cm in 3%)
  - every other clip: clear

  The hug's upper arm goes 7 to 10 cm in on every body, the men's too (that is the clip itself).
- **The tied-back tail hides behind her** in the front and three-quarter shots (seen). The two strands framing
  her face read a little stiff.
- **The polo is still a straight tube** from the chest to the hem (seen). It is closer than before, but it is not shaped.
- **B is not built into the game.** Its file and scripts (`tools/human3d/female_shape.py`,
  `add_female_shape.mjs`, the `female` weight in `lib/star/human3d/human.ts`) stay, so it can be tried
  again. It needs the MakeHuman (MPFB2) data, which is the existing human3d build input, fetched into a
  scratch folder and not committed.
- **Not part of this job:** `tests/star/storyPlayer.mts` fails because `public/star/stories/index.json` is
  out of date. This job did not touch stories.

## Seen, measured, reasoned

- **Seen** (every still read by eye, at the 390 x 844 phone frame on a computer): everything about looks above.
- **Measured:** heights, KB, the size guard, arm clearance, hair crossing 0, waist and shoulder ratios.
- **Reasoned:** that the face is the main thing left, and that a new head would fix it.
- **Nobody has seen it on a phone.**

## Tests

All pass: `npx tsc --noEmit`, plus 13 star suites (`women`, `storyWomen`, `peoplePresets`, `storyPlaces`,
`size3d`, `sizeGuard`, the clothes and face suites). The one failure is `storyPlayer` (above, not this job).

## Re-run

```bash
bash tools/women3d/build.sh <scratch dir> <gltf tools dir>       # bodies + every hairstyle, packed
WOMEN_HAIRS="longTied:white,locsLongW:black,bobW:southAsian" node scripts/people-options.mjs women C
node scripts/people-options.mjs wsheet "A,B,C,D"
```

## v2: made like the men (3 Dec 2026)

Harry: "all features for the girl need to be more woman like, smaller noses, range of hairstyles, eyes
different, body physiology etc". C kept the man's head. v2 gives each woman her own body and head, made the
same way as the men: a concept picture, then picture to 3D, then the fit onto the 54-joint skeleton.

Stills: `docs/plans/women-v2/` (phone size, 390 x 844 at 2x). The sheet: `v2-before-after.webp` (C on the
left, v2 on the right). Page shots: `v2-lineup`, `v2-faces`, `v2-heads`, `v2-walk`, `v2-sit`,
`v2-wN-turn` (front, three-quarter, side, back), `v2-wN-hair` (all 13 styles on each body),
`v2-painted-heads`. The physio room: `room-*` (room, front, three, side, full, walk, head, 3 hairstyles).

### How each body is made

1. **Concept** (Higgsfield, gpt_image_2_5): an invented woman, A-pose, front, plain clothes, hair flat to the
   head. `tools/women3d/v2/wN/concept.png`. The first tries (`concept-first.png`) had a bun; Meshy sculpts a
   bun into the skull, so each was edited to flat hair. w2's second try (`concept-second.png`) still gave a
   knot at the back, so she has a short crop.
2. **Picture to 3D** (Meshy v7 via Higgsfield, triangle, 14,000 faces, texture, symmetry on, A-pose):
   `tools/women3d/v2/wN/gen.glb`.
3. **Fit** (`tools/modeltest/fit.py`, Blender): the man's skeleton and weights put into her mesh, scaled
   to her height (w1 1.670 m, w2 1.641 m, w3 1.515 m: RUL-3D-006). Two new switches, off for everyone else:
   - `FIT_MID=1`: a trunk joint sits in the middle of its 4 cm slice, not at its centre of mass (w2's
     spine zig-zagged: a 1 cm slice held only front points).
   - `FIT_UPLEG_LINE=1`: the hip joint comes from the knee line, with the hands left out of the leg slices.
     The old hip was 18 cm out on w1 (the hands and the loose shorts were in the slice); now 8 cm.
4. **Finish** (`tools/women3d/v2/finish.mjs`): takes the sculpted hair off the skull (a robust ellipsoid
   fit; the girl a sphere), cuts the web Meshy leaves between arm and body (w1 2, w2 16, w3 26 triangles),
   slims the boxy shorts to the bare thigh, and never lets a point rise above her height.

All of it: `bash tools/women3d/build.sh <scratch> <gltf tools>` (bodies and hair). `SKIP_BODIES=1`: hair only.

### What changed in the game files

- **Bodies:** `public/star/women3d/toon-w1..w3.glb`, the same names. Her own face: a smaller nose, fuller
  lips, a narrower jaw, a woman's neck and shoulders, a waist and a bust in her own mesh.
- **Eyes:** the drawn face's eye is bigger on her (`faceIdApply.ts` `eyeScale`: a woman 1.18, the girl 1.35).
- **Hair:** 13 styles on each body (39 files). New: long and loose (`longLoose`), a pixie cut (`pixie`).
  Every build prints `crossing 0` (no hair inside her head).
- **Arms:** `women3d.ts` runs the live arm clearance (`shoulderSet.clearArmsLive`) on her own body each frame.
  The clips were settled against the men's bodies; her hips are wider for her shoulders.
- **Face spots:** `lib/star/people/womenLandmarks.ts`, measured again (some read by eye: listed in the file).
- **Fit table:** `scripts/fit3d/measure-bodies.mts` run again (`fitData.json`, `hairMatch.json`).
  w1 head 206 x 276 x 230 mm, crown 1670; w2 250 x 296 x 344, crown 1641; w3 282 x 346 x 300, crown 1515.

### Arms into the body (measured)

`npx tsx tools/motionref/arm_clearance.mts --fps=10 --live …` (the new `--live` runs the game's own live
clearance after each pose). Deepest point of a hand or forearm in her body, and the share of frames:

| Clip | w1 | w2 | w3 |
|------|----|----|----|
| idle | clear | 0.7 cm | clear |
| walk | 0.8 cm, 8% | 0.8 cm | 1.7 cm, 33% |
| talk | clear | 0.5 cm | 1.9 cm, 2% |
| handshake | clear | 1.4 cm | 1.7 cm |
| sit_down | 2.6 cm, 13% | clear | 4.1 cm, 38% |
| sit_idle | 2.8 cm, 43% | 7.6 cm, 43% | 1.8 cm, 100% |
| hug | 6.9 cm, 80% | 11.5 cm, 93% | 4.6 cm |

For comparison: a man's body (d1) idle 1.3, sit_idle 1.0, hug 7.8; C's w1 idle 1.3, walk 1.7, handshake
6.1, hug 9.2. Standing, walking and talking are better than C. Sitting and the hug are not good enough.

### Costs

- Higgsfield: about 282 credits of the 300 cap (concepts and edits, four Meshy runs at 38 each).
- Size: bodies 833 KB (C 824 KB). Hair +219 KB for the two new styles. The women's place is 2068 KB; its
  budget went from 1950 to 2150 KB (+200, `placeBudgets.json`, needs Harry's OK to keep).

### What is weak

- **Sitting and the hug:** w2's hands go 7.6 cm into her thighs in `sit_idle` and 11.5 cm into her in the hug.
  Fix: clips settled for her body, not the men's.
- **Shoulder locs** poke a few tips through the sleeve at the shoulder (seen on the physio).
- **w2's tee hem** is jagged at the front. **w3's crown** keeps a small notch from the knot removal.
- **Painted face** (`?wface=painted`) looks the most female, but on dark skin it recolours with orange lines.
  The drawn face stays the default.
- The girl's arms are thin and long for 12.

### Seen, measured, reasoned

- **Seen:** every still in `docs/plans/women-v2/`, by eye, at phone size on a computer. The faces read as
  women; the girl reads as a girl.
- **Measured:** heights, head sizes, arm clearance, hair crossing 0, KB.
- **Reasoned:** that clips settled for her body would fix sitting and the hug.
- **Nobody has seen it on a phone.**

## Arm fix and kids (3 Dec 2026)

### Arms: baked per body, per clip

Each own body gets its own arm turns for each clip, worked out once at build time
(`tools/motionref/arm_clearance.mts --bake`, 20 samples a second) and stored in
`lib/star/people/armFixData.json` (79 KB, xyz in thousandths). `lib/star/people/armFix.ts` lays them on the
clip once when it loads (`womanAnims`, and `CLIP_HOOKS` in `footballAnims.ts`). Nothing pushes the arms
every frame for this. A clip whose fix measured worse (w1 applause and stand_up_ual, w2 talk, w3 jog_easy,
k1 frustrated, k2 shot_r and sit_down) is left out, so no clip is worse than before.

Deepest point of a forearm or hand in the body, `--live`, 33 clips each (whole arm in brackets):

| Body | clips under 1 cm, before → after | still over 1 cm |
|------|------|------|
| w1 | 21 → 29 (20 → 28) | walk_relaxed 3.1, stand_up_ual 2.8, sitidle 2.5, frustrated 1.1 |
| w2 | 15 → 32 (12 → 31) | sitidle 7.6 |
| w3 | 12 → 28 (10 → 28) | frustrated 11.9, celebrate 10.5 (was 13.2), jog_easy 8.5, dejected 4.4, point 3.6 |
| k1 | 23 → 30 (22 → 29) | run 5.7, frustrated 1.8, stand_up 1.2 |
| k2 | 26 → 32 (20 → 30) | sit_down 1.2 |

The ones asked about: w2 sit_idle 7.7 → 0.0 cm, w2 hug 11.5 → 0.0 (whole arm 12.0 → 0.8), w1 hug whole arm
7.1 → 0.0, k2 sit_idle 10.7 → 0.0.

Stills: `docs/plans/women-v2/armfix-hug-before.webp` / `armfix-hug-after.webp`.

### Hem and locs

- **Tee hem:** on an own body (woman or kid) the jeans' waistband under a tee or fan shirt now sits at
  waist − 2.5 cm (`underTop`, `outfits.ts`). The two shells crossed in the fold and made teeth.
  Stills: `hem-w2-before.webp` / `hem-w2-after.webp`.
- **Locs at the shoulder:** loose hair is pushed out of a tube from each shoulder joint to the upper arm
  (`hair.ts`, `SHOULDER_R` 0.24 of the shoulder span; `?hairshoulder=0` turns it off).
  Stills: `locs-shoulder-off.webp` / `locs-shoulder-on.webp`.

### Kids

k1 a boy (1.525 m) and k2 a teen lad (1.749 m), the girl is w3. How they are made: `tools/kids3d/README.md`.
Stills: `docs/plans/kids-v2/`. Cast as a seeded mix (boy 4, teen 3, girl 3) in the street moments, on the
cage pitch and in cut scenes (`look: { kid: true }`).

### What is weak

- **w2 hug after the fix:** clear of her body, but her arms reach up and out; it reads less like a hug.
- **Not solved:** w2 sitidle 7.6, w3 frustrated 11.9, celebrate 10.5, jog_easy 8.5, k1 run 5.7.
- **Locs:** the push is proven with a big radius; at 0.24 no change was seen in the walk, and the physio
  frame was not filmed again.
- **Fan shirt:** white blocky print marks on the kids and w3 (the print was there before).
  Small red flecks remain at k1's tee hem.
- **Street moments:** the same seeded girl often stands first in each moment.
- **accessoryFit:** "phone on w2" fails, also on the code before this round.

### Seen, measured, reasoned

- **Seen:** every still in `docs/plans/kids-v2/` and the arm, hem and locs stills, at phone size on a computer.
- **Measured:** arm clearance before and after on all five bodies, heights, KB (kids 895 of 980 KB).
- **Reasoned:** that the dropped clips are back to their before numbers (they now have no fix).
- **Nobody has seen it on a phone.**
