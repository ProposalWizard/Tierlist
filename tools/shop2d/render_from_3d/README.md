# Showroom stills from the 3D shop's models

Harry, 12 Oct 2026: the 2D shop's pictures were "a really bad version" of the
3D shop's models. These tools render the 3D shop's own generated GLBs
(`public/star/shop3d/items/*-hf.glb`) as the showroom's big stills, in one
studio look: soft key light, a cool rim from behind, a faint floor shadow, a
see-through background, 1440×1080, one camera angle per kind.

Output: `public/star/shop2d/items3d/`. The shop picks them by
`shopPic3d()` in `lib/star/shopPicsLook.ts` (Settings → Look → "Shop
pictures: New | Old"; Old = the Blender drawings in `shop2d/items/`).

- Cars, the motorbike: the model repainted on the old level ladder (L1 worn,
  L2 blue, L3 red, L4 black, L5 gold) by a paint-swap shader in `index.html`
  (texels near the model's own paint colour take the level's colour).
- SUV (black paint) and jet (white): the shader cannot pick the paint out, so
  all five levels are the same picture.
- Homes, watches, jewellery, boots: one picture for all five levels, as the 3D
  shop shows them (boots tinted in their family colour, like the 3D shop).

Run from the repo root (software GL is fine, about 1 s a picture):

```
node tools/shop2d/render_from_3d/server.mjs &          # serves on :8765
node tools/shop2d/render_from_3d/render.mjs tools/shop2d/render_from_3d/jobs.json /tmp/out
python3 tools/shop2d/render_from_3d/pack.py /tmp/out public/star/shop2d/items3d
```

`jobs.json`: one entry per picture (`url`, camera `yaw`/`elev`, `turn`,
`paint` swap, `tint`). Names ending `-ALL` become one file for every level.

## One of each (25 Dec 2026): the 33 things in today's shop

The shop sells one of each thing now (`lib/star/shopDefaults.ts` `ONE_OF_EACH`), so one set of pictures does for the
flat shop, the 3D shop's cards, the phone and the career-over screen: `public/star/shop2d/one/<thing>.webp`, and the
seven boots as `boot-<name>.webp` (`onePic()` and `bootPic()` in `lib/star/shopPicsLook.ts`).

- 22 things use the 3D shop's own models. The other eleven had no model, so `made.js` builds them from shapes: phone,
  headphones, speakers, console, tablet, TV, gaming PC, suit, painting, cap and sunglasses. `one.json` lists all 33
  with their camera.
- The screens and the painting are our own pictures (`tex/`): the phone's home screen from the game, a frame of the
  Long Slide celebration on the TV, a frame of the Big Landing turned into an oil painting (`painting-bump.jpg` is its
  brush strokes). To redo one: film the celebration (`/star-celebrations-dev`), crop it, save it under the same name.
- `pack_one.py` cuts the empty edges off, draws the watch face on the smartwatch, and copies the boots in.

```
node tools/shop2d/render_from_3d/server.mjs &
node tools/shop2d/render_from_3d/render.mjs tools/shop2d/render_from_3d/one.json /tmp/out
python3 tools/shop2d/render_from_3d/pack_one.py /tmp/out public/star/shop2d/one
```

Things you buy also stand in your house, built to look like these pictures: `lib/star/home3d/boughtThings.ts`
(its painting is `public/star/home3d/painting.webp`, the same picture at 384 × 512).
Test: `tests/star/oneOfEach.mts`. What a career's money buys: `npx tsx scripts/soak/shopPace.mts <robot career json>`.
