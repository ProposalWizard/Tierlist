# Wet Tuesday: where the pictures come from

The only file made outside the code is the footballer, `public/wet-tuesday/men.bin` + `men.json` (2,244 points, 3,766 triangles, 24 moves).

- Body: our own `tools/blender-footballer/footballer.blend`. Moves: the motion-capture clips already in the game, `public/star/anims3d/mocap-ual.glb` (credits beside it).
- `men.py` joins them, thins the body, bakes shading and the moves into plain numbers. It needs Blender's Python (`bpy` 5) and an unpacked copy of the mocap file: `npx @gltf-transform/cli copy public/star/anims3d/mocap-ual.glb mocap-plain.glb`, then run `python tools/wet-tuesday/men.py` with the paths at the top of the script.
- `lib/wetTuesday/view/men.ts` reads the result. Kit, skin, hair, gloves and build are painted there.

Everything else you see (pitch, stands, coach, mud, rain, crowd) is drawn in code: `lib/wetTuesday/view/ground.ts` and `scene.ts`.

Checks: `npx tsx tests/wetTuesday/rules.mts` (same raid every time, no unbeatable ground) and `npx tsx tests/wetTuesday/lab.mts 60` (the balance tables).
Play it from a plain folder: `node tools/play-page/build.mjs wet-tuesday <folder>`.
