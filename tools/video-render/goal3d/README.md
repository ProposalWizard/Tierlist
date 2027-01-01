# Who scored this goal? (3D)

Mikey, 1 Jan 2027: "could you copy and completely recreate this video? Like with the exact same graphics and everything." The reference was a 23 s TikTok: a real goal replayed in 3D with the scorer blacked out (white outline), clue banners, a freeze with 3-2-1, then the reveal and his celebration.

Everything here is our own: bodies `public/star/human3d/human.glb`, moves `public/star/anims3d/mocap.glb`, our own bowl, crowd, grass, ball and kits, our own sound (`public/sfx`). Nothing is taken from their video or its song. Boards say KNOWITBALL; no badges, makers' marks or sponsors. The men are generic: never make a real likeness.

| File | What it does |
|---|---|
| `goal_rashford.ts` | ONE goal: who stands and runs where, the ball, cuts, cameras, clue banners, the answer. **A new goal = a copy of this file** (and its import in `film.ts`) |
| `film.ts` | plays it: men, ball trail, cameras, banners, countdown, reveal. Any frame from `t` alone |
| `world.ts` / `look.ts` | stadium, crowd, grass, goals / kits, silhouette, ball |
| `sound.py` | our match sound, timed to the goal file |

Set up once: `mkdir -p .recordings/goal3d/env && cd .recordings/goal3d/env && npm i three@0.169 esbuild @fontsource/big-shoulders-display @fontsource/barlow-condensed`, copy `batch/ucl/brand.png` to `.recordings/goal3d/`, then `node serve.mjs &`.
Look: `node build.mjs film.ts ../../../.recordings/goal3d/film.js && node shots.cjs OUT.jpg 1,4,7.2 4` (stills), `node close.cjs OUT.jpg "time;camera;look at;lens;blacked out 0/1"`. Full film: `bash render.sh NAME` (about 5 minutes, three parts), then `python3 sound.py NAME.wav` and join.

Learned:
- Time is two clocks: video time and the move's own time (`world()`), so the replay can slow down and the freeze can hold.
- Legs keep time with the ground by distance run (`dist`), so feet do not slide. A kick is placed from its clip: `shot_r` meets the ball at 0.42 s, 1.06 m ahead of him.
- Cloth over a bent leg: the skin above the hem is painted in the shorts' colour (`paintKit`), not only tucked in.
- `celebrate_airplane` turns him round; the celebration is a run with the arms held out (`wings`).
- Check every clue from two sources. This goal: 18 Sep 2025, 58' and 67', 20 yards in off the bar, Tuchel there, on loan from Manchester United, his first Barcelona goals.
