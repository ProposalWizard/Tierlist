# The filter, made again (Harry, 31 Dec 2026)
The gold bar filter shorts were our best of Aug to Oct 2025 (Arsenal relegated 187K, Liverpool 175K). `filter_*` makes them again: same question, "????", bar, funnel, year,
streamers and running table, with Harry's own ElevenLabs voice. Layout measured off the YouTube stills; the speed ramp is a best guess (YouTube refused the page, nobody has checked it against an original).
1. `filter_sim.py 0 4000` finds games that end well. 2. `filter_jobs.py` writes `jobs/fNN.json` (the 20 best, in order of views). 3. `filter.py jobs/fNN.json` draws. 4. `filter_sound.py fNN` voice + sound. 5. `filter_cover.py fNN`.
Films land in `.recordings/coin/filter/`. `sim.py`, `draw.py`, `voice.py`: an arcade version with drums and flippers and a face behind it (not used).
AI face: Harry said the first test (Intone) was "too ai looking"; five other models tried 31 Dec, his pick goes here.

## Voice, from 31 Dec 2026 (Harry)
"there should never be a gap in talking it should be constant talking throughout, the whisper at the start isn't needed and the voice should speed ramp with the video - also slow down on key moments where it's close to going in - worst case i'll record the voice"
- `filter_talk.py go f01` reads one unbroken commentary (clone G, eleven_v4, RUL-KIB-023; no low voice or whisper notes), picks the lines that fit each stretch, and bends it with the picture's speed. Then `filter.py jobs/f01.json` draws and `filter_talk.py mix f01` mixes. No dip over 0.12 s allowed.
- The job needs a `talk` block (see `jobs/f01.json`), a drop from `pick.py` (17 to 29 s, 2 or 3 near misses), `fast` about 2.2, `slow` .38.
- f02 to f20 still have the old separate lines: move them over once Harry likes f01. `filter_sound.py` go() is the old way.

## The series (Harry, 31 Dec 2026)
"the video is based on comments with lot's of likes so we pop up a comment saying do x team (can use real ones when we have) then we need captions - around 50% through the video has to say make sure to follow if you haven't, and then at the end we need the current league 'table' ... we can make this a series and yeah maybe some niche jokes about recent things"
- `series.json`: one running table per competition. Add `[club, year, badge]` once a video is made; the end table reads it.
- Job extras: `table_of`, `comments` (real ones only, likes only when real: `.recordings/coin/comments/c.json`, 326 of ours), lines starting `@c2`, `@follow`, `@table` time the pictures, `{y}` / `{2112}` say a year and show it as a number.
- Jokes: check the story and its date first.
- `filter_series.py` writes the jobs for a whole batch (clubs, comments, jokes in `V`); order inside a table is the order they must go out, because each end table shows the clubs before it.
- Hub: series name is `The Filter: <table>`; shorts 592 and 595 to 620.
- `ORDER.md` is the posting order for all 40 Premier League ones. `filter_pl.py` wrote the last 29 (comments from `.recordings/coin/comments/all.json`).
