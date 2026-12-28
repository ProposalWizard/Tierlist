> **ON HOLD 25 Dec 2026 (RUL-KIB-022).** This belongs to the dropped first cut of Episode 1. The plan is `docs/marketing/videos/DEVLOG-SERIES.md`.

# When Harry has filmed (Fri 8 Jan)

For the Claude chat that gets the files. One command puts him in the episode **and** in the short.
All the pictures are finished. Only his voice, his face and his match are missing, and each has a plain card in the cut until it comes.

## 1. Put his files on this machine
Into `.recordings/v66-ep1/from-harry/` (never into git). Look at each file for a few seconds and see which one is which:

| He films | Which lines | Word in the command |
|---|---|---|
| To camera | E02, E03, E03b, E10, E16, E17, E18, E18b, E19 | `--camera` |
| Voice only | E01, E04 to E09, E06b, E11 to E13 | `--voice` |
| His screen while he plays | E14, E15 | `--live` |
| His face while he plays | (the same match) | `--face` |

## 2. Cut only, and read the list
```
cd docs/marketing/videos/v66-series-ep0-trailer
python3 build/harry.py --camera <file> --voice <file> --live <file> --face <file>
```
- One long take is fine. He may fluff a line, stop for two seconds and say it again: the last good read wins.
- One file with everything in it: give the same file to `--camera` and `--voice`.
- Several files of one kind: write the word again, `--camera a.mp4 --camera b.mp4`.
- The list shows every line with **ok**, **CHECK** (listen to it) or **NOT HEARD** (it keeps the card).
- The match: it takes 10 seconds from "Okay. New career." and 65 seconds up to "That's the bit that annoys me." For other seconds: `--cut 6:02-6:14 --cut 21:30-22:35`.
- His face sits bottom right. If it covers something in the game: `--corner bl`, `tr` or `tl`.

## 3. Make both films
```
python3 build/make16.py          the episode
python3 build/make16.py short    the 9:16 short
```
Or add `--make` to the command in step 2. His versions are called `harry1`, `harry2`, and never write over the guide version.
A new line can be added any time: run step 2 with only that file, then step 3.

## 4. Look before it goes out
- The film's last lines say which lines are still the guide voice. **It must say "nothing".** The guide voice is not Harry and does not go out.
- Watch it once with sound. His read is slower than the guide voice, so every scene stretches to fit him.
- E03: he films it to camera, but the picture is JULY and TODAY side by side. Only his voice is used.
- E17 and E18 are only his to agree to (`FILM.md`). If he skips one, take its card out: delete `card("E17")` or `card("E18")` from the last line of `build/scenes16.py`. Without E18, "We'll fix one" goes out of the description too (`upload.md`).
- The end screen (last 9 seconds) has two empty frames for YouTube's own buttons.
