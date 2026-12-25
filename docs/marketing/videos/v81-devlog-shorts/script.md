> **FRAMING REPLACED 25 Dec 2026 (RUL-KIB-022).** Do not film or post from this. Facts and builds still hold; the plan is `docs/marketing/videos/DEVLOG-SERIES.md`.

# v81: "Day N of building my football game", the first three shorts

9:16, 1080 x 1920, 30 fps. One broken thing per short. Files: `.recordings/v81-devlog-shorts/`. Upload words: `kit/upload.md`. Teleprompter: `kit/teleprompter.html`. The next ten: `kit/next-ten.md`.

## Change the day
Open `config.json`. Change `post` to the day the short goes up (Day 1 = 25 Jul 2026), or force a number with `day`. Then:

```
python3 build/make.py s1      (or s2, s3, all)
python3 build/covers.py       (the three covers, they carry the day too)
```

The voice, the captions, the chip on screen, the teleprompter, the upload words and the tables below all follow. **Set today:** short 1 on 26 Dec (Day 155), short 2 on 27 Dec (Day 156), short 3 on 28 Dec (Day 157).

## Drop your own voice in
The voice in the files is a **guide only** (free, offline, bm_george). It is not a clone of anybody.

1. Read `kit/teleprompter.html` (or Saturday's page, `../read-aloud/sat-26-dec.html`). One short in one go, a second of quiet between lines. Fluffed one? Say it again, the last good read is used.
2. Run this on the recording. It cuts it into the nine lines, puts them in and makes the short again, with the pictures timed to your pace:

```
python3 build/take.py s1 "/path/to/the-recording.m4a" --make      (or s2, s3; or all, for one recording of all three)
```

The new file gets the next free number and nothing is written over. **Never post a guide-voice version.** How long it takes: `kit/when-recordings-arrive.md`.
By hand instead: one file per line in `.recordings/v81-devlog-shorts/harry/s1/L1.wav`, `L2.wav` and so on, then `python3 build/make.py s1`.

## Covers
`.recordings/v81-devlog-shorts/covers/`, one per short: "Blocked by my team-mate", "Centre-back won this?", "Where's the grass?". Made for the cover, not a frame of the video: the game's own 3D men, posed by `build/cover_scene.mjs`. One layout for the series, title and picture inside y 285 to 1635. The game's golden boot has three stripes on its side that look like a sports brand's mark, so they are painted out here. Change a pose or a title at the top of `build/covers.py`, then `python3 build/covers.py --men`.

## What is real and what is not
- **REAL** = today's game, running, filmed picture by picture.
- **BEFORE + a date + "that version, run again"** = the game exactly as it was saved on that day, started again and filmed. Its own code, its own look. Never an old date on today's graphics (Harry, 25 Dec).
- **ILLUSTRATION** is printed on screen when it is a drawing, or when something on a real screen was typed in.
- No club badges, no real faces. In short 1 the men wear that version's own made-up stand-in faces. In short 2 we took the faces out: every man on the awards screen has the game's own grey silhouette, and nothing else on that screen was changed.
- How it was filmed and what the copy changes: `build/film/README.md`.

## The three shorts, line by line
Line numbers are from 25 Dec 2026. The note's title is the safer thing to search for.

### Short 1: my own team-mates were blocking my shots
<!-- table s1 -->
Day 155. 36.0 s with the guide voice.

| Time | Voice | On screen | Real? | Source |
|---|---|---|---|---|
| 0.0 | My own team-mates were blocking one in three of my long shots. | The whole phone, then in: two long shots, one after the other. Each stops at his own man, and a ring draws round him. | REAL: the version of 21 Sept 2026 (15fd6a297), run again | Note 0.3, `lib/patchNotesData.ts:22735` ("On long shots this was happening in a third of them") and `:22739` (34.4%) |
| 3.6 | Day one fifty-five of building my football game, and this one's a bit embarrassing. | The whole phone of that day: the score, somebody aiming, the ball screen. Then in close for the kick. | REAL: the version of 21 Sept 2026 (15fd6a297), run again | Day: `config.json` (25 Jul 2026 = Day 1). "Embarrassing" is ours |
| 8.3 | That's my shot, and that's my own player stood in the way of it. | Frozen. Ring round him, one arrow along the shot. | REAL: the version of 21 Sept 2026 (15fd6a297), run again | `:22734`, the note's own title: "Your own team-mates were standing in front of your shot" |
| 11.7 | You could hit it perfectly from out here and he'd still ruin it. | The same shot again, in close: it stops at his own man. BLOCKED. | REAL: the version of 21 Sept 2026 (15fd6a297), run again | SEEN in three chances that version dealt itself, none set up by hand |
| 15.0 | Nobody had told him to get out of the way. The game even called it a pass. | The real September match: the shot hits his own man and the old game flashes PASS. | REAL: the version of 21 Sept 2026 (15fd6a297), run again | `:22735`: "Fixed for one-on-ones a while back; the other kinds where you are the one shooting never got the same treatment" |
| 19.2 | So now he moves. Same sort of shot, and he's stood over there. | Today's game, the whole phone first: a long shot from about the same place, frozen. The arrow goes all the way to the goal; the ring is on his team-mate, off to the side. | REAL: today's game | MEASURED: today's own chance maker puts a man in the line in 0 of 1,499 long shots. Not the same chance, only the same sort |
| 22.9 | So that's gone from thirty-four percent to zero, and this one goes in. | 34% to 0% on a card, then today's shot goes in. Net, confetti, crowd, and the score turns 1 1. | REAL: today's game (the card is drawn) | `:22738-22740`: Long range 34.4% to 0% |
| 27.5 | Tight angles still catch him one in eighty, because the only spot left is offside. | Drawn tight angle: he is still in the way, the only free spot turns red, OFFSIDE. | ILLUSTRATION: drawn | `:22755`: "about 1 in 9 chances to about 1 in 80 ... the only place left to move that team-mate is offside" |
| 32.3 | What should I fix next? | End card: the question, Discord, knowitball.co.uk. | Drawn | RUL-KIB-009 |
<!-- /table s1 -->

### Short 2: a centre-back won the Golden Boot
<!-- table s2 -->
Day 156. 40.5 s with the guide voice.

| Time | Voice | On screen | Real? | Source |
|---|---|---|---|---|
| 0.0 | A centre-back won the Golden Boot in my football game. | The whole phone: the old season awards screen, its cards coming in. Then in on the Golden Boot card: Khusanov. | REAL: the version of 8 Oct 2026 (b08c900ef), run again. A season it played by itself, nothing about him typed in | Note 0.37, `lib/patchNotesData.ts:10239` ("A centre-back won the Golden Boot as a striker") |
| 3.3 | Day one fifty-six of building it, and he got twenty-four goals. | The card fills the screen, ring round the game's own 24 GOALS. | REAL: the version of 8 Oct 2026 (b08c900ef), run again. A season it played by itself, nothing about him typed in | 24 goals: `lib/star/leagueSquads.ts:162-166` (Mikey's playtest, 8 Oct 2026). SEEN again in that version, run again: 24 |
| 7.0 | That's Khusanov, from Man City. He's a defender, and he's beaten every striker in the league. | Ring round him, label CENTRE-BACK. Then the old screen scrolls down to its Team of the Season: he is the striker in it, ring round him. | REAL: the version of 8 Oct 2026 (b08c900ef), run again. A season it played by itself, nothing about him typed in | `:10240` ("Man City's Khusanov"). Centre-back in the game's own squad data |
| 12.4 | Which means you could score twenty-three as a striker and lose it to a man who's meant to be marking you. | Drawn top scorers list: YOU on 23 with the trophy, then he slides in above on 24 and takes it. | ILLUSTRATION: drawn, a what-if | 24 as above. 23 is only one goal fewer, not a real save |
| 17.9 | City didn't have a second real striker, so the squad builder called him one, and he scored like one. | Drawn striker places: Haaland, then nobody, then Khusanov, and his label turns from CB to ST. | ILLUSTRATION: drawn | `:10240`: "called him their second striker because no second real striker filled the slot"; "scored like one": `leagueSquads.ts:166` |
| 23.4 | Now a player keeps his own position, even when he's filling in. | The label turns back to CB, in green. | ILLUSTRATION: drawn | `:10240`: "A player now keeps his own position" |
| 27.1 | Run a season now and it's Igor Thiago on twenty-two, who actually plays up front. | Today's awards night, the whole phone first, then in. Igor Thiago walks up, lifts the trophy, then stops: ring, arrow, STRIKER. | REAL: today's game | MEASURED: one season played by today's game (seed 7, `build/film/sim.mts.txt`): Igor Thiago 22, Doku 17, Szoboszlai 15 |
| 32.6 | We checked nineteen seasons, and every winner's been a proper attacker. | 19 ticks, one per season. | ILLUSTRATION: drawn | `:10240`: "19 real-data seasons: every Golden Boot winner a real attacker" |
| 36.5 | So what should I fix next? | End card: the question, Discord, knowitball.co.uk. | Drawn | RUL-KIB-009 |
<!-- /table s2 -->

### Short 3: we forgot to draw the grass
<!-- table s3 -->
Day 157. 37.4 s with the guide voice.

| Time | Voice | On screen | Real? | Source |
|---|---|---|---|---|
| 0.0 | We built a goalkeeper mode and forgot to draw the grass. | The whole phone, then in: a full-stretch dive and save, over nothing. No pitch under him. | REAL: the version of 21 Sept 2026 (4f3ce12de), run again | Note 0.2, `lib/patchNotesData.ts:23008` ("grass — was silently never drawn at all") |
| 3.3 | Day one fifty-seven of building my football game, and we got told it looks like an ice rink. | The whole phone of that day: the bank, the stake, START SAVE STREAK, then a shot. The bug report pops up, word for word. | REAL: the version of 21 Sept 2026 (4f3ce12de), run again | `SESSION_LOG.md:418` ("i dont even see any green lol wheres the pitch it looks like im on an ice rink") |
| 8.5 | Look what he's standing on. There's meant to be a whole pitch under him. | Frozen. Ring round the keeper, arrow to the bare floor. | REAL: the version of 21 Sept 2026 (4f3ce12de), run again | `:23061`: "the whole fill, stripes, goal line, all of it, silently skipped drawing" |
| 12.2 | And when you dive for a ball, you can't even see your own goal line. | Mid-dive, stopped. Yellow dashes where the goal line should be. | REAL: the version of 21 Sept 2026 (4f3ce12de), run again | `:23061`, the goal line was part of what was skipped |
| 15.8 | To be fair, we had drawn it. It started five centimetres from the camera, and the camera ignores anything closer than thirty-five. | Drawn from the side: camera, pitch starting at 5 cm, everything under 35 cm ignored. | ILLUSTRATION: drawn | `:23059` (0.05 m in front of the camera); `SESSION_LOG.md:419` (the camera ignores anything nearer than 0.35 m) |
| 23.2 | So it skipped the whole pitch and never told us. | The whole pitch vanishes: SKIPPED. | ILLUSTRATION: drawn | `:23061`: "Nothing else on screen depended on it, so nothing else looked wrong" |
| 25.9 | Now the grass starts at the bottom of your screen. | The whole phone, the same moment in both games. The grass comes up from the bottom and the tag turns to NOW. | REAL: today's game | `SESSION_LOG.md:419`: the near edge now lands "on the canvas's own bottom row" |
| 28.7 | Same shot, same dive, and he's finally got something to land on. | The same shot and the same dive, on grass. Save. | REAL: today's game | MEASURED: same shot (aimed 1.62 m left, 10 cm up), struck on frame 130 and saved on frame 168 in both clips. The game's own shot picker, same seed |
| 33.0 | Go on then, what should I fix next? | End card: the question, Discord, knowitball.co.uk. | Drawn | RUL-KIB-009 |
<!-- /table s3 -->

## Every sound, and what it belongs to
No whooshes, dings or music. Each sound is the game's own file (`public/sfx/`) on something you can see. The crowd is only under real match pictures, and very low.

<!-- sounds -->
| Short | Time | Sound | What it belongs to |
|---|---|---|---|
| 1 | 0.00 | `kick-hard` | first long shot is struck |
| 1 | 0.53 | `match-pass` | it hits his own man |
| 1 | 1.85 | `kick-hard` | second long shot is struck |
| 1 | 2.02 | `match-pass` | it hits his own man |
| 1 | 8.04 | `kick-hard` | the main shot is struck |
| 1 | 11.67 | `kick-hard` | the same shot again |
| 1 | 12.27 | `match-pass` | it hits his own man |
| 1 | 20.56 | `kick-hard` | today's long shot is struck |
| 1 | 26.23 | `goal-net` | the ball goes in the net |
| 1 | 26.28 | `crowd-cheer-stadium` | the crowd, on the goal |
| 1 | 0.0 to 27.5 | `match-crowd`, very low | the real match picture is up |
| 2 | 0.00 | `match-crowd` | a cheer. Ours: the old screen was silent |
| 2 | 27.08 | `match-crowd` | the same cheer, the same night again |
| 3 | 0.40 | `kick-hard` | the shot is struck |
| 3 | 2.02 | `keeper-save` | the full-stretch save |
| 3 | 12.77 | `kick-hard` | the shot is struck |
| 3 | 30.71 | `kick-hard` | the same shot is struck |
| 3 | 31.93 | `keeper-save` | the save |
| 3 | 32.06 | `crowd-cheer-small` | the crowd, on the save |
| 3 | 0.0 to 15.8 | `match-crowd`, very low | the real match picture is up |
| 3 | 25.9 to 33.0 | `match-crowd`, very low | the real match picture is up |
<!-- /sounds -->

## Post caption and pinned comment
Ready to paste in `kit/upload.md`, with the YouTube titles and tags. Both end with the Discord link (RUL-KIB-009).

<!-- captions -->
**Short 1, caption:** You hit a long shot, it's a good one, and your own player is stood in the way of it. That was one in three long shots in the football game I'm making. He moves now. Should your own man ever be able to block your shot, or is that just football? discord.gg/4kvXDZRBnh

**Short 1, pinned comment:** Long shots are sorted. From a tight angle he's still in the way one time in 80. What should I fix next? discord.gg/4kvXDZRBnh

**Short 2, caption:** 24 goals, Golden Boot, and he's a centre-back. It happened in the football game I'm making. You could score 23 up front all season and lose it to the man marking you. Which real defender would get the most goals if you stuck him up front for a year? discord.gg/4kvXDZRBnh

**Short 2, pinned comment:** Checked 19 seasons since and it's an attacker every time. Which defender are you sticking up front? discord.gg/4kvXDZRBnh

**Short 3, caption:** You dive full stretch, you make the save, and there's no pitch to land on. We built a whole goalkeeper mode and forgot to draw the grass. The bug report said it looked like an ice rink. What feels better, a full-stretch save or a goal? discord.gg/4kvXDZRBnh

**Short 3, pinned comment:** The grass is in. Would you go in goal, or are you always up front? discord.gg/4kvXDZRBnh
<!-- /captions -->

## Careful with
- **34% is long shots only.** Never say "one in three of my shots".
- **1 in 80 is tight angles only**, and it is still there.
- **The 24-goal season is Mikey's playtest.** We could not make it happen again, so that screen is an illustration and says so.
- **The "ice rink" words are ours**, from our own bug report. Do not say a player or a fan said it.
