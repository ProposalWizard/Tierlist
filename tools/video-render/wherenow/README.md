# "Where are they now?" line-up video
One team photo, camera slides left to right, each player flashes white and changes into the kit of the club he plays for now.
Work folder: `.recordings/wherenow/` (photo, models, badges, masks: never in git).
1. `upscale.py`: src.jpg -> up.png (4x, RealESRGAN onnx in m/).
2. `seg.py <points>.json`: rough shirt masks (move mask/ to mask_old/), then the people file (move to mask_p/). Points are in source-photo pixels. fg.png = rembg isnet cut-out of the whole team at 2x.
3. `chelsea21_masks.py`: final masks. The hand-set boxes are for THIS photo; copy and redo them for a new one.
4. `boots_badge.py`, `paint.py`: kits (club colours from Wikipedia's 2026/27 kit boxes) and badges (ESPN).
5. `video.py chelsea21.json`: timing copied from the Liverpool 2019 video (13.57 s, first change 0.8 s, one every 1.12 s, title on the first 8 frames only).
6. `realshirt.py <k>`: fits a front-on photo of the real shirt onto a player (free, no AI). List him in `real` in the json. Matching points are set by hand per shirt.
Camera speed in `video.py` (CV) is measured off the Liverpool original; `cropH` 540 gives the same distance travelled.
