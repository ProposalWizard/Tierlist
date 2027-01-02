# Game thumbnails

One Blender scene per game, rendered from our own 3D models (no AI pictures). Each makes two pictures in `public/home/thumbs/`:
`<id>.webp` (600 x 600, home tile, no words) and `<id>-wide.webp` (1280 x 720, with the title: share picture, admin card).

| Scene | Picture id | | Scene | Picture id |
|---|---|---|---|---|
| unsaveable.py | unsaveable | | fansfc.py | fansfc |
| window.py | mindthewindow | | stadium.py | stadiumroyale |
| readthegame.py | readthegame | | gaffers.py | gaffers |
| draft.py | draft | | mossbramble.py | mossbramble |
| ttt.py | ttt | | tenable.py | tenable |
| chess.py | footballchess | | lastmanon.py | lastmanon |
| cuprun.py | cuprun | | procareer.py | procareer |

    python make.py draft draft 48            # both shapes; the last word "square" or "wide" makes one
    python make.py draft draft 0             # only grade and save again
    python contact.py sheet.png draft ttt    # all of them side by side, and at the 110 px tile size

App icon of Mind the Window (the one in use): `python window.py icon RAW.png 1024 56`, then `python grade.py RAW.png OUT.png bloom=.3 hot=.92 sat=1.1 con=1.2`. Older tries: `python icon_window.py a|b|c OUT.png 1024 40`, then `python icon_sheet.py sheet.png REAL_ICONS_FOLDER a.png b.png c.png` shows them at 60 px among real store icons. Judge them there, never big.

Python needs bpy (Blender 5), numpy and Pillow. About 2 to 4 minutes a picture on 2 threads.

Set these first (folders are not in the repo):
- `PLAIN`: the game's GLB bodies unpacked with `node plain.mjs`
- `PACKS`: Poly Haven CC0 textures (brick, slate, tarmac)
- `FONTS`: TTF fonts (Anton, Titan One, Baloo 2); `NUMFONT`: the Anton file, for shirt numbers
- `OUT`: where the big originals go
- `DUMP`: folder with `gaffers.json` and `mo.json` (Mo and Barry), made by `node dump.mjs gaffers|moss FILE.json` (Leo's own characters, posed by the games' own code; `ESB` = a folder that has esbuild)
- `CHESS`: folder made once by `python chessmen.py FOLDER PLAIN WOOD` (the six men carved by `tools/footballchess/men.py`, kept at full detail; 1 minute). `ROOMPACKS`, `ROOMCARDS`: the PACKS and CARDS folders of `tools/footballchess/room.py`, which builds the room and the table
- `CARDS`: folder made once by `python cupcards.py FOLDER` (the players printed on Cup Run's cards; 3 minutes)
- `KEEP`: optional file where lastmanon.py keeps its posed crowd between drafts (delete it after changing them)
- `GARDEN`: the work folder of `tools/toss/garden.py`, which builds Mind the Window's house
- `MOB`: Football Raiders' six, posed once by `python mob.py FILE.blend`; it needs `CAST`, the folder with the six GLB models. Their ground is the game's own (`tools/royale/win.py`)

`man.py` poses people (reach, look, hands, face). `stage.py` has lights, goal, crowd, glass, words. `grade.py` is the final colour pass.
Rules: no real club kits, badges, players or trophies; hair right for each person; feet on the ground; look at every picture at 110 px.

Site cards show the whole wide picture at 173 x 97 px on a phone. `stage.py` `title()` keeps the words at least 5.5% from every edge (`fit`); look at every wide at 173 px before calling it done.
