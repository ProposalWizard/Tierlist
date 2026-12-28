"""Light, sky and glow for the home picture. python grade.py in.png out.png"""
import sys, numpy as np
from PIL import Image, ImageFilter
a = np.asarray(Image.open(sys.argv[1]).convert("RGB"), np.float32) / 255; H, W = a.shape[:2]; u = W / 430
y, x = np.mgrid[0:H, 0:W].astype(np.float32); y /= u; x = x / u - 215
def blur(v, r):
    n = Image.fromarray(np.uint8(np.clip(v, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r * u)); return np.asarray(n, np.float32) / 255
lamps = np.clip((a.min(2, keepdims=True) - .93) / .07, 0, 1) * (y < 160)[..., None]
sky = np.clip((y - 20) / 300, 0, 1)[..., None]; night = np.array([5, 9, 20], np.float32) / 255
b = night * (1 - sky ** .8) + a * (.18 + .82 * sky) * sky ** .35                      # the stand falls away into the night
glow = sum(blur(np.repeat(lamps, 3, 2), r) * k for r, k in ((3, 1.1), (12, 1.5), (40, 1.9), (90, 1.7))) * np.array([.80, .90, 1.0])
beam = np.zeros((H, W), np.float32)
for sx in (-1, 1):                                            # shafts through the rain
    dx, dy = x - sx * 138, y - 72; ang = np.arctan2(dx * -sx, np.maximum(dy, .1)); d = np.hypot(dx, dy)
    beam += (dy > 0) * np.exp(-((ang - .42) / .34) ** 2) * np.exp(-d / 330) * (.72 + .28 * np.sin(ang * 26) * np.exp(-d / 500))
b = 1 - (1 - np.clip(b + lamps * .9, 0, 1)) * (1 - np.clip(glow, 0, .97)) * (1 - np.clip(beam[..., None] * np.array([.10, .145, .21]), 0, 1))
v = 1 - .42 * np.clip((np.hypot(x / 250, (y - 520) / 560) - .55), 0, 1) ** 1.4; b *= v[..., None]
b *= (1 - .62 * np.clip((y - 640) / 250, 0, 1))[..., None]                            # darker under the buttons
b += np.random.default_rng(1).normal(0, .006, b.shape)
Image.fromarray(np.uint8(np.clip(b, 0, 1) * 255)).save(sys.argv[2])
