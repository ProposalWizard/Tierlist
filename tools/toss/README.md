# Mind the Window: how it is made

The game is `components/toss` (screens and picture) and `lib/toss` (ball, rules, levels). Everything here builds what it loads.

## Add a level
1. Add one object to `lib/toss/levels/garden.ts`: camera, ball spot, toys, target, three stars. Toys: barrel, bucket, bin, goal, tyre, gnome, trampoline, washing, mower.
2. `npx tsx tools/toss/robot.mts g13 --n 3000 --write` : proves all three stars and saves a winning kick for each in `wins.json`.
3. `npx tsx tests/toss/stars.mts`, and look at it: `?level=13`.
Nothing is baked again: toys are lit live to match the garden.
4. **The scale steadily increases** (Harry, 31 Dec 2026). `npx tsx tools/toss/scale.mts` prints how far and how high every kick goes; put the level where its size belongs, and `npx tsx tests/toss/scale.mts` checks the order. Stars and hidden things belong to a level's id, so moving one never loses them.

5. **All three stars must be winnable in one go** (Harry, 31 Dec 2026): hit it, a good extra, the perfect version of the same shot. They can still be won on different tries. The robot saves the one kick (or run) that wins all three as the 4th entry in `wins.json`; `tests/toss/stars.mts` checks it, and how steady a thumb it needs. `npx tsx tools/toss/tune.mts p02 hopper 0:0 0:-1` helps to find where a toy should stand.
6. Look at the camera with numbers first: `npx tsx tools/toss/views.mts p03` (can you take every kick from where you stand?) and `npx tsx tools/toss/camera.mts p03` (is the ball in the picture, not hidden, sharp, no whip-turns, no long waits, from many landing spots?). Then look at it with your eyes.

## The last level of a world, its lock, and the way on
- The last level is marked `finale: true`: one huge trick shot. It may leap in size; the others climb smoothly.
- It opens with enough stars from its own world: `lock` in `worlds.ts`. No amounts are ever shown, only a bar. `?lock=0.62` shows the lock on a test page. Pages open every level only when they set `__TOSS_EVERY`.
- Landing it opens the next world and flies straight there (`lib/toss/joins.ts` says how each join goes; `components/toss/trek.ts` flies it; `ahead.ts` fetches the next world early). If the files never come it ends on the map. The ball must land on the next world's first `ball`: `tests/toss/joins.mts`.
- Film a join: `npx tsx tools/toss/joins.mts --url=… --out=… g14` (`--slow`, `--fail`, `--skip`, `--calm`).

## Longer levels
**The one control is pull back and let go.** No picking where to strike the ball, no power reading (Harry, 30 Dec 2026). A level may give its kicks a curl of their own with `bend` (Banana); the dots show it.

**A second kick is always taken from where the ball really stopped** (`legs.ts` `legFrom`), never from a set spot. `ball` in `then` is only where the camera was planned from; `free: true` lets the ball stop anywhere, and the camera and reach are worked out from there. Check it with `npx tsx tools/toss/landings.mts s10 --v`: every landing should have a way to win.

A level can be 1 or 2 kicks. The first is the level itself; the second goes in `then: [...]`: roughly where the ball sits next, the camera, the target, and any toys that are new or stand differently (same `id` = instead of the old one). The camera flies there with the ball (`secs`, and `via` for places it passes). A miss starts again from the last kick, not from the beginning. A star says which kick it is won on with `at` (0 = the first; left out = the last).
- `on: "bus"` : the ball and the camera ride that toy until the kick. The toy's body needs a `deck` (a frame that moves), and the kick adds the deck's speed.
- Each kick is worked out as a small level of its own (`lib/toss/legs.ts`) that always starts the same way. The robot calls them `s03`, `s03.2`, `s03.3`, proves each one, then plays the whole run.
- One thing setting off the next: a body hears everything that happens (`hear(e, sim)`) and can say something back with `sim.tell({ e: "does", toy, what, ... })`. A star asks for it with `{ does: "car", what: "alarm" }`. Never use chance or the clock on the wall in a body: the same kick must always end the same way.

## Make a new world
Work only in your own files. The two tables take one line each.

| File | What it holds |
|---|---|
| `lib/toss/sets/<world>.json` | places and sizes, read by both Blender and the ball |
| `lib/toss/sets/<world>.ts` | a `SetRules` (see `sets/rules.ts`): the ground, `parts()` for everything solid, `posts` to bend round, `toys` only this world has, `always` for set pieces that do something |
| `lib/toss/toys/<toy>.ts` | one toy: its `declare module "../types" { interface ToyKinds { … } }` and its body |
| `lib/toss/levels/<world>.ts` | the levels, then put them in `lib/toss/worlds.ts` |
| `lib/toss/sets/<world>.light.json` | written by the bake |
| `components/toss/worlds/<world>/index.tsx` | a `WorldArt` (see `worlds/art.ts`): files to fetch, light, materials, `views` for your toys, star icons, sound bed, map picture and its stops, and `extra` for things that live (grass, rain) |
| `components/toss/worlds/<world>/light.ts` | three small shader functions: `sunAt`, `dapple`, `softGround`. With a high sun or none, `sunAt` can be `return 1.;` and live toy shadows do the rest |
| `tools/toss/<world>.py` | builds it from `kit.py`, bakes with `bake.py` |
| `public/mind-the-window/<world>/` | what the phone fetches, about 6 MB at most, plus `map.webp` (a 780x1688 still of the map view, without the ball) |

Then add one line to `lib/toss/sets/index.ts` and one to `components/toss/worlds/index.ts`. Nothing else in the game names a world: the stage, camera, stars, sounds, map, robot and driver pick it up from the level's `set`. The world's files are fetched when it is opened and let go when you leave.

- Every view says how big it is (`size`, balls that hold it, for the live shadow), its dark foot (`foot`) and what it stands on (`stand`). A body that moves by itself sets `clock = true`.
- A material is `kind@zone` in the Blender file. `still(kind, zone)` turns it into a shader. `surface()` with a line in `looks` is enough for most.
- Shared toys (`barrel`, `bucket`, `bin`, `goal`, …) come from `toys.glb`: list it in `files.shapes` before your own file, and keep `tex/props_*`, `tex/wash_*` and `tex/ball_*` in `pics` for them.
- First look: put the levels in with cameras, run `python <world>.py PACKS WORK look <level>` and judge the picture before any baking.
- Extras a level can use: `then` (more kicks, each with its own camera), `ride` (the camera goes along with the ball), `leaves` (the world's last kick: after the target the ball flies on along `path` and the camera follows), `opens` (a camera flight in, first visit only), `reveals` (the camera pulls back to show what you did before the stars), `held: true` (unfinished: kept out of the game, tools see it with `TOSS_ALL=1`).
- Extras a world can use: `voice` (a sound for each thing a toy `does`), a view's `noise()` (a loop that follows the toy, such as an engine), `spill` (light falling from a window on to what is near).
- `npx tsx tests/toss/worlds.mts` finds a star without an icon, a file that is missing and a level nobody can draw.

## Rebuild the garden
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

`THREADS` sets how many cores Blender takes (2 unless told).

## The daily gift, the balls and the helps

- `lib/toss/gifts.ts` is the seven days and the ten balls. `npx tsx tests/toss/gifts.mts` fails if any day is not better than the one before.
- A ball's look is one branch in `components/toss/scene/ballLook.ts`; its picture comes from `node tools/toss/shelf.mjs --balls`.
- `npx tsx tools/toss/magnet.mts` measures how much the magnet helps a rough kick.
- `?skip=1` on the page jumps ahead one day each time it is loaded.

## Look and check
- `node tools/toss/page.mjs --tools=DIR --out=OUT --serve=3111` : the game on a plain page, no Next.js.
- `npx tsx tools/toss/cold.mts --url=…` : opens every level straight from another world's map with the game running by itself, and fails on any page error (the thumb test asks for each frame, so it cannot see faults while a world loads).
- `node tools/toss/page.mjs --tools=DIR --out=OUT --folder` : everything in one folder with relative addresses, to put on any page. On these pages every level is open (`__TOSS_EVERY`), so any of them can be tried; the site and the app keep their locks. The 3D files travel as text (`x.glb.txt`), because Claude pages hand a .glb out as a download.
- `npx tsx tools/toss/drive.mts --url=http://localhost:3111/` : plays every level with a thumb and checks every star (`--levels=street` for one world).
- Address extras: `?level=5`, `?flick`, `?gov=0` (picture quality stays put), `?film` (time moves only by `__frameStep`).

## The School Playground's own scripts
Run in this order; PACKS is the shared folder of free packs, OWN the ones only this world uses, WORK any scratch folder.
1. `playground_tex.py PACKS OWN WORK` : surface photos, painted lines, puddles, sky. `playground_art.py WORK` : the children's paintings.
2. `playground.py OWN WORK bake 0.5` : builds the school and bakes its light (about 20 minutes on two cores). `playground.py OWN WORK look p01` : a quick picture first.
3. `playground_toys.py WORK` : the toys.
4. `playground_pack.mjs WORK --tools=...` : squeezes it all into `public/mind-the-window/playground/`. `--only=tex,light,shape` for a part.
5. `playground_sounds.py OUT` : its morning and its toys' sounds.

The Stadium (same shape, all from `stadium.py`; one row of people or seats is one strip of triangles, drawn by `worlds/stadium/surfaces.ts`):

1. `stadium_tex.py PACKS WORK` : the grass, and the eight words for the boards, screen and seats.
2. `stadium.py PACKS WORK bake 1` : the ground and its evening light (about 6 minutes). `stadium.py PACKS WORK look t05` : a quick picture first.
3. `stadium_toys.py PACKS WORK` : goal, wall, bins, cages, dugout, drum, camera.
4. `pack.mjs` with the work folder, then `sounds_stadium.py OUT`.
5. After new cameras: `map.webp` is a 780x1688 picture of the map view with every word hidden.

## Home for Tea (the run home, s13)
The one level that is a run and not a kick. Where things stand: `lib/toss/dash/course.ts`. What happens: `lib/toss/dash/race.ts`. What you see and the thumb: `components/toss/dash/`.
- `npx tsx tools/toss/dash.mts` : runs it with five made-up thumbs and prints how each race went (`-v` for the whole story).
- `npx tsx tests/toss/dash.mts` : same race every time, all three stars in one go, never stuck.
- `tools/toss/kids_clips.mjs` cuts the children's moves, `tools/toss/street_cat.py` makes the cat (Blender).

The Dam (same shape; water, trees, spray, gates and the gold marks over a target are code, in `worlds/dam/`):

1. `dam_sky.py PACKS WORK`, `dam_tex.py PACKS WORK` : the snow mountains all round and the morning sky; the rock.
2. `dam.py PACKS WORK bake` : the valley, the wall and the light (about 9 minutes). `write` instead keeps the light and only changes colours. `look` is a quick picture.
3. `dam_toys.py PACKS WORK`, `pack.mjs` with the work folder and `--world=dam`, `sounds_dam.py OUT`.
4. The land is a formula, written twice: `lib/toss/sets/damland.ts` (the ball) and `land()` in `dam.py` (the picture). Change both.
5. `map.webp` as above, and `map-wide.webp`: the same view at 2560x1440 for a computer.

## The ring on the Moon and the doors above the clouds

`lib/toss/portal.ts` has both. They are levels to the ball but not to the player (`place: "gate" | "hall"`): no number, no stars. Winning the Moon's last level goes to the ring (`game.gate()`); the ball through it goes to the doors (`game.hall()`), and from then on the map's back arrow leads there (`save.hall`).
- The rocks, doors and rules all come from `lib/toss/sets/hall.plan.ts`. There is no model file: `components/toss/worlds/hall/` builds it in code.
- A new world: give its door `open: true` in the plan and say in `through()` (game.ts) where it leads. Then the veil lets the ball in.
- Moved a door? `npx tsx tools/toss/doors.mts` prints the kick for each (`WAYS` in portal.ts) and `npx tsx tests/toss/portal.mts` checks them.
- Look at them: `?gate` and `?hall` on a page where every level is open.
- The garden in World 1's door is `public/mind-the-window/hall/garden.webp`, a picture of the game's own garden without the ball.
