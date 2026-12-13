# The Knowitball look: the same across every video, static and cover (13 Dec 2026)

Each line is something Harry asked for or a Brain rule (code given). Copy from the scripts named; never redraw.

## Logo and frame
- Logo: only `kit2.brand_big(im, x1=<right edge>, y=<top>, icon=<px>, size=<px>)` from `docs/marketing/statics/kit2.py`
  (option D: ball-in-net icon + cream KNOWITBALL wordmark). RUL-KIB-012. Needs `.recordings/fonts/Poppins-ExtraBold.ttf`
  (google/fonts on GitHub, ofl/poppins).
- Size: video 1080x1920, 30 fps, H.264 + AAC (FACT-KIB-003). Statics 1080x1350 (4:5).
- Safe area for anything that must be read: x 64-940, y 270-1420 on 1080x1920 (FACT-KIB-019). Covers: keep the key
  things inside the middle 1080x1350, so a 4:5 or square grid crop still shows them.

## Type
- Headlines: heavy italic with a black drop, `fit_italic(text, size, colour, max_width, shadow=(0,0,0), sw=6..9)` in
  `docs/marketing/photo-posts/build.py` (font Anton). One word or line in a second colour (yellow).
- Numbers: Anton, big. Labels: Inter ExtraBold, small, capitals.

## Colours
- Base: near-black purple (16,4,26), white, yellow/gold (255,212,0) (#FFD400), red for "OUT" (255,70,90).
- A league video takes the league's own colours (v51: PL purple #37003C, green #00FF85, pink #FF2882, cyan #04F5FF);
  a club side takes the club's colours (squad value: City sky blue, Chelsea royal blue).
- One plain background colour beats a busy one (Harry, 12 Dec: "i like the plain background").

## Motion and pace
- Something moves on every frame (Harry, 12 Dec: "should be animated the whole time"). No slow intro: the music
  starts at its drop, the first event lands in the first second.
- Hook or question on screen at once; a comment prompt during the video ("COMMENT WHO WINS NOW!"). RUL-KIB-009.
- Show the result only after the thing completes (the winner's name appears when its bar is full).
- End: a winner card held about 4.5-5 s.

## Sound
- Our own v53 house track (132 bpm, A minor, `docs/marketing/videos/v53-every-city-chelsea/music.py`), never
  someone else's music. Events land on beats where we control the timing (squad value rows on every 2nd beat).
- Each event can play a NOTE of the song (a marimba/piano note from the chord sounding then; VSCO 2 CE samples, free,
  `tools/game-music/sampler.py`). That is what made the maze "satisfying".
- Every effect belongs to something on screen; no risers, whooshes, random dings, stock cheers. RUL-KIB-010.

## Pictures
- Real badges and player faces are fine in football-format videos (RUL-KIB-011). Faces: our own portraits
  (`tierlist-images/player-portraits/<sofifa_id>.png`) or YouTube thumbnails cut out with rembg `birefnet-general`
  and a white sticker outline.
- Statics (research in `docs/marketing/research/`): bright (average grey 100-135), 1-3 words, no question on the
  picture, a number on it, the player huge, a ring/arrow on what matters, yellow accent (cunha_variants.py scores this).
- Covers hide the answer (squad value shows €???M; the maze shows no winner).

## Words
- Captions: one question for comments, 3-5 hashtags; on YouTube the hashtags go in the description, not the title.
- Every number from a real source; say when a number has only one source.
