# 004 · Could Prime Haaland Stop the Asteroid? (v45)

Script v1, 9 Dec 2026. A 9:16 Short / TikTok in the "Man United vs NOBODY" troll style (v22, `../v22-poch-training-cones/`).

Why this video: Harry picked the format of a reference TikTok ("Could prime David de Gea prevent Isaac Newton from
discovering gravity?", transcript `.recordings/ref-haaland-stop/transcript.txt`) and asked for it in our troll style,
because "we already had one do very well on yt shorts (united vs nobody)". Same shape as the reference (hook question,
"Place, year.", the moment in history, the footballer a few metres away, rounds that escalate, a payoff in history's
words). Every line is our own; none is shared with the reference.

Format (copied from v22): low-poly Blender 3D, flat ElevenLabs "Adam" narrator with the v22 settings and deadpan beats
(`build/vo_pace.py`), yellow captions 2–3 words at a time with the spoken word in white (y 1300–1370), no music,
no effects, a cut every 1.5–3 s with varied angles, score bug, Discord end card.
Haaland: no face likeness, no badge. Generic tall figure, blond hair tied back in a bun, sky-blue shirt,
"HAALAND 9" on the back, white shorts.

## Facts it leans on
- The asteroid that ended the dinosaurs hit about 66 million years ago (Chicxulub). Common knowledge.
- The long video it points to: "The Haaland Paradox", how he scores on very few touches (24 touches v Barcelona, and scored).
- Everything else is the joke (an ILLUSTRATION). No claim about a real match.

## Score bug
Top left from the start: **HAALAND 0 – 0 ASTEROIDS**, with a second cell **TOUCHES 0**. Each clearance adds one to both
(volley 1, header 2, shower 3–6, the big one 7). Ends **HAALAND 7 – 0 ASTEROIDS · TOUCHES 7**, which sets up the touches line.

## Beat sheet (picture, voice, captions)
Times are filled in after the voice is made (target 55–62 s). Captions are the voice, 2–3 words at a time.

| # | shot | voice |
|---|---|---|
| 1 | HOOK. Low behind Haaland on his rock (HAALAND 9 on his back), a long-neck grazing to the left, the flaming asteroid high in the sky; slow push in. Cut on "asteroid" to the asteroid itself, fire trail, close | Could prime Erling Haaland stop the asteroid that killed the dinosaurs? |
| 2 | Wide: low-poly prehistoric valley, smoking volcano, ferns, long-necks; slow pan | Earth. Sixty-six million years ago. |
| 3 | Close on two long-necks grazing, necks dipping to the ferns | The dinosaurs are having a normal day. |
| 4 | Low under a long-neck, tilting up to the asteroid and its fire trail across the sky | Above them, a rock the size of a city. |
| 5 | Behind Haaland on the flat rock, slow push (HAALAND 9). Cut on "prime" to a low front hero angle | But standing on a rock nearby is prime Erling Haaland. |
| 6 | Tracking with the asteroid as it falls, trail roaring | The asteroid comes in. |
| 7 | Side on: it drops, Haaland volleys it first time. Bug 1–0, touches 1. Cut on "First" to under him as it leaves | Haaland volleys it. First time. |
| 8 | Looking straight up: the asteroid shrinks into the sky, a small twinkle | Back into space. |
| 9 | The T-rex, mid shot, head tracking up | A T-rex watches. |
| 10 | T-rex close: his tiny arms flap at each other and never meet | He would clap. His arms are too short. |
| 11 | Sky: a second asteroid comes over the volcano | A second asteroid. |
| 12 | Haaland jumps, header. Bug 2–0. Cut on "out" to the asteroid flying back up | Haaland heads it out of the sky. |
| 13 | Close on a long-neck's head chewing a fern, no reaction | The dinosaurs keep eating. |
| 14 | Wide sky: eight meteors streak in at once | Then, a meteor shower. |
| 15 | Four quick cuts, one per word, a new angle each: left foot (3), right foot (4), header (5), scissor kick (6) | Left foot. Right foot. Header. Scissor kick. |
| 16 | Ground level: the grass, a long-neck's foot, untouched; trails going UP in the sky behind | Not one touches the ground. |
| 17 | A huge asteroid fills the sky, the light goes red. Cut on "It" to the dinosaurs looking up | Then the big one. It is bigger than the moon. |
| 18 | Haaland, close, looks up. Dead still. (deadpan beat) | Haaland looks at it. |
| 19 | One touch: it flies off. Bug 7–0. Cut on "Into": wide, it flies into the sun, flash | One touch. Into the sun. |
| 20 | Calm wide valley at sunset, dinosaurs grazing, T-rex | The dinosaurs survive. |
| 21 | Empty valley. Cut on "Football" to Haaland on his rock, a long-neck next to him | Humans never happen. Football is never invented. |
| 22 | Close on the score bug side: Haaland front, bug 7–0, touches 7 | Haaland had seven touches. Seven finishes. |
| 23 | Haaland and the T-rex side by side, neither moves | For him, that is a lot of touches. |
| 24 | Card over the blurred last frame: THE HAALAND PARADOX · FULL STORY ON OUR YOUTUBE | Full story on how he does it, on our YouTube. |
| 25 | Discord end card (same as v22) | Follow for more. |

## Sound (RUL-KIB-010)
Voice only: ElevenLabs "Adam", eleven_multilingual_v2, stability 0.9, style 0, speed 1.1, one take, about -14 LUFS (v22's
gain and limiter). Deadpan beats 0.3–0.6 s before: place, stand, space, clap, eat, none, looks, finish, survive, lot, yt.
No music, no effects.

## Safe area (FACT-KIB-019, x 64–940, y 270–1420)
Score bug x 70–~720, y 300–354. Captions y 1300–1370, centred on x 502. Card y 470–1120, its caption y 1300.

## How to rebuild
All commands from `build/`. Big working files go to `/home/user/Tierlist/.recordings/v45/`.
1. Voice: `python3 vo.py main ../vo`, rename to `vo_take.mp3` / `timing_take.json`, then `python3 vo_pace.py ../vo`.
2. Textures: `python3 textures.py` (HAALAND 9 back).
3. Bake: `blender -b -P shots.py -- main ../vo/timing.json /home/user/Tierlist/.recordings/v45/main.blend`.
4. Render: `PASSES="0" ./render_range.sh <blend> /home/user/Tierlist/.recordings/v45/frames 0 <nframes> 4`.
5. Compose: `python3 compose.py main /home/user/Tierlist/.recordings/v45/frames` (streams frames into ffmpeg, no composed
   frames on disk).

## Post copy (draft)
- **Shorts title:** Could PRIME Haaland stop the asteroid? ☄️
- **Caption:** 66 million years ago. One striker. Seven touches. The dinosaurs owe him everything. Full story on how he does it on our YouTube.
- **Hashtags:** #haaland #mancity #premierleague #football #dinosaurs
