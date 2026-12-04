# Accessory photo study

How real people wear a cap, a beanie, glasses, headphones and a helmet, measured from photos, and the same
measures on our own 3D people. Findings and the tables: `docs/plans/ACCESSORY_FIT.md`, "Photo study".

**Photos are for measuring only. Never commit one.** Keep them in the session scratch folder (or
`.recordings/accessory-study/`). Only the numbers, these scripts and stills of OUR renders go in the repo.

## Files

| File | What it does |
|---|---|
| `collect.py` | Downloads photos from the Openverse API (anonymous, rate-limited: about 650 searches a day) into `OUT/<item>/<m|f>/` |
| `apify_fetch.py` | Downloads the pictures of an Apify Google-Images run (`hooli/google-images-scraper`, about $0.003 a picture; the run command is in the file) |
| `measure.py` | The measuring code, for photos AND our renders: mediapipe face landmarks (pose landmarks find small faces), CLIPSeg for the item, the selfie segmenter for hair. Writes one JSON line per picture; `--sheet` draws a contact sheet |
| `summarise.py` | The table: real men / women (median, 10th to 90th) against ours; `OUT` where ours is outside the spread. `--drop` takes the eye check's list |
| `render-ours.mjs` | Renders our people wearing an item through the real code (the accessory bench, `scripts/fit3d/bench-harness.ts`), front, three-quarter and any angle |
| `stills.py` | Phone-size before/after stills of our renders with the photos' spread drawn on |
| `ours-fit.mts`, `skull.mts` | Our cap and heads in millimetres, straight from the fit table |
| `swing.mts` | Does the cap move with the head as the skin under it does? Band and peak against the brow and eyes in each bench pose |

## Re-run

```bash
S=<scratch folder>/accessory-study
# 1. tools (once): a Python venv, the models
python3 -m venv $S/venv && $S/venv/bin/pip install mediapipe opencv-python-headless numpy pillow transformers
$S/venv/bin/pip install torch --index-url https://download.pytorch.org/whl/cpu
apt-get install -y libegl1 libgles2          # mediapipe needs them
mkdir -p $S/models && cd $S/models
curl -sSfLO https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task
curl -sSfL -o selfie_multiclass.tflite https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite
curl -sSfL -o pose_landmarker.task https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task
# (CLIPSeg, CIDAS/clipseg-rd64-refined, downloads from Hugging Face on first use)

# 2. photos (downloaded files are untrusted: their own folders, Python with -I)
python3 -I tools/accessory-study/collect.py $S/raw cap beanie glasses headphones helmet
python3 -I tools/accessory-study/apify_fetch.py <RUN_ID> $S/raw-apify

# 3. measure the photos, then LOOK at the contact sheet and write the drop list
$S/venv/bin/python -I tools/accessory-study/measure.py $S/models cap $S/real-cap.jsonl \
  $S/raw/cap/m $S/raw/cap/f $S/raw-apify/cap/m $S/raw-apify/cap/f --sheet $S/real-cap.jpg

# 4. our renders: a low camera (STUDY_CAMUP=-0.2) so the head's pitch matches the photos (about 4 degrees)
STUDY_CAMUP=-0.2 STUDY_VIEWS=front,q,a1.0 node tools/accessory-study/render-ours.mjs $S/ours cap
$S/venv/bin/python -I tools/accessory-study/measure.py $S/models cap $S/ours-cap.jsonl $S/ours/cap

# 5. the table
python3 -I tools/accessory-study/summarise.py $S/real-cap.jsonl $S/ours-cap.jsonl --drop $S/cap-drop.txt --json $S/cap-summary.json
```

The measuring is slow on a shared machine (2 to 10 s a picture). `STUDY_RESUME=1` (without `--sheet`) skips
pictures already in the output. `STUDY_THREADS` sets the torch threads.

## Measures (all in head units)

- FH: face height, between the eyes (landmark 168) to the chin (152). FW: face width, 234 to 454.
- The brow: the mean of the brows' top arch (105, 334), on the face's midline. Up: chin to the top of the face (10).
- The skull's top: between the eyes + 0.93 FH (adult head tables). An estimate, the same on photos and renders.
- Cap / beanie: the lowest item point over the midline above the brow (`edgeAboveBrow`), the share of the forehead
  under it, its top over the skull's top, its width (front views, |yaw| < 20°), how far down the ear its edge comes,
  and (three-quarter views, 30° to 80°) the peak's length and its tilt down from the face's forward line.
- Glasses: the lens middle and the bridge against the eye line, the lens top against the brow, the width.
- Headphones: on the head or round the neck, where the cups sit. Helmet: its top, width, the face opening.

## Results (3 Dec 2026)

`results/<item>.txt` and `.json`: the tables (ours0 = before the photo study, ours1 = after). `results/cap-drop.txt`: the eye check of the cap contact sheet (file-name starts of photos thrown out, and label fixes).

Round 2 (the peak): `results/cap-peak-round2.txt`. Other poses: `STUDY_POSE=turned` (head turned and bowed) on `render-ours.mjs`.
