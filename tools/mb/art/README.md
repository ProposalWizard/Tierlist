# The sculpted art of Mo and Barry (28 Dec 2026)

Every piece is modelled in code, photographed in Blender in soft sunlight, and used by the game as a small picture.

- `kit.py`: the tools. Leaves with veins and ruffles, stems, turned pots, planks, stones, crowns of leaves, grass, light, camera.
- `plot.py`: World 1, the kitchen garden. One function a layer: `far`, `mid`, `near` (backgrounds that repeat), `soil`, `trim`
  (turf), `cap` and `side` (ends of the ground), `lawn`, `cloud0-2`, blocks and pots (`thing`), plants (`plant`).
- `pack.py`: adds air, shade and clean edges, and writes `public/mb/art/plot/*.webp`. `-s` files are for weak phones.
- `clean.py` and `clean_plants.py` (29 Dec 2026): the garden the game uses now, after Mikey's pictures. `clean.py <out folder> [names]`
  paints ground, blocks, clouds and hills straight into the game's files, seconds each, no `pack.py`; `far` is cut from
  `garden-back.webp`. `clean_plants.py <out> <name>` makes the plants. `plot.py` is the older, leafy garden.
- `clean_worlds.py`, `clean_places.py`, `plants_worlds.py`: ground, backgrounds and plants of all the other places, in the same clean look.
- `places.py`: `roots` (underground) and `shed` (castles). Its `hearth` and `flue` are the old fireplace, replaced by `volcano.py`.
  `python places.py <place> <layer or thing> out.png [size]`; the things of each place are in `PROPS`.
- `sheet.py`: a test sheet of single things.

## Everything that moves

Sculpted in code as one skin (no joined-up shapes), with its colours, shade and gloss painted on, and saved as real 3D.

- `body.py`: the tools (soft joins, hair, faces, cloth, packing).
- `volcano.py`: the pictures of World 2, Ember Mountain (`hearth` = outside, `flue` = the crystal caves).
- `castle.py`: the stamps, the grindstone, the cage and the gang of Potting Shed Castle; `castle.py <out>/crown crown` makes Lord Pilfer's crown (its own file, `crown.bin`). `ember.py`: World 2's creatures and map plants.
- `heroes.py`, `foes.py`, `bosses.py`: Mo and Barry, the enemies, the bosses.
- `heroes2.py`: Pip (acorn) and Dilly (daffodil), about 13 seconds. They wear the same coats as Mo and Barry. Their small faces: `tools/mb/icons.mjs`.
- `things.py`: items, water drops, lamps, the bell, springs, lifts, swings, everything you touch.
- `crops.py`: the trees and plants of the map.
- `mapbits.py`: landmarks, plants and stones of the maps of worlds 3 to 8. `bosses2.py`: King Slush and Sir Sprinkle.
- `props.py`: levers, plugs, lids, great stones, the cart, the turtle, the coaster, the dragon and the great mouth.
- `gear.py`: slammers, rolling things, carts and swings of worlds 3 to 8 (`gear3` to `gear8`). `ride.py`: their rafts, crumbling
  ledges, gates and wheels (`ride3` to `ride8`). `friends.py`: the pads for two and the crown.

Each writes `public/mb/art/<name>.bin` and a packed `.gz.bin` (the one phones load). The game: `lib/mb/sculpt.ts`; add one to
`MADE` there whenever a file is made again, or returning players keep the old shapes.
The small pictures (`public/mb/items`) are photographs of these: `node tools/mb/icons.mjs`; the four
faces are then cut to the head, so they read at 20 pixels.
How smooth it runs, before and after: `node tools/mb/smooth.mjs` (nothing else running on the computer).

Needs Python with `bpy` (Blender 5.3), numpy, pillow and scipy (`pip install bpy numpy pillow scipy`).

    python plot.py mid out/mid.png 0.3     # a quick look
    python plot.py mid out/mid.png         # full size
    python pack.py out ../../../public/mb/art/plot

The game: `lib/mb/art.ts`. `PLACES` lists which places have pictures; one that is not there is drawn the old way. The cover
stays up until the pictures have arrived (`hung()`, asked by `View.ready`), so nothing pops in.

A new place: copy `plot.py`, make its layers, pack them into `public/mb/art/<theme>`, add it to `PLACES`.
Never copy another game's art. Style only.

## The 64 places (30 Dec 2026)

Every level has pictures of its own. `scenes.py` (with `pieces.py` and `world1.py` to `world8.py`) draws the three background layers,
`grounds.py` the ground and ledges (`ONLY=shelf` for ledges alone), `plants_set.py` the plants, `boxes.py` the blocks, and `finish.py` copies
them to `public/mb/art/<place>` and writes `lib/mb/strips.ts`. A layer that is there is skipped: empty its folder to draw it again.
Which level wears which place: `lib/mb/scenes.ts`. Raise `MADE` in `lib/mb/art.ts` afterwards. The 17 older themes stay for the old levels.
- Mo and Barry (30 Dec 2026): `NEAT=1 python heroes_d.py <public/mb/art>/heroes_d`, one body on a skeleton, measured off `sheets/mo-*.webp` (Mikey's pictures). Raise `MADE` in `lib/mb/sculpt.ts` after any change of shape.
- The clean look (30 Dec 2026; `?old` shows the one before): `places_c.py <public/mb/art> [names] [looks]` paints the 64 places from `places_list.py` (shapes in `shapes.py`); run any of the shape scripts with `NEAT=1` and a name ending in `_c` for the clean shapes (`NEAT=1 python foes.py <art>/foes_c`); `heroes_c.py` is the four heroes: each part is made round its own joint, and `limber` in `lib/mb/cast.ts` bends them. Colours: `tone(c)` only, one plain colour and one darker shade of it; bright hat and jacket, dark trousers and boots, white gloves.
