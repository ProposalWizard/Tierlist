# Football Chess: how the pieces, pictures and puzzles are made

`<tools>` is any folder whose `node_modules` has esbuild, sharp, meshoptimizer and @gltf-transform (they are not in the site).

| What | How |
|---|---|
| The six men and the ball | `python pieces.py men.json` (a Python with numpy; shapes are in `carve.py`), then `node pack.mjs men.json --tools=<tools>` writes `public/footballchess/men.glb` |
| Board, table and wood grain | `node board.mjs --tools=<tools> --wood=<fine_grained_wood colour picture>` |
| Puzzles | `esbuild find.mts --bundle --platform=node --format=esm --outfile=find.js`; `node find.js 1 300 two.txt`; `node find.js 2 900 three.txt three`; `node choose.mjs two.txt three.txt` writes `lib/footballchess/puzzles.ts` |
| The game on a page of its own | `node page.mjs --tools=<tools> --out=<folder> --serve=3171` |

Checks: `tsx tests/footballchess/rules.mts`, and with the page served `node tests/footballchess/play.mjs --part=school` (then `game`, `sizes`) and `node tests/footballchess/online.mjs --part=game` (then `refresh`, `find`). The rating: `tsx tests/footballchess/rated.mts`. The site's own page in two browsers, with a stand-in for the live line: `tests/footballchess/site.mts` (how to start it is at its top).

The rules are in `lib/footballchess/rules.ts` (no picture in it). A game is who began, which line-up, and a list of numbers, so playing a friend online only needs those sent. If a rule or a line-up changes, play thousands of games again at weak and strong settings, with each side beginning half the time.
