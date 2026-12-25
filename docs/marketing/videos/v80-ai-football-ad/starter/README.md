# The football film kit

You get cartoon 3D footballers, 88 moves, a stadium, a tunnel, a training pitch, a ball, a boot, weather, music, sounds and a page that plays a film and saves it as an mp4.
Nothing to install. No internet needed.

- **`START-HERE.html`**: double-click it (Google Chrome). Play, Check bodies, Make the mp4.
- **`my-film.js`**: the film. This is the file to rewrite. The one in there now is an 8-second example.
- **`engine/film.js`**: reads the film and draws it. Readable, and you may change it.
- **`engine/places.js`**: the tunnel, training pitch, nets, rain, grass, laces and the loose boot. Readable too.
- **`engine/library.js`**: three.js r169 and the code that builds the people, stadium, ball and picture style. Too big to read.
- **`engine/files.js`**: the people, moves and sounds, packed as text. Do not open it, it is 9 MB.
- **`LICENCES.txt`**: where everything came from.

`window.THREE` is the whole of three.js, so anything three.js can do, you can add.

## Seeing your film without a person
The page can draw stills, so you can look at your own work. Add this to the page's address:

| Address ending | What you get |
|---|---|
| `?t=12.5` | the film at 12.5 seconds, full size |
| `?sheet&n=12` | 12 pictures from the whole film on one page, with times. Add `&from=5&to=9` for one part. Up to about 40 |
| `?check` | words: any place where bodies pass into each other, the ball goes inside a body, or feet go under the grass |
| `&height=540` | on any of these: smaller and much faster. Use it for every sheet |

With Chrome from a command line (put the real folder in, keep the quotes, and use a new empty folder for the profile):
```
Mac:     "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=/tmp/film-chrome --window-size=1920,1400 --hide-scrollbars --timeout=600000 --screenshot=/tmp/sheet.png "file:///FOLDER/START-HERE.html?sheet&n=12"
Linux:   google-chrome --headless=new --no-sandbox --user-data-dir=/tmp/film-chrome --window-size=1920,1400 --hide-scrollbars --timeout=600000 --screenshot=/tmp/sheet.png "file:///FOLDER/START-HERE.html?sheet&n=12"
Windows: "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --user-data-dir=%TEMP%\film-chrome --window-size=1920,1400 --hide-scrollbars --timeout=600000 --screenshot=%TEMP%\sheet.png "file:///C:/FOLDER/START-HERE.html?sheet&n=12"
```
For `?check`, use `--dump-dom` in place of `--screenshot=...` and read the text in `<div id="say">`.
If the picture is black or still says Loading, raise `--timeout` (it is in thousandths of a second).

## The pitch
Metres. **x** is across (-34 to 34), **y** is up, **z** is along: one goal line at z = 0, the other at z = 105, halfway at 52.5.
Goals are 7.32 wide (x -3.66 to 3.66) and 2.44 high. The net goes back 2 m, to z = -2 and z = 107.
Turn 0 faces z = 105, turn 180 faces z = 0, turn 90 faces +x. A player's own left is +x when he faces turn 0. The players are about 1.83 m.

There are three places. Give the film one, or any shot its own: `place: "tunnel"`.

| Place | What is there |
|---|---|
| `stadium` | the pitch above, with full stands |
| `tunnel` | the players' tunnel: x from -61 (deep inside) to -39 (the way out), its middle at z = 52.5, 3.4 wide, 2.75 high. He walks out to the pitch with turn 90. The first board word is on the walls |
| `training` | grass, a fence, trees, lamp poles and one goal at z = 0. Four dummies at z 13 (x -4.2 to -2.1), cones at x 12 (z 10 to 31), loose balls near x -14, z 6. `place: { name: "training", dummies: false, cones: false, balls: false }` leaves them out |

## my-film.js
```js
window.FILM = {
  title: "...", file: "name-of-the-mp4", fps: 30, size: [1920, 1080],
  look: "night",                      // "day", "golden", "dawn", "night", "rain", or an object, see Looks. Any shot can have its own
  place: "stadium",                   // or "tunnel" or "training". Any shot can have its own
  boards: { colour: "#14161c", ink: "#fff", words: ["YOUR WORDS"] },   // round the pitch, 1 to 8 different words
  cast: { nine: { ... } },            // everyone in the film, by any name you like
  shots: [ { seconds: 2.5, ... } ],   // played one after the other
  sounds: [ [0, "sound-crowd-loop", { for: 30 }] ],
  readsPixels: false,                 // true if your overlay uses getImageData, so it goes faster
  overlay(g, t, w, h) {},             // a normal 2D canvas on top of the whole film, t = film time
  onFrame(t, api) {},                 // before every picture: api has THREE, scene, camera, players, ball, stadium, kit, shot, KIB
  setup(api) {},                      // once, before the first picture: add your own objects or lights here
  sound(audioContext, output) {},     // add your own Web Audio sound
};
```
**Use only the time you are given, never the clock or Math.random()**, or the saved film will not match the preview.

### A person in the cast
`head`: `h1` curls, `h2` quiff, `h3` buzz cut and beard, `h4` bun, `h5` fringe, `h6` crop and beard, `h7` broad jaw, `h8` long face, `h9` round face, `m1` grey, `m2` fade, `m3` older (the `m` heads wear a suit).
`build`: `slim`, `strong`, `tall`. `skin` and `hair`: any colour. `number`, `name` (on the back). `boots`, `gloves`, `sleeves`, `armband`, `headband`: a colour each.
Boots can have more colours: `boots: { upper, sole, studs, laces, tongue, accent, heel: true }` (`heel` paints the heel in the accent colour). Everyone in a kit wears laces; `laces: false` takes them off.
`kit: { shirt, trim, shorts, socks, pattern: { kind: "stripes" | "hoops" | "halves" | "sleeves", colour } }`. `suit: { coat, trousers, shirt, tie, shoes }`.
`KIB.dress(api.players.nine, {...})` changes any of that during the film.

### A shot
```js
{ seconds: 2,                         // how long it is on screen
  speed: 0.4,                         // slow motion (1 = real). begin: start this many seconds into the action. time: (s) => action seconds, for speed ramps
  players: {                          // only the people named here are seen
    nine: { path: [[0, -6, 44], [2, -4, 27]],     // [seconds, x, z], at least one. Or at: [x, z] to stand still
            clips: [[0, "sprint"], [1.4, "shot_r", { blend: 0.1 }]],   // [seconds, move, { blend, rate, from, loop, time }]
            turn: 180,                // or [[0, 180], [1, 90]]. Leave it out and he faces the way he moves
            look: "camera",           // turns his head: "camera", "ball", another player, or [x, y, z]
            breath: 2.4,              // you see his breath every 2.4 seconds. true is the same
            mood: "determined",       // neutral smile grin proud determined tense sad angry shocked joy roar effort eyes-closed. Or [[0, "tense"], [1, "roar"]]
            y: 0, hideAfter: 1.5 } },
  ball: [[0, "nine"], [1.8, null, "fly"], [3, [2, 1.5, 0]]],
  camera: { from: [x, y, z], to: [x, y, z], look: [x, y, z] or "nine" or "ball", lookTo: [x, y, z], lens: 35, lensTo: 50,
            follow: "nine", turnWith: true, shake: 0.5, roll: 0, rollTo: 5, ease: "inout" },   // or a function (k, t, KIB) that returns one of these
  place: "training", look: "dawn",    // only this shot
  weather: { rain: 1, mist: 0.3 },    // 0 to 1 each, in place of what the look brings
  spray: [[0.42, "ball", { to: 180, power: 1, water: 1, grass: 0.7 }]],   // water and torn grass fly up: [action seconds, where, { to: which way in degrees }]. Two a shot at most
  lightning: [[0.4, 1]],              // [screen seconds, how strong]
  boots: [{ at: [0, 0, 40], turn: 35 }],   // boots with nobody in them, see The boot
  overlay(g, t, w, h) {}, onFrame(t, api) {} }
```
- **Times inside players and ball are action seconds.** In a 2-second shot at speed 0.4 the action runs from 0 to 0.8. The overlay and onFrame of a shot get screen seconds.
- Runs and walks play at the speed the player really moves, so feet do not skate. Give a sprint 5 to 8 metres a second, a jog 2 to 4, a walk about 1.
- Moves with an **end** in the table carry him forward by themselves. Keep his path still while they play, and cut before they end or start the next path point that much further on.
- **Close-ups:** `camera: { close: "laces", of: "nine", angle: 20, away: 0.5, height: 0.2, lens: 50 }`. The camera goes round that spot: `angle` 0 is in front of him, 90 is his left, 180 is behind him; `away` and `height` are metres from the spot. `angleTo`, `awayTo`, `heightTo` move it.
  Spots: `boots`, `leftboot`, `rightboot`, `laces`, `leftlaces`, `legs`, `hands`, `lefthand`, `righthand`, `body`, `chest`, `back`, `face`, `eyes`, `ball`, `boot` (a loose one).
  The camera moves with the spot. `hold: 0` keeps it where the spot was at that screen second, so a foot can swing through the picture. `aim: [x, y, z]` looks that far beside the spot.
  Near the grass you get real blades of it, and drops of water on them in the rain and at dawn. `grass: false` in the shot leaves the blades out.
- **camera.follow** makes from, to and look distances from that player's feet. `turnWith` also turns them with him. `lens` is like a real camera: 20 wide, 35 normal, 85 close-up.

### The ball
A list of `[seconds, place, how it travels to the next place]`. A place is `[x, y, z]`, a player's name (at his feet while he runs), `null` (where it is now), or `{ meet: ["nine", "shot_r"] }`: the right spot for that move, for a player standing at `at` with that `turn`.
How: `"straight"`, `"roll"`, `"fly"` (a real arc) and an extra `{ bend: 1.5 }`. The ball's radius is 0.11.
`{ net: [x, y] }` is a place too: in the back of the net at that width and height, with the net stretched round the ball. `far: true` is the other goal. The nets move by themselves when a ball meets them.
So a shot is `[[0, { meet: ["nine", "shot_r"] }], [0.42, { meet: ["nine", "shot_r"] }, "straight"], [0.95, [3, 1.9, 0.3]]]`, where 0.42 is the contact time in the table.

### The boot
`boots: [{ at: [x, y, z], turn: 35, tilt: 0, roll: 0, spin: 0, foot: "right" }]` in a shot shows boots with nobody in them. `at`, `turn`, `tilt` and `roll` can be timed lists in screen seconds, such as `at: [[0, 0, 0.5, 40], [1, 0, 0.1, 40]]`; `spin` is degrees a second. Its toe points the way it is turned, it is 0.29 long, and it stands on the ground at y = 0.
Colours: `upper`, `sole`, `studs`, `collar`, `inside`, `laces`, `tongue`, in that object or once for the whole film as `boot: { ... }`.
`mark(g, w, h, toe) {}` paints each side of it with a normal 2D canvas, the way round that you read it: y runs from the top (0) to the sole (h), and `toe` is 1 on the side where the toe is on the right, -1 where it is on the left.

### Looks
`day` sunny · `golden` evening sun · `dawn` low pink sun, mist, wet grass · `night` floodlights · `rain` floodlights and hard rain. `tunnel` is the light a tunnel shot gets by itself.
Or make your own from one of them:
`look: { base: "night", weather: { rain: 0, mist: 0 }, dew: 0, grass: ["#2c5230", "#345d37"], crowd: ["#fff", "#d00"], stand: "#333", roof: "#222", sky: { top, mid, horizon }, sun: { color, intensity }, sunDir: [x, y, z], hemi: { sky, ground, intensity }, fog: { color, near, far }, rainColour, mistColour, post: { sat, contrast, tint: [1, 1, 1], bloom, vignette, grain, edge, halftone, exposure } }`

### Sounds
`[film seconds, name, { gain: 1, rate: 1, from: 0, for: 8, fadeIn: 0.5, fadeOut: 1, muffle: 400, pan: -1 }]`. `for` repeats it to fill that many seconds, `from` starts inside it, `muffle` makes it sound like it is behind a wall (lower is more), `pan` is left (-1) to right (1).

| Music | Feel | Seconds | Where it gets big |
|---|---|---|---|
| `music-drift-150` | fast | 20.7 | 6.4 |
| `music-ice-140` | dark, half-time | 22.1 | 6.9 |
| `music-tape-96` | laid back | 26.5 | 5.0 and 10.0 |
| `music-halo-80` | soft | 31.5 | 12.0, a small step up |
| `music-walkout` | walking out | 21.8 | grows all the way |
| `music-trophy` | big finish | 21.6 | big from the start |

The number in a name is its beats a minute.
Match: `sound-kick-hard` 0.4 s, `sound-kick-soft` 0.3, `sound-net` 1.1, `sound-whistle` 0.7, `sound-step` 0.3, `sound-studs` 0.1 (studs on concrete), `sound-breath` 2.4, `sound-heartbeat` 1.0, `sound-crowd-ooh` 2.2, `sound-crowd-roar` 5.0, `sound-crowd-loop` 8.0 (repeats).
Weather and film: `sound-rain-loop` 8.0 (repeats), `sound-thunder` 5.5, `sound-whoosh` 0.9, `sound-hit` 1.6 (a deep boom), `sound-riser` 2.0 (climbs, then stops dead).

## Every move
Seconds is how long it lasts. Contact is when it meets the ball and with what. Ball is where the ball is then, end is how far it carries him: both are [his left, forward] in metres. Speed is the pace it was made for.
Measured on the first cast member, so a tall player is a few centimetres different. `KIB.info("nine", "shot_r")` gives the exact numbers.

| Move | What he does | Seconds | Contact | Ball | End | Speed |
|---|---|---|---|---|---|---|
| `sitdown` | sits, slowly | 4.77 |  |  |  |  |
| `sitidle` | sits, long | 10.70 |  |  |  |  |
| `pickup` | picks something up | 7.20 |  |  |  |  |
| `wave` | waves | 4.13 |  |  |  |  |
| `celebrate` | jumps, arms up | 1.53 |  |  |  |  |
| `boss-idle` | manager stands | 14.00 |  |  |  |  |
| `boss-talk` | manager talks | 4.00 |  |  |  |  |
| `boss-sit` | manager sits | 10.70 |  |  |  |  |
| `boss-wave` | manager waves | 4.13 |  |  |  |  |
| `idle` | stands | 3.38 loop |  |  |  |  |
| `jog` | jogs | 0.74 loop |  |  |  | 2.7 |
| `juggle` | keepy-uppies | 1.20 loop |  |  |  |  |
| `pass` | passes and traps, over and over | 1.60 loop | 0.55, foot | -0.05 0.27 |  |  |
| `stretch` | stretches | 6.00 loop |  |  |  |  |
| `cone_dribble` | close dribbling | 1.20 loop |  |  |  |  |
| `header_diving` | diving header | 1.30 | 0.40, head |  | 0.00 0.71 |  |
| `ready_shuffle` | keeper ready | 1.00 loop |  |  |  |  |
| `walk` | walks | 1.17 loop |  |  |  | 1.0 |
| `run` | runs | 0.73 loop |  |  |  | 3.1 |
| `sprint` | flat out | 0.72 loop |  |  |  | 5.7 |
| `dribble_run` | runs with the ball | 0.80 loop |  |  |  | 2.5 |
| `side_step_l` | steps to his left | 1.28 loop |  |  |  | 1.1 |
| `side_step_r` | steps to his right | 1.28 loop |  |  |  | 1.1 |
| `shuffle_l` | keeper's shuffle, left | 0.47 loop |  |  |  | 2.4 |
| `shuffle_r` | keeper's shuffle, right | 0.47 loop |  |  |  | 2.4 |
| `turn_l` | runs and turns left | 1.33 |  |  |  |  |
| `turn_r` | runs and turns right | 1.73 |  |  |  |  |
| `kick_r` | run-up and right-foot strike | 2.30 | 1.37, foot | -0.05 1.82 | 0.17 2.28 |  |
| `kick_l` | run-up and left-foot strike | 2.30 | 1.37, foot | 0.05 1.82 | -0.17 2.28 |  |
| `shot_low` | long run-up, low shot | 2.40 | 1.52, foot | -0.14 2.21 | 0.52 2.61 |  |
| `shot_r` | right-foot shot, no run-up | 1.33 | 0.42, foot | -0.10 0.92 |  |  |
| `chip` | chip | 1.90 | 0.83, foot | 0.59 1.63 |  |  |
| `pass_lofted` | long lofted pass | 1.70 | 0.72, foot | 0.20 1.08 |  |  |
| `pass_inside` | side-foot pass | 1.30 | 0.44, foot | -0.23 0.79 |  |  |
| `volley` | volley | 1.40 | 0.54, foot | 0.24 1.05 |  |  |
| `first_touch` | kills the ball | 1.10 | 0.51, foot | -0.01 0.50 |  |  |
| `header_stand` | jumping header | 1.50 | 0.70, head |  |  |  |
| `high_claim` | keeper catches high | 1.40 | 0.67, hands |  |  |  |
| `catch_chest` | keeper catches at the chest | 1.30 | 0.55, hands |  |  |  |
| `throw_out` | keeper throws | 1.47 | 0.48, handR |  |  |  |
| `celebrate_fist` | fist pumps | 2.20 |  |  |  |  |
| `celebrate_jump` | leaps | 1.70 |  |  |  |  |
| `celebrate_airplane` | arms out like a plane | 3.00 |  |  | 0.54 0.73 |  |
| `celebrate_safe` | jogs with both arms up | 0.74 loop |  |  |  | 2.5 |
| `frustrated` | hands on head | 3.50 |  |  |  |  |
| `dejected` | head down, sad | 5.00 |  |  |  |  |
| `slump_walk` | walks off, head down | 1.16 loop |  |  |  | 1.0 |
| `handshake` | holds a hand out | 2.13 |  |  |  |  |
| `applause` | claps | 3.00 |  |  |  |  |
| `shirt_hold` | holds the shirt up in front | 3.50 |  |  |  |  |
| `walk_confident` | strut (give it a slow path) | 0.92 loop |  |  |  |  |
| `sit_down` | sits down | 1.60 |  |  | -0.01 -0.30 |  |
| `sit_idle` | sits | 0.70 |  |  |  |  |
| `stand_up` | stands up | 1.33 |  |  | 0.03 0.22 |  |
| `get_up_side` | gets up from the grass | 3.77 |  |  |  |  |
| `talk` | talks with his hands | 5.00 |  |  |  |  |
| `point` | points | 1.80 |  |  |  |  |
| `nod` | nods | 2.00 |  |  |  |  |
| `hug` | hugs (needs a second man placed with care) | 3.00 |  |  |  |  |
| `chest_control` | chests it down | 1.20 | 0.45, chest |  |  |  |
| `thigh_control` | thigh control | 1.00 | 0.36, thighR |  |  |  |
| `celebrate_roar` | roars | 2.20 |  |  |  |  |
| `celebrate_pump` | pumps both fists | 2.20 |  |  |  |  |
| `dive_left` | keeper dives left and gets up | 2.33 | 0.44, hands |  |  |  |
| `dive_right` | keeper dives right and gets up | 2.33 | 0.44, hands |  |  |  |
| `dive_left_low` | low dive left | 2.33 | 0.40, hands |  |  |  |
| `dive_right_low` | low dive right | 2.33 | 0.40, hands |  |  |  |
| `dive_left_high` | high dive left | 2.33 | 0.48, hands |  |  |  |
| `dive_right_high` | high dive right | 2.33 | 0.48, hands |  |  |  |
| `sliding_tackle` | slide tackle | 2.13 | 0.62, foot | -0.05 1.54 | 0.00 1.26 |  |
| `poke_tackle` | toe poke tackle | 1.00 | 0.36, foot | -0.15 1.00 |  |  |
| `knee_slide` | slides on his knees | 3.20 |  |  | 0.00 5.10 |  |
| `celebrate_corner_flag` | corner flag dance | 3.20 |  |  |  |  |
| `celebrate_backflip` | backflip | 2.60 |  |  |  |  |
| `celebrate_own_name` | points at the name on his back | 3.00 |  |  |  |  |
| `celebrate_statue` | stands tall, arms folded | 2.60 |  |  |  |  |
| `walk_relaxed` | relaxed walk | 1.33 loop |  |  |  | 0.9 |
| `walk_formal` | upright walk | 1.33 loop |  |  |  | 0.9 |
| `jog_easy` | easy long jog | 0.93 loop |  |  |  | 4.6 |
| `seated_idle` | sits on a chair | 1.67 loop |  |  |  |  |
| `seated_talk` | sits and talks | 2.93 loop |  |  |  |  |
| `sit_down_ual` | sits on a chair from standing | 1.50 |  |  | -0.05 -0.20 |  |
| `stand_up_ual` | gets up from a chair | 1.23 |  |  | 0.00 0.20 |  |
| `idle_relaxed` | stands, relaxed | 2.50 loop |  |  |  |  |
| `idle_relaxed_m` | the same, mirrored | 2.50 loop |  |  |  |  |
| `idle_talk` | stands and talks | 2.93 loop |  |  |  |  |
| `bicycle_kick` | overhead kick | 2.00 | 0.56, foot | -0.18 -0.22 |  |  |
| `show_card` | referee shows a card | 2.40 |  |  |  |  |
