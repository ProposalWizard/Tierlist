# The club builder's set
The game these were made for is gone (Football Raiders took its place, `tools/royale/`). The models stay because `tools/thumbnails` still uses them; the folders named below that are in `components/club`, `lib/club` and `public/club` no longer exist.
Everything you see in the club builder is made here by script; nothing is drawn by hand or bought.
The look (31 Dec 2026): the club stands on a green baize mat on a workbench, and every building is a real object somebody put down there: an alarm clock for the turnstiles, a croissant for the pie stand, wellies for the changing rooms. The menus are matchday paper: tickets, stickers, a scoreboard.
- `kit.py` shapes and building parts. `ladder.py` every building at each of its 8 levels (canvas, tin, painted boards, brick and orange tile, tall brick and slate, white stone, glass, glass and gold). `things.py` the shared parts and clutter. `stadium.py` the ground, level by level. `life.py` trees and people. `lands.py` what stands beyond the fence in each kind of land (small packs, fetched only when shown; colours are in components/club/view/lands.ts).
- `objects.py FOLDER` makes the real objects small enough for a phone, from Poly Haven models (names at its top): `objects.npz` here, `things.webp` and `things-bump.webp` in public/club. About 45 seconds; only needed when an object is added.
- `bench.py` every building at each of its 8 levels, made from those objects, and the clutter round the mat. An object is stood in a building with `m.thing(name, x, y, z, size)`; each is its own small pack (`thing-*.bin`), fetched once and shared.
- `pictures.mjs --at=<address>` takes the 126 menu pictures again. Run it after any change to a building.
- `build.py [pack ...]` makes `public/club/*.bin` + `set.json` (needs python with `bpy` and `numpy`). All of it takes about 20 seconds; `level*` works as a name.
- `textures.py PACKS` makes the surfaces from Poly Haven folders named `tex_<name>` and `font_anton`.
- The picture itself is `components/club/view/`; what the game may ask of it is `lib/club/view-api.ts`.
- Land: `LANDS` in `lib/club/data.ts` (name, width, price, stadium it needs). 64 squares each way at most (`LAND` in view-api.ts). Rival grounds are drawn on a sheet 44 wide and laid in the middle.

## The away day (31 Dec 2026)
`node tools/club/awayday-page.mjs --tools=<folder with esbuild> --out=<folder> --serve=3131` builds the
separate test: get your five into a rival ground, then play the match with whoever made it. Rules in
`lib/club/awayday/` (the ground is plain data in `ground.ts`; same thumb, same day), picture in
`components/club/awayday/`, test `npx tsx tests/club/awayday.mts` (also prints the win rates).
`?test` on the page puts `day` on the window for check scripts. It reads and writes no club save.
