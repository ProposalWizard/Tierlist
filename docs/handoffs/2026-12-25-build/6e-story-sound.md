# Job 6e: the story's sound (places, objects, music)

Read first: `0-ground-rules.md`, `6-story-mode.md`, then the whole script once
(`npx tsx scripts/story-mode/read.mts lies all`). Load the `audio-design` skill. Then:
`lib/star/audioOut.ts` (the game's ONE audio output, and why: iPhones), `soundGate.ts`, `sfx.ts`, `sfxCatalog.ts`
(every file has a line there and shows on the Sound Board), `lib/star/cutscene/music.ts`, `tools/game-music/README.md`
(real orchestra recordings, CC0), `scripts/sfx/README` or the headers in `scripts/sfx/*.py` (sounds made in code).

Harry: "It has to be a movie-level amazing plot." Half of a film is its sound, and nobody else has this job.

## What to make

### 1. Places (loops you never notice until they stop)
One loop per place and weather, 12 to 20 seconds, seamless, quiet: the Rec in the rain (rain on grass and on a car roof
nearer the car, far traffic, a dog now and then), the Rec in the evening (birds, a distant ice-cream van), the cage at
night (hum of one lamp, a ball on wire far off, a train), the street at night, the bus stop (wet road, chip-shop
extractor), the kitchen (fridge, clock, rain on the window), the pub (low talk, glasses, a fruit machine), the car wash
(jet, drips, radio through a wall), the van (engine, wipers, rattling glovebox), the dressing room (pipes, studs on tile,
echo), the tunnel (a crowd through concrete), training ground (wind, far shouts), press room (hum, cameras), office,
lounge, canteen, car park. Matches: their own crowd per ground (a Sunday league line of twenty voices is not a stadium).
`[wait …]` in the script is silence in the talk, never in the place: the room goes on breathing. `[black]` cuts it dead.

### 2. Objects: every `[sound x]` in the script, plus what the directions imply
phone, text, bus, horn, thud, net, crowd, crowd-big, roar, chant-who-are-ya, scissors, cameras, paper, flush, car,
car-alarm, ref-knock. Then doors, a ball on a wall, boots in mud, tape being torn, the glovebox that will not shut, a
kettle. Footsteps under anyone who walks (four surfaces: mud, tile, wet road, carpet). Use the game's own recordings
where they are right already (whistle, kick, net, crowd). A crowd chant can be built from about thirty voices of the
offline Kokoro voice (`scripts/commentary/generate.py`), pitched, spread in time and put in a big space.

### 3. Music: one tune in two halves
The story is called Half Each, and the tune is too. Write an eight-bar melody anyone could hum: the first four bars ask,
the last four answer.
- **The first half is Jamie's**: a plain upright piano. **The second half is Marv's**: a clarinet, warm, a bit cheeky.
- In chapter 1 the first half is all you hear, and it stops where the answer should come. Marv's half turns up on its own
  when he is alone on screen. After the bus stop ("Say it.") they play over each other and clash. In the Rec again
  (chapter 6) each plays the other's half.
- The whole tune plays once, both instruments, only where the story earns it: endings `each` and `pair`. Ending `both`:
  whole, but on the piano alone. Ending `other`: the first half, and it stops. Ending `telly`: whole, tiny, out of the
  speaker of a television.
From that tune, eight short pieces at most: the first half alone (quiet scenes) · tension (a held low note and a clock,
for the lies) · the walk out (chapter 4) · the match under it (low, no tune) · the paper lands (one stab, then nothing) ·
Dad's confession (strings, barely there) · the Rec at golden hour · the endings. Most scenes have NO music: a film that
plays all the time says nothing. Say in one table which scenes do, and why. `[slow]` drops the music out for the big kick.

## How it is wired
- `lib/star/storyMode/sound.ts`: pure. `soundFor(sceneId, place, light, chapter)` → place loop + music or none;
  `soundOf("phone")` → file; volumes in decibels in one table. Test it: every scene has a place loop, every `[sound x]`
  in the script has a file, no file missing, nothing unused.
- `components/star/storyMode/storySound.ts`: plays it through `audioContext()` and the gate; crossfades places in about
  0.8 s; ducks music about 8 dB while words are up and lifts it back slowly; everything stops when the tab hides and when
  the story closes; obeys the game's sound switch and mute. The story's own music follows the sound switch (cut scenes
  have their own music: gameMusic.ts), not the "Game music" switch.
- The screens builder (6a) owns `ScenePlayer.tsx`: give them one hook with two calls (`scene(id)`, `cue(name)`), and
  message them how to put it in. Do not edit their files.
- One line per file in `sfxCatalog.ts` (group "Story mode") so Harry can hear and swap each one on the Sound Board.

## Size
Loops: mono, 64 kbps, 60 to 160 KB. Music: 96 kbps, up to 350 KB each. A whole chapter fetches at most 900 KB, only when
it opens; the story in all at most 5 MB. Nothing of it in the first download.

## Rights
Made in code by us, or from the CC0 library named in `tools/game-music/README.md`. Nothing else: no sound sites, no
samples "free for personal use". Write the licence note beside the files, as the other folders have.

## You cannot hear it: so measure it, and say so
Loudness of every file (LUFS) and peak, spectrogram pictures, the seam of each loop (no step, no gap), the whole of scene
1 rendered to one file with the words' timing. Nobody has heard it until Harry does: put a page of players on
`/star-story-mode-dev?page=sound` (every file, plus "scene 1 as it plays"), and say in the report which five he should
listen to first.

Commit on `wt-story-sound`. Music files last: places first, objects second, tune third, so there is something good early.
