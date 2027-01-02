# Football Chess: how the pieces, pictures and puzzles are made

`<tools>` is any folder whose `node_modules` has esbuild, sharp, meshoptimizer and @gltf-transform (they are not in the site).

| What | How |
|---|---|
| The six men | Carved from our own footballers (`public/star/people3d/toon-p*.glb`, unpacked to plain GLB first) in Blender as a Python module: `python men.py <unpacked folder> <fine_grained_wood colour picture> <out> <name> look` for a quick picture, `bake` for the real one (about 6 minutes a man). Then `python men_pack.py <out> public/footballchess <six names>` writes `men/*.webp` and `node men_pack.mjs <out> --tools=<tools> <six names>` writes `men.glb` (the ball is kept from the file it replaces). Names: keeper stopper winger playmaker trickster striker. Colours of the two woods: `components/footballchess/wood.ts` |
| The ball | `python pieces.py men.json`, then `node pack.mjs men.json --tools=<tools>` (shapes in `carve.py`; this also writes the old men, so run the line above after it) |
| The eight opponents | `python guests.py <unpacked people> <out> <name> look` for a quick picture, `card` for the portrait only, `bake` for everything (about 3 minutes each). Names: ned, doreen, postman, clive, abara, twina, twinb, professor, walter (who they are: `guests_cast.py`). Then `python guests_pack.py <out> public/footballchess/who` and `node guests_pack.mjs <out> --tools=<tools> <names>`. How they move: `components/footballchess/guest.ts` |
| The room | `python room.py <Poly Haven folder> <portraits> <work> look`, then `table` (6 minutes) and `room` (10 to 15 minutes). `node guests_pack.mjs <work> --tools=<tools> table` packs the table; save `table.png` and `room.png` as webp, quality 80, in `public/footballchess`. Drawn by `components/footballchess/room.ts` |
| Board | `node board.mjs --tools=<tools>` |
| Puzzles | `esbuild find.mts --bundle --platform=node --format=esm --outfile=find.js`; `node find.js 1 300 two.txt`; `node find.js 2 900 three.txt three`; `node choose.mjs two.txt three.txt` writes `lib/footballchess/puzzles.ts` |
| The game on a page of its own | `node page.mjs --tools=<tools> --out=<folder> --serve=3171` |

Checks: `tsx tests/footballchess/rules.mts`, and with the page served `node tests/footballchess/play.mjs --part=school` (then `game`, `sizes`) and `node tests/footballchess/online.mjs --part=game` (then `refresh`, `find`). The rating: `tsx tests/footballchess/rated.mts`. The site's own page in two browsers, with a stand-in for the live line: `tests/footballchess/site.mts` (how to start it is at its top).

The rules are in `lib/footballchess/rules.ts` (no picture in it). A game is who began, which line-up, and a list of numbers, so playing a friend online only needs those sent. If a rule or a line-up changes, play thousands of games again at weak and strong settings, with each side beginning half the time.
