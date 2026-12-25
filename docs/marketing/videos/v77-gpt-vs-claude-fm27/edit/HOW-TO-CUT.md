# From raw files to first cut (v77)

Run everything in `docs/marketing/videos/v77-gpt-vs-claude-fm27/edit/`, one at a time, with `nice -n 10` in front.
Times are from the TEST day on 25 Dec 2026, on a busy machine (@@LOAD@@).

| # | Do this | What it does | Time |
|---|---|---|---|
| 1 | Fill in `results.json`, then `python3 results.py` | Prints every blank left, the totals, and anything that does not add up. Never type a total. | your typing |
| 2 | `python3 cut.py in FOLDER` | Lists every raw file: OBS, DJI or judge, start time, length. No room for the files? Put their links in `links.txt`, one a line, and use that instead of FOLDER. | @@IN@@ |
| 3 | `python3 cut.py words` | Listens to every file once. | @@WORDS@@ |
| 4 | `python3 cut.py plan` | Finds every line, keeps the last clean take, writes `timeline.json`. Read what it prints under TO LOOK AT. | @@PLAN@@ |
| 5 | `python3 cut.py check` | Length, first game before 1:30, longest wait for something new, missing lines, blanks, and what he says against `results.json`. | @@CHECK@@ |
| 6 | `python3 cut.py render --draft` | The whole cut, small and quick. **This is the first cut.** | @@DRAFT@@ |
| 7 | `python3 cut.py listen` | Hears the finished cut and lists any line that is cut off or missing. | @@LISTEN@@ |
| 8 | Change `timeline.json`, then 5 and 6 again | Only the clips you touched are drawn again. | seconds |
| 9 | `python3 cut.py render --final` | Full size. It refuses if there is a blank, a missing line, a TEST value or a number that does not agree. | @@FINAL@@ |

The cuts land in `.recordings/v77-gpt-vs-claude-fm27/cuts/`.

## Changing the cut by hand
`timeline.json` has one clip a line, in playing order, with the reason and target length of each part at the top.
- **Move or drop a clip:** move its line, or add `"skip": true`.
- **Longer or shorter:** change `secs`. **Start later:** change `from`.
- **Zoom:** `"zoom": [[0, "wide"], [2.1, "claude"]]`, or a box: `[1.5, [600, 300, 640]]` = left, top, width on the OBS picture.
- **Wrong take:** in `takes.json`, `"best": {"L2": "obs-1300 04:12"}`, then `python3 cut.py plan --again`.
- **It asks for a MARK:** type the file and time in `takes.json` under `marks`, then plan again.
- **One picture:** `python3 cut.py still 1:23`. **One part:** `render --part judges`. **One stretch:** `render --range 1:00-2:10`.

## What Harry hands over
1. **Every OBS file**, as MP4, 1080p, with the date and time OBS puts in the name. The upload page refuses MKV.
2. **The DJI clips** (keep "DJI" in the name), voice-over lines too.
3. **Three judge clips**, with `mikey`, `leo` or `mate` in the name.
4. **Text, copied and pasted:** the final prompt, what ChatGPT changed, both last messages.
5. **One photo of the score sheet:** minutes for each AI in each round, three complaints each (seven words at most), 8 passes or fails per game, all 22 results with scores, final place and points, the judges' marks and guesses, which game was A, which game he did first.

**Say out loud on the day, or someone has to find it by hand:** "Three. Two. One." as every round starts. "This is Claude's game" or "This is ChatGPT's game" each time one comes on. Fluffed a line? Stop, wait a second, say the whole line again.

## Trying it without footage
`python3 test_day.py` makes a pretend day, then add `--test` to steps 2 to 7. `python3 cards.py --test` draws every card. Everything made this way carries the TEST stamp, and nothing from it can get into the real cut.
