# Compare: final/practice-full.mp4 against ref-wc-imperialism/video.mp4

Made by `scripts/screen-video/compare.py` (measure.py v2). FLAG = ours is more than 25% off the reference (and past a small floor).

Reference: `ref-wc-imperialism/video.mp4`, 18.7 min. Ours: `final/practice-full.mp4`, 26.7 min.
Also shown (not used for flags): `ref-pp-wc-imperialism/video.mp4`.

**Gate: FAIL: 9 measures more than 25% off.** Fix each flag, or write next to it why we differ on purpose.

| Flag | How ours differs |
|---|---|
| Motion inside shots, mean | LESS MOVEMENT inside shots (-38%) |
| Near-static looks (share) | MORE STILL PICTURES (+301%) |
| Near-black looks (share) | fewer near-black frames (-98%) |
| Colour strength (chroma) | stronger colour (+34%) |
| Face on screen (share of seconds) | LESS FACE (-99%) |
| Big face, 30%+ of height (share) | LESS BIG FACE (-100%) |
| Face size, % of frame | SMALLER FACE (-60%) |
| Text area, % of frame (heuristic) | more text (+726%) |
| Frames with text (heuristic) | more text frames (+166%) |

## Every measure

| Measure | Reference | ref-pp-wc-imperialism | Ours | | Note |
|---|---|---|---|---|
| **Pace** | | | | |
| Cuts per minute | 25.73 | 23.41 | 26.94 | ok | within 25% |
| Jumps per minute (cuts + in-place changes) | 26.16 | 24.77 | 27.09 | ok | within 25% |
| Shot length, median (s) | 1.8 | 2 | 1.7 | ok | within 25% |
| Shot length, 75th pct (s) | 2.85 | 3.3 | 2.3 | ok | within 25% |
| Look changes per minute | 24.4 | 23.18 | 25.85 | ok | within 25% |
| Same-look cuts (share) | 0.052 | 0.01 | 0.04 | ok | within 25% |
| Same-look run, median (s) | 1.95 | 2.1 | 1.7 | ok | within 25% |
| Time in 3+ same-look runs | 0.002 | 0.005 | 0.048 | ok | within 25% |
| **Motion** | | | | |
| Motion inside shots, mean | 0.029 | 0.036 | 0.018 | FLAG | LESS MOVEMENT inside shots (-38%) |
| Motion, median shot | 0.02 | 0.035 | 0.024 | ok | within 25% |
| Near-static looks (share) | 0.099 | 0.117 | 0.397 | FLAG | MORE STILL PICTURES (+301%) |
| Frozen shots (share) | 0.062 | 0.048 | 0.09 | ok | within 25% |
| **Light and colour** | | | | |
| Brightness, median | 0.424 | 0.406 | 0.427 | ok | within 25% |
| Brightness, darkest 10% | 0.277 | 0.24 | 0.332 | ok | within 25% |
| Near-black looks (share) | 0.057 | 0.118 | 0.001 | FLAG | fewer near-black frames (-98%) |
| Brightness, brightest channel (HSV V) | 0.588 | 0.491 | 0.651 | ok | within 25% |
| Colour strength (chroma) | 0.233 | 0.246 | 0.313 | FLAG | stronger colour (+34%) |
| Saturation (HSV) | 0.433 | 0.511 | 0.467 | ok | within 25% |
| Contrast | 0.167 | 0.13 | 0.14 | ok | within 25% |
| **Faces and text** | | | | |
| Face on screen (share of seconds) | 0.437 | 0.217 | 0.004 | FLAG | LESS FACE (-99%) |
| Big face, 30%+ of height (share) | 0.203 | 0.042 | 0.001 | FLAG | LESS BIG FACE (-100%) |
| Face size, % of frame | 7.87 | 4.08 | 3.14 | FLAG | SMALLER FACE (-60%) |
| Text area, % of frame (heuristic) | 0.47 | 0.38 | 3.88 | FLAG | more text (+726%) |
| Frames with text (heuristic) | 0.354 | 0.376 | 0.943 | FLAG | more text frames (+166%) |

## Colours

Reference: `#4b5832` 21% · `#eaf1e9` 20% · `#c18e6d` 17% · `#5c863d` 15% · `#242631` 15% · `#6369ab` 13%

Ours: `#5776ca` 25% · `#3f4b8e` 20% · `#796472` 16% · `#3a3c38` 15% · `#9eb5c8` 13% · `#557f52` 11%

## Through the video, in tenths

Each tenth of each video: median brightness, mean motion, cuts per minute.

| Tenth | Ref from | Ref bright | Ours bright | Ref motion | Ours motion | Ref cuts/min | Ours cuts/min |
|---|---|---|---|---|---|---|---|
| 1 | 0:00 / 0:00 | 0.48 | 0.45 | 0.037 | 0.012 | 33 | 10 |
| 2 | 1:52 / 2:40 | 0.53 | 0.41 | 0.029 | 0.025 | 25 | 34 |
| 3 | 3:44 / 5:20 | 0.59 | 0.43 | 0.036 | 0.026 | 36 | 38 |
| 4 | 5:37 / 8:00 | 0.44 | 0.44 | 0.029 | 0.015 | 22 | 28 |
| 5 | 7:29 / 10:40 | 0.52 | 0.41 | 0.019 | 0.023 | 32 | 35 |
| 6 | 9:22 / 13:21 | 0.40 | 0.40 | 0.022 | 0.025 | 29 | 37 |
| 7 | 11:14 / 16:01 | 0.40 | 0.43 | 0.025 | 0.017 | 20 | 24 |
| 8 | 13:06 / 18:41 | 0.42 | 0.43 | 0.030 | 0.020 | 22 | 28 |
| 9 | 14:59 / 21:21 | 0.34 | 0.42 | 0.033 | 0.015 | 21 | 22 |
| 10 | 16:51 / 24:01 | 0.42 | 0.45 | 0.038 | 0.006 | 17 | 12 |

## Longest same-look runs

Reference: 11:19-11:40 (1 shots); 3:08-3:22 (1 shots); 17:23-17:36 (1 shots); 18:21-18:32 (1 shots); 2:06-2:17 (1 shots)

Ours: 0:47-1:31 (4 shots); 25:53-26:34 (1 shots); 25:03-25:34 (1 shots); 23:55-24:25 (1 shots); 1:31-1:56 (1 shots)

## Matched moments


(The matched-moments picture strip stays out of git: .recordings/ucl-imperialism/video/final/compare-v3-strip.jpg.)

## How each is measured

- Cuts: the picture is replaced (colour-histogram change between looks 0.1 s apart, or a big sudden jump); changes within 0.3 s are one cut.
- Jumps: cuts plus any sudden change in place against still neighbours (a card swapped on the same background, a caption on).
- Same look: the frame's outer ring (the background) barely changes across a cut (e.g. goal cards on one dark stadium).
- Motion: mean pixel change per 0.1 s inside a shot, cuts and jumps left out. Near-static: under 0.004.
- Brightness: luma 0 to 1. Colour strength: max minus min of R, G, B. Contrast: spread of luma in a frame.
- Faces: OpenCV Haar frontal face (haarcascade_frontalface_default), 1 look per second, 480x270. Frontal faces only.
- Text: a heuristic, edge blobs shaped like text lines.
