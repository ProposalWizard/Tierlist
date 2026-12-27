# The sculpted art of Mo and Barry (28 Dec 2026)

Every piece is modelled in code, photographed in Blender in soft sunlight, and used by the game as a small picture.

- `kit.py`: the tools. Leaves with veins and ruffles, stems, turned pots, planks, stones, crowns of leaves, grass, light, camera.
- `plot.py`: World 1, the kitchen garden. One function a layer: `far`, `mid`, `near` (backgrounds that repeat), `soil`, `trim`
  (turf), `cap` and `side` (ends of the ground), `lawn`, `cloud0-2`, blocks and pots (`thing`), plants (`plant`).
- `pack.py`: adds air, shade and clean edges, and writes `public/mb/art/plot/*.webp`. `-s` files are for weak phones.
- `sheet.py`: a test sheet of single things.

Needs Python with `bpy` (Blender 5.3), numpy, pillow and scipy (`pip install bpy numpy pillow scipy`).

    python plot.py mid out/mid.png 0.3     # a quick look
    python plot.py mid out/mid.png         # full size
    python pack.py out ../../../public/mb/art/plot

The game: `lib/mb/art.ts`. `PLACES` lists which places have pictures; one that is not there is drawn the old way. The cover
stays up until the pictures have arrived (`hung()`, asked by `View.ready`), so nothing pops in.

A new place: copy `plot.py`, make its layers, pack them into `public/mb/art/<theme>`, add it to `PLACES`.
Never copy another game's art. Style only.
