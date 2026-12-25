# Mind the Window: how the garden is made

The game is `components/toss` (screens and picture) and `lib/toss` (ball, rules, levels). Everything here builds what it loads.

## Add a level
1. Add one object to `lib/toss/levels/garden.ts`: camera, ball spot, toys, target, three stars. Toys: barrel, bucket, bin, goal, tyre, gnome, trampoline, washing, mower.
2. `npx tsx tools/toss/robot.mts g13 --n 3000 --write` : proves all three stars and saves a winning kick for each in `wins.json`.
3. `npx tsx tests/toss/stars.mts`, and look at it: `?level=13`.
Nothing is baked again: toys are lit live to match the garden.

## Rebuild the garden, or make the next world
Needs Python 3.13 with `bpy==5.3.1`, `numpy`, `pillow`; and `esbuild`, `sharp`, `@gltf-transform/*`, `meshoptimizer` in a folder outside the repo. PACKS = one folder per Poly Haven download (`tex_…`, `model_…`, `hdri_…`; the list is in `public/mind-the-window/LICENSE.txt`). WORK = a scratch folder. Run from a folder with no downloads in it.

| Step | What it does |
|---|---|
| `python textures.py PACKS WORK` | grades the photographs, packs props and leaves into two sheets |
| `python sky.py PACKS WORK` | the sky picture |
| `python garden.py PACKS WORK look g03 32` | a quick Blender picture from a level's camera |
| `python garden.py PACKS WORK bake .45` | builds the set and bakes its light (about 7 minutes on 2 cores) |
| `python garden.py PACKS WORK write` | same light, new colours; stops if the shape changed |
| `python toys.py PACKS WORK 1` | the moving things |
| `node pack.mjs WORK --tools=DIR` | shrinks everything into `public/mind-the-window` and `lib/toss/sets` |
| `python sounds.py OUT` | every sound, from numbers |

`THREADS` sets how many cores Blender takes (2 unless told). A new world is a new `garden.py` using the same `kit.py` and `bake.py`, a file in `lib/toss/sets`, and a level file. `components/toss/scene/stage.ts` still loads the garden by name: give it a set name first.

## Look and check
- `node tools/toss/page.mjs --tools=DIR --out=OUT --serve=3111` : the game on a plain page, no Next.js.
- `node tools/toss/page.mjs --tools=DIR --out=OUT --folder` : everything in one folder with relative addresses, to put on any page.
- `npx tsx tools/toss/drive.mts --url=http://localhost:3111/` : plays all 12 levels with a thumb and checks all 36 stars.
- Address extras: `?level=5`, `?flick`, `?gov=0` (picture quality stays put), `?film` (time moves only by `__frameStep`).
