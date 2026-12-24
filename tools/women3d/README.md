# Women in 3D (job M, 28 Nov 2026)

The review found no woman's 3D body anywhere: mum, the canteen lady, the physio, partners, sisters,
reporters and the young fan could not appear in 3D. Harry, asked who builds it: "you".

## What is here

| File | What it does |
|------|--------------|
| `build_women.mjs` | Re-shapes the team's own Buzz & beard body (`public/star/people3d/toon-p3.glb`) into three women. Writes `public/star/women3d/toon-w1..w3.glb` and `lib/star/people/womenLandmarks.ts` |
| `build_hair_women.py` | Blender. Builds every woman's hairstyle on HER OWN scalp: the men's toon styles (it runs `tools/hair3d/build_hair.py` itself, unedited) plus four of hers |
| `build.sh` | Everything: bodies, pack, dump each head, all hair, pack. `tools/women3d/build.sh <scratch> <tools dir>` |
| `hair-w1.json` … | Triangles and clearance of the last hair build (0 crossing = no hair inside her head) |
| `shots.mjs` | Phone stills of `/star-people-women-dev` (390x844, x2) as WebP |

Tools dir: `npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp draco3dgltf`
in a scratch folder. Blender 4 with `python3-numpy`.

## The bodies

| Body | Who | Height in the game | Real height it stands for |
|------|-----|-----|-----|
| `w1` Woman | partner, sister, reporter, physio, most mums | 1.67 m | 1.65 m |
| `w2` Fuller, older | mums from 44 (some), the canteen, nans, neighbours | 1.63 m | 1.60 m |
| `w3` Girl | a young fan, 10 to 15 | 1.51 m | 1.48 m |

The toon men are 1.83 m for a real 1.80 m, so every woman is at the same scale (RUL-3D-006).

**Same skeleton, same clips.** 54 joints, same names, parents and rest turns as every Style A person. Each
joint moves with the skin, so a bone keeps its turn and every clip (walk, sit, talk, nod, hug, handshake,
the gym poses) means the same on her. The bind matrices are rebuilt from the moved joints and checked
against the source file's own rule before anything is written.

How she is shaped (numbers in `BODIES`): everything below the neck scaled to her height; the torso by
height (narrower shoulders and chest, a waist, hips kept full, a bust and a seat); arms and legs slimmer
across the bone; hands and feet a size smaller with the soles kept on the ground; a slimmer neck; the
head a touch smaller about the neck joint, with a narrower jaw, a shorter chin, a smaller nose and a
softer brow. The skull above the ears is untouched.

## The hair

12 styles on each body (36 files): bob, shoulder length, high ponytail, short set curls (hers), and
tied back, bun, shoulder locs, locs tied up, afro, braids, twists, curls (the men's styles, rebuilt on
her scalp). Bob and shoulder length are ONE hanging sheet (a cap, then a thick shell that falls straight,
held off the head, neck and shoulders, open at the face): strands read as locs at phone size. The
collision surface reaches down to her shoulders (`HEAD_CUT_BELOW`, 10 cm under her collar). Every build
prints `crossing 0`.

## Measured (28 Nov 2026)

Arms into the body (`npx tsx tools/motionref/arm_clearance.mts --fps=10 --clips=… <bodies>`; the same tool
on the man's own toon-p3 for comparison). "Upper arm IN" is a baseline every body has.

| Clip | Man (p3) | w1 | w2 | w3 |
|------|---------|----|----|----|
| idle / walk / talk / nod | 1.7 / 2.5 / 2.6 / 2.0 cm | 1.6 / 2.1 / 1.8 / 1.6 | 1.9 / 2.4 / 2.6 / 2.0 | 0.8 / 1.4 / 1.2 / 0.8 |
| sit_down / handshake / wave | 1.7 / 4.9 / 1.0 | 1.3 / 5.7 / 0.8 | 1.7 / 5.8 / 1.3 | 1.0 / 1.6 / 0.8 |
| forearm or hand into the body | clear in every clip | clear in every clip | hug: 1.3 cm, 10% of frames | hug: 2.4 cm, 3% of frames |

(The hug's upper arm goes 7 to 10 cm in on every body, the men's too: the clip itself.)

## Credits

No outside assets. The bodies are the team's own Style A body re-shaped; the hair is modelled by code
here and in `tools/hair3d`; the clothes are the clothes system's (`lib/star/style3d/toon/clothes`).
