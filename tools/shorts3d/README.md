# The 3D shorts studio (Frame.io code 023)
Makes 9:16 animated shorts with our own cast from the game (`public/star/people3d`) and a block world. Harry, 25 Dec 2026: "make viral 3D shorts ... research a lot of Zack D videos and recreate some of the most viral football moments ... the Roblox style ... what ifs ... 100 to 200 to 300 videos". Everything runs in the cloud container and costs no credits (only the voice and sounds, a few hundred ElevenLabs characters each).

The list of 240 ideas: `list/ideas.txt`. Harry keeps or cuts them on the page made by `list/page.py` (artifact "240 shorts, keep or cut", slug `f3eece6b-878c-4cef-8e09-937c7c01b48b`; his picks are in its database, collection `picks`, ids like T7 = the 7th true story).

## Make one
1. Write `episodes/eNNN_name.json`: the lines (first word at 0.0 s, "he", never his name, ends on the consequence, 60 to 125 words), the facts with their sources, the caption, the two cover lines, the sounds.
2. `python3 voice.py episodes/eNNN_name.json` : one take of the narrator, with the time of every word.
3. Write `episodes/eNNN_name.py`: one `s_<shot>(d)` for each shot (build once, return `frame(t)`), `shots(T, word)` with the cut times, `cover()`. A new picture every 1.5 to 3 seconds, and the camera always moves.
4. `blender -b -P run.py -- <ep> dry=1` then `python3 prepaint.py /tmp/looks_<ep>.json` : paints the outfits.
5. Stills first: `blender -b -P run.py -- <ep> still=shot@.5,shot2@.9 scale=.45`. Look at every shot at two or three moments before drawing it all.
6. `./queue.sh <ep> <ep2>` in the background: draws (about 2 s a picture on 4 cores, whatever number of processes), adds captions, voice and sound, writes `023 - <title> - Short - v1 - 9x16.mp4`.
7. `blender -b -P run.py -- <ep> cover=1` then `python3 cover.py <ep>` : the cover (one look for the whole series).
8. Watch it (a contact sheet at one picture a second), then Frame.io `Short Form/Bank/3D Shorts` with the cover and caption in the comments.

| File | What it does |
|---|---|
| `setup.sh` | once per container: Blender, the plain copies of our cast, every move sampled to `clips.npz` |
| `dress.py` + `faces.py` | paints any kit, name, number, hair, skin, suit, long trousers, gloves and expression onto a body |
| `prepaint.py` | paints many looks at once before Blender starts |
| `textures.py` | every painted surface: pitches, crowds, nets, balls, bricks, fog, moon dust, stars, Earth |
| `kib.py` | the studio inside Blender: `Man` (101 moves, `reach()` for hands, `on()` for hats and packs), camera, lights, fog, shapes |
| `sets.py` | places and props: old and modern grounds, goals, a net that gives, trails, arrows, the blue "explain it" room, the Moon and `Astro` suits |
| `blocks.py` | the block world: `Blok` people, stands full of `Fans`, houses, benches, school, party |
| `foley.py` | the sound shelf. Every sound has a source on screen (RUL-KIB-010) |
| `comp.py`, `cover.py`, `queue.sh` | captions + sound mix, covers, the overnight queue |

Lessons: fog cards must never cross a body (the bit in front of the card shows as a dark leaf). A cover needs its own pose, the whole face below the title (y 700+). `cover()` and `shots()` do not change a shot's fingerprint; any other helper does, and then every shot is drawn again.
Working files: `.recordings/shorts3d/` (never in git). Voices: ElevenLabs "Eric" (stories), "George" (block world). Real people are played by our cast (hair, skin, kit), never a realistic copy of a face.
