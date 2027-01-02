# Who scored this goal? (3D)

Mikey, 1 Jan 2027: "could you copy and completely recreate this video? Like with the exact same graphics and everything." The reference was a 23 s TikTok: a real goal replayed in 3D with the scorer blacked out (white outline), clue banners, a freeze with 3-2-1, then the reveal and his celebration.

Everything here is our own: bodies `public/star/human3d/human.glb`, moves `public/star/anims3d/mocap.glb`, our own bowl, crowd, grass, ball and kits, our own sound (`public/sfx`). Nothing is taken from their video or its song. Boards say KNOWITBALL; no badges, makers' marks or sponsors. The men are generic: never make a real likeness.

| File | What it does |
|---|---|
| `goal_rashford.ts` | ONE goal: who stands and runs where, the ball, cuts, cameras, clue banners, the answer. **A new goal = a copy of this file** (and its import in `film.ts`) |
| `film.ts` | plays it: men, ball trail, cameras, banners, countdown, reveal. Any frame from `t` alone |
| `world.ts` / `look.ts` | stadium, crowd, grass, goals / kits, silhouette, ball |
| `goal_mbappe.ts`, `locate_mbappe.py`, `capture_mbappe.py`, `cap_mbappe.json`, `capture.ts`, `track/` | a goal rebuilt from TV clips, see below |
| `sound.py` | our match sound, timed to the goal file |

Set up once: `mkdir -p .recordings/goal3d/env && cd .recordings/goal3d/env && npm i three@0.169 esbuild @fontsource/big-shoulders-display @fontsource/barlow-condensed`, copy `batch/ucl/brand.png` to `.recordings/goal3d/`, then `node serve.mjs &`.
Look: `node build.mjs film.ts ../../../.recordings/goal3d/film.js && node shots.cjs OUT.jpg 1,4,7.2 4` (stills), `node close.cjs OUT.jpg "time;camera;look at;lens;blacked out 0/1"`. Full film: `bash render.sh NAME` (about 5 minutes, three parts), then `python3 sound.py NAME.wav` and join.

Learned:
- Time is two clocks: video time and the move's own time (`world()`), so the replay can slow down and the freeze can hold.
- Legs keep time with the ground by distance run (`dist`), so feet do not slide. A kick is placed from its clip: `shot_r` meets the ball at 0.42 s, 1.06 m ahead of him.
- Cloth over a bent leg: the skin above the hem is painted in the shorts' colour (`paintKit`), not only tucked in.
- `celebrate_airplane` turns him round; the celebration is a run with the arms held out (`wings`).
- Check every clue from two sources. This goal: 18 Sep 2025, 58' and 67', 20 yards in off the bar, Tuchel there, on loan from Manchester United, his first Barcelona goals.

## A real goal from TV clips (Mikey, 1 Jan 2027)

"if I just give you a clip of a goal, then you should be able to recreate it ... so that we have a perfect recreation". First one: `goal_mbappe.ts` (second goal, 2022 World Cup final). Ask for two clips: the whole move from the TV angle, and a close replay (a third, high angle is a gift). The clips are for measuring only: nothing of theirs is shown, and the faces stay generic.

1. Get the clips: `scripts/screen-video/fetch.py` into `.recordings/<name>/` (git-ignored). Find the cuts and the time offset between angles (match the instant of the kick).
2. `track/grid.py`: stills with a pixel ruler. Read off the pitch-line corners and every man's feet at 5 or 6 moments per angle.
3. `locate_<goal>.py`: solves where each TV camera stood and how it was turned and zoomed (one spot per angle, so a few lines are enough), then drops the feet onto the grass: real positions in metres. Check: two angles at the same moment must agree (here within about half a metre). Same for the ball; the shot came out at about 124 km/h.
4. Joints: `track/track.py` (MediaPipe, free, in its own venv) shows what it can find, `track/big.py` enlarges the key frames so the joints can be marked by eye. The tracker alone is not good enough on a blurred, half-hidden player: it was the guide, the marks were made by hand.
5. `capture_<goal>.py`: one 3D skeleton that fits both angles, fixed bone lengths, no jumps -> `cap_<goal>.json`. Look at it with `track/stick.py` before anything else. Median miss here 4 to 5 cm, worst 30 cm (limbs hidden behind another man).
6. `capture.ts` plays it on our body (`cap` on the actor). The library clips do the rest of the move and all the other men; `run()` in the goal file turns measured spots into runs.
7. `GOAL=mbappe node build.mjs ...`, `GOAL=mbappe bash render.sh NAME FRAMES`, `python3 sound.py NAME.wav mbappe`.

Learned: the foot may only hinge at the ankle or the boot twists; keep his lowest point on the grass; both men of a one-two must be inside a tall narrow picture, so stand the camera off to one side; shorts and sock edges look ragged from under a metre or two, so keep cameras 5 m back.

## Version 2: the whole build-up, every man's real movement (Mikey, 1 Jan 2027)

"why it looks so different to the video I sent you originally ... that video showed a lot of the build up to the goal. You've kind of just got rid of the build up" and "yes, go ahead and build version 2 with the full build-up".

So, for every goal: **show the whole move at real speed** (from where the ball is won), low close camera at about 1.4 m following the ball, darker light, long grass, a fine crowd; then replay, net view, freeze, answer.

Order (POSE_DIR = `.recordings/pose`, git-ignored: `locb.json`, `b/*.npz`, MediaPipe in its own venv):
1. `locate_mbappe_build.py` solves the TV camera from the pitch lines; `track/cams.py` carries it to every frame.
2. `track/people.py`, once per man: his joints in every frame. 14 men could be read in this clip, even small ones; do not assume they are too small.
3. `move_mbappe.py POSE_DIR` turns them into moving skeletons (`move_mbappe.json`); `ball_mbappe.py POSE_DIR` the ball. They read each other, so run ball, move, ball, move.
4. `track/ruler.py VIDEO OUT.jpg COLS times x0,x1,y0,y1 zoom`: stills with a pixel ruler, for every check below.

Learned:
- **Check every touch against the clip, frame by frame**: which foot, which moment. Coman's pass was first put 0.2 s early and Rabiot's kick had no boot on the ball. The ball is measured well, a man is out by up to half a metre: `near()` brings him to the ball, `strike()` swings the right boot to it (`TOUCH`).
- Read feet slid at about 3 m/s while on the ground. `lock()` pins a standing foot and lets the hips and knee give.
- The tracker jumps to a neighbour when men cross: cut those spans and use a library run on the measured path.
- Men lean sideways when read from one camera: `upright()`.
- Move the camera only after the kick, or the kicker is out of frame.

## Version 3: what the original does better (Mikey, 1 Jan 2027)
Mikey cares about how players look, move and touch the ball. Length and brightness do not matter. Before calling one done, lay the original and ours out in the same small steps (8 to 10 a second) and compare each kick.
- **Joints:** three.js shares `boneInverses` between skeleton clones, so every man got the joints of the last one built. Copy the list right after `makeHuman` (film.ts). Skin weights must add up to 1 (flesh.ts).
- **Kit:** our own shorts, straight sleeve/sock/hem edges, fitted cuffs, an ironed shirt hem (shorts.ts), cloth smoothed every frame (flesh.ts).
- **Legs:** never stretch a leg to its full reach; `easy()` gives a soft limit and keeps the knee pointing one way.
- **Touches:** read every touch off the clip (`track/ruler.py`), list it in `TOUCH`, keep the body close (`CLOSE`) and on the right side of the ball (`SIDE`). If he knocks it ahead and chases it in the clip, leave that in.
- **After a fall:** check the lowest joint stays on the grass. The volley's marked joints floated 24 cm from w 4.9, so he now stays down.
- **Framing:** the scorer fills about a quarter to a third of the screen from his first touch. The replay camera follows him (`GOAL.follow`).
- **Scorer:** solid black, 3.4 px outline just under the bloom level, no coloured cuffs.
- **Background:** lens blur on far things only (`Dof` in film.ts), paler crowd, yellow-green grass with no shine.
- **Banners** go at the top whenever a kick happens low in the frame.
- Full render is 855 frames, about 7 minutes in three parts.

## Version 4: dribbling (Mikey, 1 Jan 2027)
Mikey: passing and shooting are good, the dribble looked weird. One TV angle cannot show a dribbler's legs well enough: both feet stayed within 10 cm of the grass, so he glided.
- **For any run with the ball, use recorded strides**, not the TV joints: `clips.cjs` saves the game's own motion-captured clips (`dribble_run`, `run`) as joints on that man, `dribble_mbappe.py` lays them along the measured route. Keep the TV joints for tackles, passes and shots.
- Stride length grows with speed; the foot that is down is pinned; he leans into bends. Check that boots lift to about 50 cm behind him.
- The ball follows the boots, not the clip: against the toe at each touch, quick off the foot, slowing, caught up. One touch a stride, and skip one where he knocks it ahead. Match the touch sounds in `sound.py`.
- Order: ball_mbappe.py, move_mbappe.py (twice), then dribble_mbappe.py last.
- **Scan every frame before sending** (compare each with its neighbours): one broken pixel turned a whole frame black through the bloom. `ok()` in film.ts now stops it.

## Rashford v Sunderland, 30 Dec 2026 (goal_rashford2): from two angles
Mikey, 1 Jan 2027: "this exact same style" as Mbappé version 4, from Maguire's pass. Steps, in order (SUN = .recordings/sun, clips from his TikTok links, only ever measured, never shown):
1. `track/solve.py VIDEO keys.json OUT.json t0 t1`: where the camera was and looked in every frame, from painted lines (keys_rashford2_back.json sharp angle behind the play, keys_rashford2_tv.json TV angle). Write each angle's time against one master clock.
2. `feet_rashford2.py SUN`: each man's feet at 36 moments, read off ruler stills (`track/ruler2.py`) -> metres.
3. `track/pose2.py`: his joints in every frame. It follows his shirt colour, so two men shoulder to shoulder don't swap. White numbers look like referee blue: blue never votes against a shirt.
4. `track/ball2.py` then `ball_rashford2.py SUN`: the ball. Height from both angles; between two touches it is one smooth curve; the shot is fitted to the picture (3 cm).
5. `PYTHONPATH=. python move_rashford2.py SUN`: bones, feet pinned, boots meet the ball. `turn()` opens the scorer's hips at the strike (a flat angle from behind crosses his legs). `stride.py` puts a recorded footballer's strides under every open run: without it he glides, every time. Shoulder fights, turns, passes and shots stay his own.
6. `cam_rashford2.py`: the chasing camera; it prints who gets too near the lens and when the ball leaves the picture. Fix those before drawing.
7. Stills beside the real clip, step-by-step sheets of every run, then `GOAL=rashford2 render.sh`, `sound.py OUT.wav rashford2`, scan every frame.
Only inferred: the scorer's run before w 10.3 (one TV frame has a United man 37 m out in the middle; joined to where he is first seen).

**Mikey's two corrections (1 Jan 2027), for every goal film:**
- **Start on a touch.** Open on the frame where the first man has the ball at his feet, not on the run before it. Here that is 0.7 s in. Cut it at the join: `trim=start_frame=21` on the picture and `-ss 0.7` on the sound, so every time in the code stays the same.
- **The reveal is the 3D man himself, and he must look just like the real player.** Silhouette, then the same model in the same pose turns into him, then his celebration run. Mikey: "I don't want an image to pop up. I want it exactly how it was before, where it reveals itself as Rashford ... I want the model to be upgraded so it looks like a realistic model". Never swap the model for a photo (tried once, rejected). Face, hair and the real kit he wore (crest, sponsor, sleeve badges, number, gloves, sock bands, boots) must all match.

## The lifelike star (`hero/`)
Free tools only. Order for a new player (photos of him in that kit go in `.recordings/goal3d/hero/work/im`, taken from match reports):
1. `lm.py` finds 478 face points on every photo and on our head; `h1.py`, `h2.py` fit all photos together and push the head into his shape; `h3.py`, `h4.py`, `h5.py` lay the photos' skin round it (`face.png`).
2. `scalp.py`, `parts.py`: braids raised on his own partings, collar, gloves, socks, boots, eyes. Another hairstyle needs a new hair step.
3. `node export_body.cjs` (bones at every moment), `garments.py` (shirt and shorts pattern), `cloth.py A` and `cloth.py B` (the cloth moves on his real run), `frames.py`, `paint.py` (the printed kit).
4. `node hero/cams.cjs` after EVERY camera change, then `hero/run.sh`: Blender 4.2 (official download in `.recordings/blender`; Ubuntu's own has no noise cleaner) draws him alone, about 15 s a picture. `GOAL.real` is the second he takes over from the plain man; before the reveal the film uses only his outline.
5. `finish2.sh LOG` draws the film with him in it and joins it to the unchanged start.
Look at: skin coming through the shirt, badges the right way round, his head clear of the title, the sole in the grass.

## Mainoo v Man City, FA Cup final 2024 (goal_mainoo): three angles, another player's looks
Mikey, 1 Jan 2027: "make the same video type ... for Mainoo here". Same order as Rashford, plus (MAI = .recordings/mai, clips only measured):
- **Three clips, one clock.** tv, hi and rep each get their own camera; write the time gap of each in `move_mainoo.py`. The high camera looks along the grass, so distance drifts: feet say where he is, the high camera only gives the movement.
- **A reading can be crumpled** (small man, legs hidden): `pose2.py` marks down short trunks and legs. Where nothing is readable, `stride.py` gives recorded strides on his measured feet (`MADE`: Garnacho, a boot on the ball at every touch). The keeper is built from what the clip shows (`keeper()`): on his feet, bent low, shuffling, never a dive he did not make.
- **`clear()`**: no man stands inside another.
- **At the pass and the strike the camera sits behind the pass**, so scorer, ball and goal are all seen.
- **Another star**: `hero_NAME/kit.json` (`hair` twists or braids, `bare` hands, `sleeve` length, `scale` height), then `HERO=... GOAL=...` in front of every hero step. Order: export_body, garments, parts, **feet.py** (boots closed at the top, socks cut just under the kneecap), cloth A and B, frames, cams, `run_mai.sh mask`, `run_mai.sh 723`.
- **Compare the face with a real photo of that day before drawing hundreds of frames.** First try: hair too long at the sides and fringe, eyes too pale, skin too light, boots open, socks over the knee. All five showed only side by side.
- **Look at the reveal pose large, both arms, before drawing.** The tracker had his right hand inside his body, so at the reveal he seemed to have no forearm. `arm()` puts it where the photo from that match shows it.
- New readings after the cloth = the cloth must be made again (the pose moved 10 cm).
- **The scorer is the main man all the way through the live move** (Mikey, 1 Jan 2027: "can i see mainoo as the main focus thorughout the video while i also see the rest of the play like the long ball"). `cam_star.py` does it (it replaces `cam_mainoo.py`): the camera stands on the far side of him from the ball, whole body in the picture, and looks past him at the play. It prints where he and the ball are across the picture and who stands between: the last column must be empty. Where a defender is in the way go inside him (closer, wider lens), never through him. Far play: camera 2.1-2.5 m up and a long lens (26-31), so the men stand on grass and not in front of the boards; `ballRing` puts a thin ring on the ball; `pinStay` keeps the "?" on.
- **Then his legs are on show, so measure them**: before `ride_star.py` his planted boots slid at 5 m/s (he had been off the picture), after it 0.06. Order: `move_mainoo.py`, `clips.cjs mai`, `ride_star.py`, `cam_star.py`, build. A raised arm read from the clip is kept.
- **The celebration is his own, never a generic run** (Mikey, 1 Jan 2027: "Can you do his celebration correct at the end? He had quite a well-known celebration"). Look for it in the clips first: it is usually in the seconds after the goal. `cel_mainoo.py CLIP.json` builds it: arms, trunk and flying legs read from the close-up (MediaPipe), feet planted, hips, head turns (`yw`, `pi`), mouth and fists keyed from the same frames. Add it to the scorer's `caps` and set `GOAL.ownCel` (no aeroplane arms). Then export_body, cloth B, frames, cams, draw from the cut on.
- **`hero/mouth.py`**: the head has a real mouth pocket, so the jaw opens; teeth and tongue are made there. Run it once after parts.py.
- Look at the body **from the side** too: feet behind him and a neck poked forward do not show from the front. Print the biggest jump between two frames: a snap at the landing (17 cm) shows there, not in stills.
- "DID YOU GET IT?" comes in only when his boots are out of the picture (`GOAL.ask`, `askY`).

## "This is what he saw" (saw.ts): the goal through the scorer's eyes
Mikey, 1 Jan 2027: "Could you create something like this TikTok for Rashford's goal ... or Mainoo's goal". Any goal already built in 3D can be one. About 39 s: his eyes -> freeze, the world turns into a blueprint (him yellow, rivals blue with name and real distance) -> "So where would you go?" two arrows -> the angle in degrees, the keeper's side in blue, what is left in yellow -> rewind -> the pass with its length -> his speed -> the strike, the ball's line, TOP CORNER -> "Now watch it again, in real time" through his eyes, the score ticks over.
1. `goal_sawrash.ts` takes a finished goal and hides nothing: people, ball and movement are the same. Slow shots show gliding that real speed hides, so check his legs there.
2. `saw_time.py VO_DIR` works out every time from how long each spoken line is (`VO_DIR/durs.json`) and prints the measured numbers. **Every number said or shown comes from there**, never from memory.
3. Voice E, two takes of any line the transcriber is unsure of. Spell hard names by sound (Mukiele = Moo-kee-ella, Roefs = Roofs).
4. `sound_saw.py VO_DIR OUT.wav`, `GOAL=sawrash node build.mjs film.ts filmsaw.js`, `PAGE=filmsaw node render.cjs`, join, scan every frame.
Cover: `PAGE=filmsaw node cover.cjs OUT.jpg 8.3` (the two arrows, no captions). Two captions may never overlap. Mikey got the first one on 1 Jan 2027 (Hub short 668); not approved yet.
Own words, own voice, our logo; nothing of the other channel's.

## Thumbnails for the goal films

Mikey, 2 Jan 2027: "Make a more entertaining thumbnail ... they don't have to be from the video". `thumbs/mainoo.cjs` makes three: the mystery man (lifelike close-up, head blacked out with a "?"), the leap over the cup (outline only), the ball in your face. Close-ups: copy of the hero folder (links) with its own `cams.json`, then `hero/scene.py` on one frame (20-40 s each); stadium and net views: `PAGE=filmmai node close.cjs`. Never show his face, name or number. Mikey chose the ball in your face one (the keeper), with no labels but the title: "i like the one with the goalkeeper but remove the fa cup stuff". Look at the men large first: the keeper's shorts were ragged at the back and had to be mended.
