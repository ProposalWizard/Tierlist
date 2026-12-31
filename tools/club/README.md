# The club builder's set
Everything you see in the club builder is made here by script; nothing is drawn by hand or bought.
- `kit.py` shapes and building parts. `ladder.py` every building at each of its 8 levels (canvas, tin, painted boards, brick and orange tile, tall brick and slate, white stone, glass, glass and gold). `things.py` the shared parts and clutter. `stadium.py` the ground, level by level. `life.py` trees and people. `lands.py` what stands beyond the fence in each kind of land (small packs, fetched only when shown; colours are in components/club/view/lands.ts).
- `build.py [pack ...]` makes `public/club/*.bin` + `set.json` (needs python with `bpy` and `numpy`). All of it takes about 40 seconds.
- `textures.py PACKS` makes the surfaces from Poly Haven folders named `tex_<name>` and `font_anton`.
- The picture itself is `components/club/view/`; what the game may ask of it is `lib/club/view-api.ts`.
