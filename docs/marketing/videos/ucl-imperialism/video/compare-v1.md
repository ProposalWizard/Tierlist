# Compare: video/animatic.mp4 against ref-wc-imperialism/video.mp4

Made by `scripts/screen-video/compare.py` (measure.py v2). FLAG = ours is more than 25% off the reference (and past a small floor).

Reference: `ref-wc-imperialism/video.mp4`, 18.7 min. Ours: `video/animatic.mp4`, 29.2 min.
Also shown (not used for flags): `ref-pp-wc-imperialism/video.mp4`.

**Gate: FAIL: 21 measures more than 25% off.** Fix each flag, or write next to it why we differ on purpose.

| Flag | How ours differs |
|---|---|
| Cuts per minute | slower cutting (-35%) |
| Shot length, 75th pct (s) | long shots longer (+26%) |
| Look changes per minute | the look changes less: cuts feel slower (-60%) |
| Same-look cuts (share) | more cuts to the same background (+688%) |
| Same-look run, median (s) | one look stays up longer (+54%) |
| Time in 3+ same-look runs | long stretches of one look (+20350%) |
| Motion inside shots, mean | LESS MOVEMENT inside shots (-96%) |
| Motion, median shot | LESS MOVEMENT in a typical shot (-100%) |
| Near-static looks (share) | MORE STILL PICTURES (+878%) |
| Frozen shots (share) | MORE FROZEN SHOTS (+1371%) |
| Brightness, median | DARKER (-61%) |
| Brightness, darkest 10% | darkest frames darker (-65%) |
| Near-black looks (share) | MORE NEAR-BLACK FRAMES (+1360%) |
| Brightness, brightest channel (HSV V) | DARKER (-48%) |
| Saturation (HSV) | more saturated (+67%) |
| Contrast | flatter (-30%) |
| Face on screen (share of seconds) | LESS FACE (-98%) |
| Big face, 30%+ of height (share) | LESS BIG FACE (-100%) |
| Face size, % of frame | SMALLER FACE (-60%) |
| Text area, % of frame (heuristic) | more text (+1381%) |
| Frames with text (heuristic) | more text frames (+182%) |

## Every measure

| Measure | Reference | ref-pp-wc-imperialism | Ours | | Note |
|---|---|---|---|---|
| **Pace** | | | | |
| Cuts per minute | 25.73 | 23.41 | 16.62 | FLAG | slower cutting (-35%) |
| Jumps per minute (cuts + in-place changes) | 26.16 | 24.77 | 22.58 | ok | within 25% |
| Shot length, median (s) | 1.8 | 2 | 1.8 | ok | within 25% |
| Shot length, 75th pct (s) | 2.85 | 3.3 | 3.6 | FLAG | long shots longer (+26%) |
| Look changes per minute | 24.4 | 23.18 | 9.8 | FLAG | the look changes less: cuts feel slower (-60%) |
| Same-look cuts (share) | 0.052 | 0.01 | 0.41 | FLAG | more cuts to the same background (+688%) |
| Same-look run, median (s) | 1.95 | 2.1 | 3 | FLAG | one look stays up longer (+54%) |
| Time in 3+ same-look runs | 0.002 | 0.005 | 0.409 | FLAG | long stretches of one look (+20350%) |
| **Motion** | | | | |
| Motion inside shots, mean | 0.029 | 0.036 | 0.001 | FLAG | LESS MOVEMENT inside shots (-96%) |
| Motion, median shot | 0.02 | 0.035 | 0 | FLAG | LESS MOVEMENT in a typical shot (-100%) |
| Near-static looks (share) | 0.099 | 0.117 | 0.968 | FLAG | MORE STILL PICTURES (+878%) |
| Frozen shots (share) | 0.062 | 0.048 | 0.912 | FLAG | MORE FROZEN SHOTS (+1371%) |
| **Light and colour** | | | | |
| Brightness, median | 0.424 | 0.406 | 0.167 | FLAG | DARKER (-61%) |
| Brightness, darkest 10% | 0.277 | 0.24 | 0.098 | FLAG | darkest frames darker (-65%) |
| Near-black looks (share) | 0.057 | 0.118 | 0.832 | FLAG | MORE NEAR-BLACK FRAMES (+1360%) |
| Brightness, brightest channel (HSV V) | 0.588 | 0.491 | 0.304 | FLAG | DARKER (-48%) |
| Colour strength (chroma) | 0.233 | 0.246 | 0.192 | ok | within 25% |
| Saturation (HSV) | 0.433 | 0.511 | 0.722 | FLAG | more saturated (+67%) |
| Contrast | 0.167 | 0.13 | 0.117 | FLAG | flatter (-30%) |
| **Faces and text** | | | | |
| Face on screen (share of seconds) | 0.437 | 0.217 | 0.008 | FLAG | LESS FACE (-98%) |
| Big face, 30%+ of height (share) | 0.203 | 0.042 | 0.001 | FLAG | LESS BIG FACE (-100%) |
| Face size, % of frame | 7.87 | 4.08 | 3.16 | FLAG | SMALLER FACE (-60%) |
| Text area, % of frame (heuristic) | 0.47 | 0.38 | 6.96 | FLAG | more text (+1381%) |
| Frames with text (heuristic) | 0.354 | 0.376 | 0.998 | FLAG | more text frames (+182%) |

## Colours

Reference: `#4b5832` 21% · `#eaf1e9` 20% · `#c18e6d` 17% · `#5c863d` 15% · `#242631` 15% · `#6369ab` 13%

Ours: `#0a1425` 33% · `#231c49` 23% · `#36259d` 17% · `#563d57` 13% · `#5360af` 7% · `#88959b` 6%

## Through the video, in tenths

Each tenth of each video: median brightness, mean motion, cuts per minute.

| Tenth | Ref from | Ref bright | Ours bright | Ref motion | Ours motion | Ref cuts/min | Ours cuts/min |
|---|---|---|---|---|---|---|---|
| 1 | 0:00 / 0:00 | 0.48 | 0.23 | 0.037 | 0.000 | 33 | 7 |
| 2 | 1:52 / 2:55 | 0.53 | 0.14 | 0.029 | 0.006 | 25 | 23 |
| 3 | 3:44 / 5:50 | 0.59 | 0.15 | 0.036 | 0.002 | 36 | 29 |
| 4 | 5:37 / 8:45 | 0.44 | 0.16 | 0.029 | 0.000 | 22 | 23 |
| 5 | 7:29 / 11:40 | 0.52 | 0.14 | 0.019 | 0.000 | 32 | 19 |
| 6 | 9:22 / 14:35 | 0.40 | 0.13 | 0.022 | 0.000 | 29 | 18 |
| 7 | 11:14 / 17:30 | 0.40 | 0.18 | 0.025 | 0.000 | 20 | 16 |
| 8 | 13:06 / 20:25 | 0.42 | 0.19 | 0.030 | 0.000 | 22 | 15 |
| 9 | 14:59 / 23:20 | 0.34 | 0.15 | 0.033 | 0.000 | 21 | 9 |
| 10 | 16:51 / 26:15 | 0.42 | 0.19 | 0.038 | 0.004 | 17 | 7 |

## Longest same-look runs

Reference: 11:19-11:40 (1 shots); 3:08-3:22 (1 shots); 17:23-17:36 (1 shots); 18:21-18:32 (1 shots); 2:06-2:17 (1 shots)

Ours: 0:00-1:32 (2 shots); 24:31-25:34 (5 shots); 28:23-29:11 (1 shots); 16:52-17:32 (5 shots); 22:15-22:52 (5 shots)

## Matched moments

![matched moments](compare-v1-strip.jpg)

Frames at the same share of each video (5%, 15% ... 95%). Reference above, ours below.

## How each is measured

- Cuts: the picture is replaced (colour-histogram change between looks 0.1 s apart, or a big sudden jump); changes within 0.3 s are one cut.
- Jumps: cuts plus any sudden change in place against still neighbours (a card swapped on the same background, a caption on).
- Same look: the frame's outer ring (the background) barely changes across a cut (e.g. goal cards on one dark stadium).
- Motion: mean pixel change per 0.1 s inside a shot, cuts and jumps left out. Near-static: under 0.004.
- Brightness: luma 0 to 1. Colour strength: max minus min of R, G, B. Contrast: spread of luma in a frame.
- Faces: OpenCV Haar frontal face (haarcascade_frontalface_default), 1 look per second, 480x270. Frontal faces only.
- Text: a heuristic, edge blobs shaped like text lines.

## Reading the 21 flags (for the UCL builder, 17 Dec 2026)

Does this reproduce the motion-direction review? Yes, on every number it gave:

| Review said | compare-v1 measured | Same? |
|---|---|---|
| Middle brightness 0.32 against his 0.49 to 0.62 | Brightest channel (HSV V): ours 0.30, his 0.59 (WC) and 0.49 (Past and Present) | Yes. The review's scale is the brightest channel. Luma, the stricter scale, is 0.17 against 0.42 and 0.41 |
| One in three of our frames under 0.25 | 36% under 0.25 on the brightest channel (83% on luma) | Yes |
| Colour strength 0.19 against 0.24 | Chroma 0.192 against 0.233 and 0.246 | Yes, exactly. Not flagged: 18% off, inside 25%. It still matters next to the darkness |
| Nothing moves inside a shot | Motion 0.001 against 0.029 and 0.036; 97% of looks still against 10 to 12%; 91% of shots frozen | Yes |
| Five goal cards on one dark stadium read as one shot | 41% of our cuts keep the same background (his: 1 to 5%); look changes 9.8 a minute against 23 to 24; 41% of our time in runs of 3+ same-look shots (his: under 1%) | Yes. Example: 4:20 to 4:29, four goal cards swapped in place on one stadium = 1 shot of 8.8 s |
| Facecam is a tiny badge | Face on screen 1% of seconds against 44% and 22% | Yes, but see below |

**Real gaps to fix (everything below is the review's top 5, now with numbers to hit):**
1. Motion: target mean motion 0.025 or more and near-static under 20% (now 0.001 and 97%). Every held picture moves (the review's push, slam, slide).
2. Light: target luma median 0.40 or more (brightest channel 0.50 or more), near-black under 15% (now 0.17 and 83%).
3. Look changes: target 20 a minute or more, same-look cuts under 10% (now 9.8 and 41%). Never two shots in a row on the same background.
4. Cuts: target 23 to 26 a minute (now 16.6). The jump count (22.6 a minute) is already close: we change things often enough, but in place, not as cuts.
5. Contrast: 0.117 against 0.13 to 0.167. Brighter highlights on the dark navy will fix most of it.

**Flags that are the animatic's placeholders, not the design (judge them again on the first cut with footage):**
- Face (3 flags): the animatic has a drawn FACECAM box, no face, so the detector finds none. Harry films in the morning. On the first real cut, aim for a face in about 1 second of 3 and a big face (30%+ of the height) in 1 of 5 (WC: 44% and 20%).
- Text (2 flags): about a third of the runtime (551 of 1592 s in the current runsheet) is "3D slot, filled in after recording" cards, all text. These go when the 3D clips go in. Even so, the pre-match card is a dashboard (the review's gap 7): keep text area under 2% outside the cards.
- Saturation (HSV) higher: HSV saturation reads high on dark navy (a dark pixel with a little blue counts as fully saturated). Use chroma for colour strength, not this.
- The 3D slots also lower our motion. But 97% of looks are still and the slots are about 35% of the runtime, so at least 95% of the rest is still too. The motion gap is real.

**Next run:** `python3 scripts/screen-video/compare.py .recordings/ref-wc-imperialism/video.mp4 <new cut> --also .recordings/ref-pp-wc-imperialism/video.mp4 --out docs/marketing/videos/ucl-imperialism/video/compare-v2.md`. The rule is RUL-KIB-018.
