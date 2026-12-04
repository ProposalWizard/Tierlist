# Women in 3D (job M, 28 Nov 2026)

The review found no woman's 3D body anywhere: mum, the canteen lady, the physio, partners, sisters,
reporters and the young fan could not appear in 3D. Harry, asked who builds it: "you".

## What is here

| File | What it does |
|------|--------------|
| `v2/build_bodies.sh` | **The bodies since v2 (3 Dec 2026).** Per body: `fit.py` (`FIT_MID=1 FIT_UPLEG_LINE=1`) puts the skeleton into `v2/wN/gen.glb` (Meshy, from `v2/wN/concept.png`) at her height, then `v2/finish.mjs` (`--skull=sphere`, `--bun-off`: takes sculpted hair off the skull, cuts arm webs, slims the shorts, keeps her height) |
| `build_women.mjs` | C (no longer run). Re-shapes the team's own Buzz & beard body (`public/star/people3d/toon-p3.glb`) into three women. Writes `public/star/women3d/toon-w1..w3.glb` and `lib/star/people/womenLandmarks.ts` |
| `build_hair_women.py` | Blender. Builds every woman's hairstyle on HER OWN scalp: the men's toon styles (it runs `tools/hair3d/build_hair.py` itself, unedited) plus four of hers |
| `build.sh` | Everything: bodies (`v2/build_bodies.sh`; `SKIP_BODIES=1` skips them), pack, dump each head, all hair, pack. `tools/women3d/build.sh <scratch> <tools dir>` |
| `hair-w1.json` … | Triangles and clearance of the last hair build (0 crossing = no hair inside her head) |
| `shots.mjs` | Phone stills of `/star-people-women-dev` (390x844, x2) as WebP |

Tools dir: `npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp draco3dgltf`
in a scratch folder. Blender 4 with `python3-numpy`.

## The bodies

| Body | Who | Height in the game | Real height it stands for |
|------|-----|-----|-----|
| `w1` Woman | partner, sister, reporter, physio, most mums | 1.67 m | 1.65 m |
| `w2` Fuller, older | mums from 44 (some), the canteen, nans, neighbours | 1.64 m | 1.61 m |
| `w3` Girl | a young fan, 10 to 15 | 1.51 m | 1.48 m |

The toon men are 1.83 m for a real 1.80 m, so every woman is at the same scale (RUL-3D-006).

**Same skeleton, same clips.** 54 joints, same names, parents and rest turns as every Style A person. Each
joint moves with the skin, so a bone keeps its turn and every clip (walk, sit, talk, nod, hug, handshake,
the gym poses) means the same on her. The bind matrices are rebuilt from the moved joints and checked
against the source file's own rule before anything is written.

How she is shaped (the rebuild, 3 Dec 2026, `docs/plans/WOMEN_REBUILD.md`): the sizes come from MakeHuman's
own female body (CC0), measured against its male body by `tools/human3d/female_shape.py` into
`mh_measures.json` (torso width front and back by height, limb girths, hands, head, jaw). `BODIES` takes a
share of each (`s`) and clamps it. Shoulders 0.84 to 0.88 of the man's, a waist (waist to hip 0.82, the man
0.93), slimmer arms and legs, hands about 0.85, a longer, slimmer neck (the head lifted, `lift`), a smaller
head with a narrower jaw and a shorter chin. `hipFlare` and `bust` exist but are 0: both pushed her own
arms into her body in the hug and handshake clips (measured below). The skull above the ears is untouched.

## The hair

v2: 13 styles on each body (39 files): the two new ones are long and loose (`longLoose`) and a pixie cut
(`pixie`). The rest below is as before.

11 styles on each body (33 files). Hers: long hair tied back (`longTied`: a full top with a side part, hair
framing the face, a low tie and a long tail), shoulder locs (`locsLongW`: a centre part, 52 locs), a bob
with a fringe (`bobW`), a high ponytail, short set curls. The men's styles rebuilt on her scalp: bun, locs
tied up, afro, braids, twists, curls. The rebuild retired bob, shoulder length, tied back and the men's
shoulder locs (they read as a boy's crop or a helmet); `s_bob` and `s_shoulder` stay in the script for
reference. A full build starts with an empty output folder, so a retired file never comes back. The
collision surface reaches down to her shoulders (`HEAD_CUT_BELOW`, 10 cm under her collar). Every build
prints `crossing 0`.

## Measured (28 Nov 2026; the rebuild 3 Dec 2026 below)

Arms into the body (`npx tsx tools/motionref/arm_clearance.mts --fps=10 --clips=… <bodies>`; the same tool
on the man's own toon-p3 for comparison). "Upper arm IN" is a baseline every body has.

| Clip | Man (p3) | w1 | w2 | w3 |
|------|---------|----|----|----|
| idle / walk / talk / nod | 1.7 / 2.5 / 2.6 / 2.0 cm | 1.6 / 2.1 / 1.8 / 1.6 | 1.9 / 2.4 / 2.6 / 2.0 | 0.8 / 1.4 / 1.2 / 0.8 |
| sit_down / handshake / wave | 1.7 / 4.9 / 1.0 | 1.3 / 5.7 / 0.8 | 1.7 / 5.8 / 1.3 | 1.0 / 1.6 / 0.8 |
| forearm or hand into the body | clear in every clip | clear in every clip | hug: 1.3 cm, 10% of frames | hug: 2.4 cm, 3% of frames |

(The hug's upper arm goes 7 to 10 cm in on every body, the men's too: the clip itself.)

After the rebuild (3 Dec 2026, same tool, 10 fps), forearm or hand into the body:

| Clip | w1 | w2 | w3 |
|------|----|----|----|
| idle, walk, talk, nod, wave, handshake | clear | clear | clear |
| sit_down | clear | 1.8 cm, 19% of frames (was clear) | clear |
| hug | 1.6 cm, 20% (was clear) | clear (was 1.3 cm, 10%) | 8.4 cm, 10% (was 2.4 cm, 3%) |

With a bust (2.2 cm) the w1 hug was 9 cm in 60% of frames, so the bust is 0. A real bust needs the hug and
handshake clips retargeted for her (arms further out), not done.

After v2 (3 Dec 2026), with the game's live clearance (`arm_clearance.mts --live`: `clearArmsLive` on her
own body after each pose, as `lib/star/people/women3d.ts` does): idle clear / 0.7 / clear cm, walk 0.8 /
0.8 / 1.7, sit_idle 2.8 / 7.6 / 1.8, hug 6.9 / 11.5 / 4.6 (w1 / w2 / w3). Full table:
`docs/plans/WOMEN_REBUILD.md`, "v2: made like the men".

**Arm fix (3 Dec 2026).** Each own body (w1, w2, w3, k1, k2) now has its own arm turns per clip, baked once
at build time into `lib/star/people/armFixData.json` and laid on the clip when it loads
(`lib/star/people/armFix.ts`; nothing pushes the arms each frame for this). Bake:
`npx tsx tools/motionref/arm_clearance.mts <body.glb> --clips=<list> --bakefps=20 --bake=<out.json>`
(with `--clips`, it merges into the file). Check with `--live`; `--nofix` measures the clip without it.
`?armfix=0` on `/star-people-women-dev?shot=pose` shows the before picture. A clip whose fix measured worse
is left out of the file. Numbers: `docs/plans/WOMEN_REBUILD.md`, "Arm fix and kids".

## Credits

v2 bodies: invented women drawn by Higgsfield (gpt_image_2_5) and made 3D by Meshy v7 through Higgsfield, on the team's own skeleton; MakeHuman (CC0) only for the fit's reference. C (before v2): no outside assets, the team's own Style A body re-shaped; the hair is modelled by code
here and in `tools/hair3d`; the clothes are the clothes system's (`lib/star/style3d/toon/clothes`).
