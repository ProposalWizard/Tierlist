# The Hall of Fame's pictures (card E5)

Everything in `public/star/hall/` is made here, in Blender 4 (Cycles, on the processor), from shapes written in code. No bought models, no picture generator.

| Script | Makes |
|---|---|
| `trophies.py` | our own trophies, each alone on nothing: the Golden Ball of the awards night (`lib/star/ballonDor3d.ts`), cups, jug, globe, boot, star, plaque |
| `museum.py` | look A: the still pictures (`still`), the painted-on light for the live 3D (`bake`) and its shape (`bay.glb`) |
| `wall.py` | look B: the big and small framed pieces of wall, plain bricks, the lit wall, and the shirt (real cloth, white, with a second picture saying which part is sleeve, collar and cuff) |
| `cards.py` | look C: the card's front, back and blank, and the cabinet and desk behind it |

    export HALL_BOOT=<public/star/home3d or shop boot, unpacked .glb>  HALL_OIDN=<folder with the pyoidn wheel>   # the denoiser runs in its own python (denoise.py)
    blender -b -noaudio --python tools/hall/museum.py -- <out> still        # add "draft" for a quick look
    python3 tools/hall/pack.py <out> public/star/hall                       # sizes and webp
    node tools/hall/pack-bay.mjs <folder with @gltf-transform> <out>/bay.glb public/star/hall/museum-bay.glb
    node scripts/perf3d/asset-versions.mjs

Where he stands and where the trophies go in both the still and the 3D: `lib/star/hall/museum.ts`. Change a measurement there and in `museum.py` together.
