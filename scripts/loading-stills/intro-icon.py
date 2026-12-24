#!/usr/bin/env python3
"""
THE APP ICON OPENING'S TWO PICTURES (boot-icon-motion, components/star/loading/BootScreen.tsx; Harry, 28 Nov 2026).

From the 7 MB master (mobile/assets/app-icon-master.png, never shipped) it makes, in public/star/loading/:
  intro-icon.webp      the icon at 1080 x 1080 (about 75 KB)
  intro-icon-cup.webp  the same picture with only the cup, the hand and the arm (a GrabCut cut-out, soft edge,
                       about 50 KB): the near layer that pushes in faster than the crowd (fake depth)
Keep the two at 150 KB or under (tests/star/loadingScreens.mts).

  pip install opencv-python-headless pillow numpy
  python3 scripts/loading-stills/intro-icon.py [path/to/app-icon-master.png]
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "mobile/assets/app-icon-master.png")
OUT = os.path.join(ROOT, "public/star/loading")
N = 1080

img = Image.open(SRC).convert("RGB").resize((N, N), Image.LANCZOS)
bgr = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)

# the cut-out: a generous outline of the cup, hand and arm as "probably the cup", its core as "surely the cup"
mask = np.full((N, N), cv2.GC_BGD, np.uint8)
P = lambda pts: (np.array(pts) * [N, N]).astype(np.int32)
cv2.fillPoly(mask, [P([[.29, .10], [.74, .10], [.76, .40], [.68, .58], [.64, .70], [.65, .81], [.62, .84],
                       [.74, .92], [.80, 1.0], [.42, 1.0], [.42, .86], [.30, .82], [.28, .72], [.34, .62], [.30, .45], [.27, .28]])], cv2.GC_PR_FGD)
cv2.circle(mask, (int(.515 * N), int(.25 * N)), int(.15 * N), cv2.GC_FGD, -1)                    # the ball
cv2.fillPoly(mask, [P([[.45, .45], [.58, .45], [.57, .70], [.46, .70]])], cv2.GC_FGD)            # the stem
cv2.fillPoly(mask, [P([[.36, .75], [.58, .75], [.58, .79], [.36, .79]])], cv2.GC_FGD)            # the base
cv2.fillPoly(mask, [P([[.50, .92], [.66, .92], [.66, 1.0], [.50, 1.0]])], cv2.GC_FGD)            # the sleeve
cv2.fillPoly(mask, [P([[.46, .80], [.58, .80], [.60, .91], [.47, .91]])], cv2.GC_FGD)            # the wrist
cv2.ellipse(mask, (int(.405 * N), int(.615 * N)), (int(.03 * N), int(.075 * N)), 0, 0, 360, cv2.GC_FGD, -1)  # the fingers
bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(bgr, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
m = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
keep = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 0.01 * N * N]  # the cup, and the arm under its base
m = np.where(np.isin(lab, keep), 255, 0).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
alpha = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.4).clip(0, 255).astype(np.uint8)

img.save(os.path.join(OUT, "intro-icon.webp"), "WEBP", quality=84, method=6)
cup = img.copy()
cup.putalpha(Image.fromarray(alpha))
cup.save(os.path.join(OUT, "intro-icon-cup.webp"), "WEBP", quality=82, method=6, alpha_quality=70)
for f in ("intro-icon.webp", "intro-icon-cup.webp"):
    print(f, round(os.path.getsize(os.path.join(OUT, f)) / 1024), "KB")
