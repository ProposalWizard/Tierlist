# Compare: final/silent.mp4 against ref-wc-imperialism/video.mp4

Made by `scripts/screen-video/compare.py` (measure.py v2). FLAG = ours is more than 25% off the reference (and past a small floor).

Reference: `ref-wc-imperialism/video.mp4`, 18.7 min. Ours: `final/silent.mp4`, 26.6 min.
Also shown (not used for flags): `ref-pp-wc-imperialism/video.mp4`.

**Gate: FAIL: 9 measures more than 25% off.** Fix each flag, or write next to it why we differ on purpose.

| Flag | How ours differs |
|---|---|
| Motion inside shots, mean | LESS MOVEMENT inside shots (-31%) |
| Near-static looks (share) | MORE STILL PICTURES (+198%) |
| Near-black looks (share) | fewer near-black frames (-98%) |
| Colour strength (chroma) | stronger colour (+36%) |
| Face on screen (share of seconds) | LESS FACE (-98%) |
| Big face, 30%+ of height (share) | LESS BIG FACE (-98%) |
| Face size, % of frame | SMALLER FACE (-38%) |
| Text area, % of frame (heuristic) | more text (+823%) |
| Frames with text (heuristic) | more text frames (+144%) |

## Every measure

| Measure | Reference | ref-pp-wc-imperialism | Ours | | Note |
|---|---|---|---|---|
| **Pace** | | | | |
| Cuts per minute | 25.73 | 23.41 | 28.5 | ok | within 25% |
| Jumps per minute (cuts + in-place changes) | 26.16 | 24.77 | 28.99 | ok | within 25% |
| Shot length, median (s) | 1.8 | 2 | 1.7 | ok | within 25% |
| Shot length, 75th pct (s) | 2.85 | 3.3 | 2.4 | ok | within 25% |
| Look changes per minute | 24.4 | 23.18 | 28.09 | ok | within 25% |
| Same-look cuts (share) | 0.052 | 0.01 | 0.015 | ok | within 25% |
| Same-look run, median (s) | 1.95 | 2.1 | 1.7 | ok | within 25% |
| Time in 3+ same-look runs | 0.002 | 0.005 | 0.003 | ok | within 25% |
| **Motion** | | | | |
| Motion inside shots, mean | 0.029 | 0.036 | 0.02 | FLAG | LESS MOVEMENT inside shots (-31%) |
| Motion, median shot | 0.02 | 0.035 | 0.023 | ok | within 25% |
| Near-static looks (share) | 0.099 | 0.117 | 0.295 | FLAG | MORE STILL PICTURES (+198%) |
| Frozen shots (share) | 0.062 | 0.048 | 0.08 | ok | within 25% |
| **Light and colour** | | | | |
| Brightness, median | 0.424 | 0.406 | 0.441 | ok | within 25% |
| Brightness, darkest 10% | 0.277 | 0.24 | 0.331 | ok | within 25% |
| Near-black looks (share) | 0.057 | 0.118 | 0.001 | FLAG | fewer near-black frames (-98%) |
| Brightness, brightest channel (HSV V) | 0.588 | 0.491 | 0.675 | ok | within 25% |
| Colour strength (chroma) | 0.233 | 0.246 | 0.316 | FLAG | stronger colour (+36%) |
| Saturation (HSV) | 0.433 | 0.511 | 0.469 | ok | within 25% |
| Contrast | 0.167 | 0.13 | 0.147 | ok | within 25% |
| **Faces and text** | | | | |
| Face on screen (share of seconds) | 0.437 | 0.217 | 0.008 | FLAG | LESS FACE (-98%) |
| Big face, 30%+ of height (share) | 0.203 | 0.042 | 0.004 | FLAG | LESS BIG FACE (-98%) |
| Face size, % of frame | 7.87 | 4.08 | 4.86 | FLAG | SMALLER FACE (-38%) |
| Text area, % of frame (heuristic) | 0.47 | 0.38 | 4.34 | FLAG | more text (+823%) |
| Frames with text (heuristic) | 0.354 | 0.376 | 0.864 | FLAG | more text frames (+144%) |

## Colours

Reference: `#4b5832` 21% · `#eaf1e9` 20% · `#c18e6d` 17% · `#5c863d` 15% · `#242631` 15% · `#6369ab` 13%

Ours: `#544d82` 24% · `#6f82c9` 20% · `#61795a` 16% · `#3c3d39` 15% · `#5b5dd0` 14% · `#aab5b8` 11%

## Through the video, in tenths

Each tenth of each video: median brightness, mean motion, cuts per minute.

| Tenth | Ref from | Ref bright | Ours bright | Ref motion | Ours motion | Ref cuts/min | Ours cuts/min |
|---|---|---|---|---|---|---|---|
| 1 | 0:00 / 0:00 | 0.48 | 0.46 | 0.037 | 0.016 | 33 | 15 |
| 2 | 1:52 / 2:39 | 0.53 | 0.43 | 0.029 | 0.027 | 25 | 35 |
| 3 | 3:44 / 5:19 | 0.59 | 0.44 | 0.036 | 0.028 | 36 | 38 |
| 4 | 5:37 / 7:58 | 0.44 | 0.44 | 0.029 | 0.017 | 22 | 30 |
| 5 | 7:29 / 10:38 | 0.52 | 0.43 | 0.019 | 0.025 | 32 | 36 |
| 6 | 9:22 / 13:18 | 0.40 | 0.42 | 0.022 | 0.028 | 29 | 40 |
| 7 | 11:14 / 15:57 | 0.40 | 0.44 | 0.025 | 0.020 | 20 | 25 |
| 8 | 13:06 / 18:37 | 0.42 | 0.44 | 0.030 | 0.022 | 22 | 28 |
| 9 | 14:59 / 21:16 | 0.34 | 0.43 | 0.033 | 0.018 | 21 | 28 |
| 10 | 16:51 / 23:56 | 0.42 | 0.44 | 0.038 | 0.006 | 17 | 12 |

## Longest same-look runs

Reference: 11:19-11:40 (1 shots); 3:08-3:22 (1 shots); 17:23-17:36 (1 shots); 18:21-18:32 (1 shots); 2:06-2:17 (1 shots)

Ours: 25:47-26:36 (1 shots); 24:57-25:28 (1 shots); 23:54-24:24 (1 shots); 1:31-1:56 (1 shots); 16:10-16:30 (1 shots)

## Matched moments

![matched moments](.recordings/ucl-imperialism/video/compare-v2-strip.jpg (not in git))

Frames at the same share of each video (5%, 15% ... 95%). Reference above, ours below.

## How each is measured

- Cuts: the picture is replaced (colour-histogram change between looks 0.1 s apart, or a big sudden jump); changes within 0.3 s are one cut.
- Jumps: cuts plus any sudden change in place against still neighbours (a card swapped on the same background, a caption on).
- Same look: the frame's outer ring (the background) barely changes across a cut (e.g. goal cards on one dark stadium).
- Motion: mean pixel change per 0.1 s inside a shot, cuts and jumps left out. Near-static: under 0.004.
- Brightness: luma 0 to 1. Colour strength: max minus min of R, G, B. Contrast: spread of luma in a frame.
- Faces: OpenCV Haar frontal face (haarcascade_frontalface_default), 1 look per second, 480x270. Frontal faces only.
- Text: a heuristic, edge blobs shaped like text lines.

## Why each remaining flag differs (17 Dec 2026)

Ours = the practice cut with every 3D slot filled (176 clips, new 3D camera pass), measured on final/silent.mp4.

| Flag | Why |
|---|---|
| Motion inside shots, mean (0.020 v 0.029) | Facecam placeholders. The YOUR CALL, REACT and OUTRO screens are 21% of the runtime and show a still silhouette (93% near-static). Leave them out and ours is 0.026 (MEASURED per second). Harry's real face goes on those screens. |
| Near-static looks (29.5% v 9.9%) | The same placeholders. Leave them out and ours is 5.6% (MEASURED per second). Still open: the rule cards' text half (33% near-static) and minute 1-2 of the opening (55%, the rules plus the first call). |
| Near-black looks (0.1% v 5.7%) | We are brighter on purpose (Harry: "dull colours"). Median brightness 0.44 v 0.42 is within range. |
| Colour strength (+36%) | The UCL palette (blue-violet boards, club colours). Saturation is within range. |
| Face measures (3) | No real face yet: the silhouette is a placeholder. The plan puts a face on screen 91% of the runtime: full screen 20%, corner box 71%. Pazjor: full screen 15%, corner 15%, cut-out 9% (SEEN, 112 frames). |
| Text (2) | A graphic-led war video: board labels, the scorebug, name bars and the practice band are on most frames. The heuristic counts all of them. |
