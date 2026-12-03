# Women rebuild (3 Dec 2026)

Harry: "that is not a WOMAN, the models, the hair, the arms, the clothes etc. Very bad."

Cause: every woman was the man's "Buzz & beard" body (head h3), squeezed by `tools/women3d/build_women.mjs`.
The squeeze was guessed by hand. Her clothes were the men's cut. Her hair was mostly the men's styles.

The sheet: `docs/plans/women-options/women-options-sheet.webp`. Every still: `docs/plans/women-options/`
(`A-*`, `B-*`, `C-*`). Each shows one woman, the physio, in the physio room, at phone size (390 x 844, 2x).
The shots are front, three-quarter, side, full body, walking, head and shoulders, then 3 hairstyles.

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
