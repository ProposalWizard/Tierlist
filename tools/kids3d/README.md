# Kids v2: a boy and a teen lad (3 Dec 2026)

Two young bodies, made the same way as the women v2 (`tools/women3d/v2`), in the men's art style, on the
same 54-joint skeleton, so every clip plays on them:

| id | who | real height | in game |
|----|-----|-------------|---------|
| k1 | Boy, about 11 to 13 | about 1.50 m | 1.525 m |
| k2 | Teen lad, about 16 | about 1.72 m | 1.749 m |

The girl is the women's `w3` (1.51 m). Sizes never change after this (RUL-3D-006).

## How they were made

1. A concept picture each (Higgsfield `gpt_image_2_5`, the men's toon bodies as the style reference): `k1/concept.png`,
   `k2/concept.png`. Invented kids: no real likeness, no brands, a plain red tee.
2. Picture to 3D (Higgsfield `meshy_v7_image_to_3d`, triangles, 14,000, symmetric, textured, A-pose): `k1/gen.glb`, `k2/gen.glb`.
3. `build_bodies.sh`: `tools/modeltest/fit.py` puts the men's skeleton in it (`FIT_MID=1 FIT_UPLEG_LINE=1`; logs
   `k1/fit.log`, `k2/fit.log`), `scripts/people3d/build_toon_bodies.py` scales it to its height, then
   `tools/women3d/v2/finish.mjs` (no web under the arms, the shorts slimmed, a `kid` tag in the file) and
   `scripts/perf3d/shrink-models.mjs` → `public/star/kids3d/toon-k1.glb`, `toon-k2.glb`.
4. `build.sh` (`SKIP_BODIES=1` to keep the bodies): each body's head is dumped (`tools/hair3d/dump_head.mjs`) and 8 hairstyles are
   built on its own scalp (`KIDS=1 blender -b --python tools/women3d/build_hair_women.py`: crew, curly top, afro, twists, high top,
   slick back, short locs, braids) → `public/star/kids3d/hair/hair-k{1,2}-<style>.glb`. Every style reports crossing 0.

Credits spent on Higgsfield: the account went from 620.10 to 557.35 during the round (62.75 of the 150 cap; concepts 0.25 each, a Meshy run 38).

Credits: invented kids drawn by Higgsfield (gpt_image_2_5) and made 3D by Meshy v7 through Higgsfield. No real likeness, no brands. Hair is modelled by code (`tools/women3d/build_hair_women.py`).

## After a rebuild

- Face: `node scripts/bench3d/faces.mjs --base=<dev server> --files=/star/kids3d/toon-k1.glb,/star/kids3d/toon-k2.glb`
  → `lib/star/people/kidsLandmarks.ts` (look at the marked pictures).
- Fit table: `npx tsx scripts/fit3d/measure-bodies.mts public/star/kids3d/toon-k1.glb public/star/kids3d/toon-k2.glb`,
  then `npx tsx tests/star/accessoryFit.mts` (k1, k2 are bench heads in `scripts/fit3d/benchPeople.ts`).
- Arms: bake their own arm fix (`lib/star/people/armFix.ts`):
  `npx tsx tools/motionref/arm_clearance.mts public/star/kids3d/toon-k1.glb --clips=<the people clips> --bake=lib/star/people/armFixData.json`,
  then check with `--live`.
- Size: the "kids" line in `lib/star/places/placeBudgets.json` (`node scripts/size-guard.mjs`).

## In the game

`lib/star/people/kids.ts`: `kidLook(id)` / `castKids(ids)` (a seeded mix: boy 4, teen 3, girl 3), built by
`lib/star/people/women3d.ts` `makeOwnBody3d` (the women's own-body path). Cast in the street moments (`kids` per moment,
`lib/star/drive3d/streetMoments.ts`, the pool in `footScene.ts`), on the cage pitch (`storyPlaces/cast.ts`), and in any
cut scene by `look: { kid: true }` (`cutscene/casting.ts`). Stills: `/star-people-women-dev?shot=kids`, `?shot=kidfaces`,
`?shot=turn&body=k1`, `?shot=hair&body=k2`.
