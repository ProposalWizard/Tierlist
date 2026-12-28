# From raw files to first cut (v77)

Work in `docs/marketing/videos/v77-gpt-vs-claude-fm27/edit/`.

**The one command, once the files are in one folder:**
```
nice -n 10 python3 cut.py day FOLDER
```
It does steps 2 to 7 and 10 below and makes the first full cut, the short, and one picture of each. On the TEST day (126 minutes of footage, 25 Dec 2026) it took 30 minutes on one core of a busy machine, plus about 7 the first time, when it has to listen to everything. A real day is about 205 minutes of footage for a 16-minute film: reckon an hour. A blank in `results.json` shows as stripes with a question mark. Fill it in and run the same command again: what you changed by hand stays.

| # | Do this | What it does | Time |
|---|---|---|---|
| 1 | Fill in `results.json`. Then `python3 results.py count claude.zip chatgpt.zip`, then `python3 results.py` | Counts the lines of code. Then prints every blank left, the totals, and anything that does not add up. Never type a total. Last film's winner goes in `_shared/series.json`. | your typing |
| 2 | `python3 cut.py in FOLDER` | Lists every raw file: OBS, DJI or judge, start time, length. No room for the files? Put their links in `links.txt`, one a line, and use that instead of FOLDER. Links die after an hour: make new ones, run it again, nothing you typed is lost. | 8 s |
| 3 | `python3 cut.py words` | Listens to every file once. | 8 min the first time, then only new files |
| 4 | `python3 cut.py plan` | Finds every line, keeps the last clean take, writes `timeline.json`. Read what it prints under TO LOOK AT. | 1 to 2½ min |
| 5 | `python3 cut.py check`, then `python3 cut.py captions` | Length, first game before 1:30, longest wait for something new, still menus, missing lines, blanks, and what he says against `results.json`. Then every caption: read them once, names can be heard wrong. | 1 min |
| 6 | `python3 cut.py render --draft` | The whole cut, small and quick. **This is the first cut.** `python3 cut.py sheet` puts all of it on one picture. | 12 min on the whole machine, 16 to 22 on one core |
| 7 | `python3 cut.py listen` | Hears the finished cut and lists any line that is cut off or missing. | 3 min |
| 8 | Change `timeline.json`, then 5 and 6 again | Only the clips you touched are drawn again. | 6 min for 13 clips |
| 9 | `python3 cut.py render --final` | Full size. It refuses if there is a blank, a missing line, a TEST value or a number that does not agree. | Not yet run on a whole film. From a 74 s piece: about 5 times the film's length, so 75 to 85 min |
| 10 | `python3 cut.py short` | The 30-second upright short, from the same files (`--again` finds its moments again). **Then open `short-click.png`:** the second game's answer must not be on the left half. | 3 to 6 min |

The cuts land in `.recordings/v77-gpt-vs-claude-fm27/cuts/`.

## Changing it by hand
`timeline.json` has one clip a line, in playing order. The order, target length and reason of each part are at the top. `short.json` works the same way.
- **Move or drop a clip:** move its line, or add `"skip": true`. **Longer:** change `secs`. **Start later:** change `from`.
- **Wrong word in a caption:** add `"fix": {"Floor": "Claude"}` to that clip.
- **Zoom:** `"zoom": [[0, "wide"], [2.1, "claude"]]`, or a box: `[1.5, [600, 300, 640]]` = left, top, width. It already tries to show whole windows and cut no words, but on a still menu it is guessing. To find a box: `python3 cut.py still 1:23 --raw` gives the OBS picture with a ruler on it.
- **Wrong take:** in `takes.json`, `"best": {"L2": "obs-1300 04:12"}`, then `python3 cut.py plan --again`.
- **It asks for a MARK:** type the file and time in `takes.json` under `marks` (round starts, whose game, same shot, goal), then plan again.
- **One picture:** `cut.py still 1:23`. **One part:** `cut.py render --part judges`. **One stretch:** `cut.py render --range 1:00-2:10`.
- **The short stops too late or too early:** type the time of the click in `takes.json` (marks, short, click2), then `python3 cut.py short --again`. `python3 cut.py short --final` will not run until someone has typed that time.

## What Harry hands over
1. **Every OBS file**, as MP4, 1080p, with the date and time OBS puts in the name. The upload page refuses MKV.
2. **The DJI clips** (keep "DJI" in the name), voice-over lines too, the short's two lines (SH1, SH2) included.
3. **Three judge clips**, with `mikey`, `leo` or `mate` in the name.
4. **The two game zips.**
5. **Text, copied and pasted:** the final prompt, what ChatGPT changed, both last messages.
6. **One photo of the score sheet:** minutes for each AI in each round, messages sent to each, three complaints each (seven words at most) and which got fixed, 8 passes or fails per game, all 22 results with scores, final place and points, the judges' marks and guesses, which game was A, which game he did first.

**Say out loud on the day, or someone has to find it by hand:** "Three. Two. One." as every round starts. "This is Claude's game" or "This is ChatGPT's game" each time one comes on. "Same shot. Round one." before the hands-off ten seconds. Fluffed a line? Stop, wait a second, say the whole line again.

## Trying it without footage
`python3 test_day.py` makes a pretend day, then add `--test` to steps 2 to 7 and 10. `python3 cards.py --test` draws every card. Everything made this way carries the TEST stamp, and nothing from it can get into the real cut.
