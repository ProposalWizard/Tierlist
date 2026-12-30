# Gaffers: how the art and sound are made

Gaffers (`/gaffers`, team only) is Leo's football card battler: own 3D rules in `lib/gaffers`,
never the match engine (RUL-3D-001); 21 stickers, 6 divisions, saved per browser; computer rivals
or a friend online by room code. All art, music and sound original and made by tools/gaffers.
Same genre as Clash Royale, nothing copied from it.

Playing a friend is `lib/gaffers/net`: both phones run the same match and swap only orders. Read the
top of `lockstep.ts` before you change `sim.ts`. Test: `npx tsx tests/gaffers/net.mts`, or two tabs on
a dev build with `/gaffers?wire=local&lag=80`.

Everything in `public/gaffers/` is made here. All of it is original to Knowitball: no
characters, art, music or names from any other game.

| Makes | Run | Needs |
|---|---|---|
| Footballers and props (`figures.bin/json`) | `python3 tools/gaffers/figures.py` then `node tools/gaffers/pack.mjs` | numpy, scipy |
| Sticker pictures (`cards/*.webp`) | `node tools/gaffers/stickers.mjs [card]` (all 22 take about a minute) | Playwright |
| Sound effects (`sound/fx.mp3`, `fx.json`) | `python3 tools/gaffers/sfx.py` | numpy, scipy, ffmpeg |
| Music (`sound/m-*.mp3`) | `VSCO_DIR=<VSCO 2 CE folder> python3 tools/gaffers/music.py` | librosa, pyloudnorm, ffmpeg; the CC0 VSCO 2 CE recordings |

Fonts: Titan One and Baloo 2, Open Font Licence (`public/gaffers/fonts/LICENSE.txt`).
Rules and numbers: `lib/gaffers/cards.ts`, `sim.ts`, `bot.ts`, `save.ts`.
Tests: `npx tsx tests/gaffers/sim.mts`, `save.mts`. Balance table: `npx tsx tests/gaffers/lab.mts`.
