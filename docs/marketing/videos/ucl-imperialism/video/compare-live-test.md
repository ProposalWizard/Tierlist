# Compare: live-test/test.mp4 against ref-wc-imperialism/video.mp4

Made by `scripts/screen-video/compare.py` (measure.py v2). FLAG = ours is more than 25% off the reference (and past a small floor).

Reference: `ref-wc-imperialism/video.mp4`, 18.7 min. Ours: `live-test/test.mp4`, 0.3 min.
Also shown (not used for flags): `ref-pp-wc-imperialism/video.mp4`.

**Gate: FAIL: 19 measures more than 25% off.** Fix each flag, or write next to it why we differ on purpose.

| Flag | How ours differs |
|---|---|
| Cuts per minute | slower cutting (-77%) |
| Jumps per minute (cuts + in-place changes) | LESS HAPPENS: fewer changes of any kind (-54%) |
| Shot length, median (s) | shots held longer (+122%) |
| Shot length, 75th pct (s) | long shots longer (+198%) |
| Look changes per minute | the look changes less: cuts feel slower (-75%) |
| Same-look cuts (share) | fewer same-look cuts (-100%) |
| Same-look run, median (s) | one look stays up longer (+105%) |
| Motion inside shots, mean | LESS MOVEMENT inside shots (-49%) |
| Near-static looks (share) | MORE STILL PICTURES (+76%) |
| Frozen shots (share) | fewer frozen shots (-100%) |
| Brightness, darkest 10% | darkest frames lighter (+41%) |
| Near-black looks (share) | fewer near-black frames (-100%) |
| Colour strength (chroma) | stronger colour (+85%) |
| Saturation (HSV) | more saturated (+36%) |
| Face on screen (share of seconds) | LESS FACE (-100%) |
| Big face, 30%+ of height (share) | LESS BIG FACE (-100%) |
| Face size, % of frame | SMALLER FACE (-100%) |
| Text area, % of frame (heuristic) | more text (+330%) |
| Frames with text (heuristic) | more text frames (+182%) |

## Every measure

| Measure | Reference | ref-pp-wc-imperialism | Ours | | Note |
|---|---|---|---|---|
| **Pace** | | | | |
| Cuts per minute | 25.73 | 23.41 | 6 | FLAG | slower cutting (-77%) |
| Jumps per minute (cuts + in-place changes) | 26.16 | 24.77 | 12 | FLAG | LESS HAPPENS: fewer changes of any kind (-54%) |
| Shot length, median (s) | 1.8 | 2 | 4 | FLAG | shots held longer (+122%) |
| Shot length, 75th pct (s) | 2.85 | 3.3 | 8.5 | FLAG | long shots longer (+198%) |
| Look changes per minute | 24.4 | 23.18 | 6 | FLAG | the look changes less: cuts feel slower (-75%) |
| Same-look cuts (share) | 0.052 | 0.01 | 0 | FLAG | fewer same-look cuts (-100%) |
| Same-look run, median (s) | 1.95 | 2.1 | 4 | FLAG | one look stays up longer (+105%) |
| Time in 3+ same-look runs | 0.002 | 0.005 | 0 | ok | within 25% |
| **Motion** | | | | |
| Motion inside shots, mean | 0.029 | 0.036 | 0.015 | FLAG | LESS MOVEMENT inside shots (-49%) |
| Motion, median shot | 0.02 | 0.035 | 0.015 | ok | within 25% |
| Near-static looks (share) | 0.099 | 0.117 | 0.174 | FLAG | MORE STILL PICTURES (+76%) |
| Frozen shots (share) | 0.062 | 0.048 | 0 | FLAG | fewer frozen shots (-100%) |
| **Light and colour** | | | | |
| Brightness, median | 0.424 | 0.406 | 0.425 | ok | within 25% |
| Brightness, darkest 10% | 0.277 | 0.24 | 0.39 | FLAG | darkest frames lighter (+41%) |
| Near-black looks (share) | 0.057 | 0.118 | 0 | FLAG | fewer near-black frames (-100%) |
| Brightness, brightest channel (HSV V) | 0.588 | 0.491 | 0.696 | ok | within 25% |
| Colour strength (chroma) | 0.233 | 0.246 | 0.431 | FLAG | stronger colour (+85%) |
| Saturation (HSV) | 0.433 | 0.511 | 0.591 | FLAG | more saturated (+36%) |
| Contrast | 0.167 | 0.13 | 0.141 | ok | within 25% |
| **Faces and text** | | | | |
| Face on screen (share of seconds) | 0.437 | 0.217 | 0 | FLAG | LESS FACE (-100%) |
| Big face, 30%+ of height (share) | 0.203 | 0.042 | 0 | FLAG | LESS BIG FACE (-100%) |
| Face size, % of frame | 7.87 | 4.08 | 0 | FLAG | SMALLER FACE (-100%) |
| Text area, % of frame (heuristic) | 0.47 | 0.38 | 2.02 | FLAG | more text (+330%) |
| Frames with text (heuristic) | 0.354 | 0.376 | 1 | FLAG | more text frames (+182%) |

## Colours

Reference: `#4b5832` 21% · `#eaf1e9` 20% · `#c18e6d` 17% · `#5c863d` 15% · `#242631` 15% · `#6369ab` 13%

Ours: `#246fd6` 27% · `#343e83` 19% · `#665c6b` 17% · `#867791` 15% · `#61abe3` 12% · `#819385` 10%

## Through the video, in tenths

Each tenth of each video: median brightness, mean motion, cuts per minute.

| Tenth | Ref from | Ref bright | Ours bright | Ref motion | Ours motion | Ref cuts/min | Ours cuts/min |
|---|---|---|---|---|---|---|---|
| 1 | 0:00 / 0:00 | 0.48 | 0.43 | 0.037 | 0.005 | 33 | 0 |
| 2 | 1:52 / 0:02 | 0.53 | 0.44 | 0.029 | 0.005 | 25 | 0 |
| 3 | 3:44 / 0:04 | 0.59 | 0.38 | 0.036 | 0.036 | 36 | 30 |
| 4 | 5:37 / 0:06 | 0.44 | 0.41 | 0.029 | 0.011 | 22 | 30 |
| 5 | 7:29 / 0:08 | 0.52 | 0.42 | 0.019 | 0.023 | 32 | 0 |
| 6 | 9:22 / 0:10 | 0.40 | 0.42 | 0.022 | 0.025 | 29 | 0 |
| 7 | 11:14 / 0:12 | 0.40 | 0.42 | 0.025 | 0.013 | 20 | 0 |
| 8 | 13:06 / 0:14 | 0.42 | 0.44 | 0.030 | 0.022 | 22 | 0 |
| 9 | 14:59 / 0:16 | 0.34 | 0.42 | 0.033 | 0.004 | 21 | 0 |
| 10 | 16:51 / 0:18 | 0.42 | 0.43 | 0.038 | 0.006 | 17 | 0 |

## Longest same-look runs

Reference: 11:19-11:40 (1 shots); 3:08-3:22 (1 shots); 17:23-17:36 (1 shots); 18:21-18:32 (1 shots); 2:06-2:17 (1 shots)

Ours: 0:07-0:20 (1 shots); 0:00-0:04 (1 shots); 0:04-0:07 (1 shots)

## Matched moments

![matched moments]((strip kept in .recordings))

Frames at the same share of each video (5%, 15% ... 95%). Reference above, ours below.

## How each is measured

- Cuts: the picture is replaced (colour-histogram change between looks 0.1 s apart, or a big sudden jump); changes within 0.3 s are one cut.
- Jumps: cuts plus any sudden change in place against still neighbours (a card swapped on the same background, a caption on).
- Same look: the frame's outer ring (the background) barely changes across a cut (e.g. goal cards on one dark stadium).
- Motion: mean pixel change per 0.1 s inside a shot, cuts and jumps left out. Near-static: under 0.004.
- Brightness: luma 0 to 1. Colour strength: max minus min of R, G, B. Contrast: spread of luma in a frame.
- Faces: OpenCV Haar frontal face (haarcascade_frontalface_default), 1 look per second, 480x270. Frontal faces only.
- Text: a heuristic, edge blobs shaped like text lines.
