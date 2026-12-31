"""The last of the painted gold ball: the star that flared on its edge, up in the night sky of the Golden Ball picture.
A wide median takes the thin rays away and leaves the dark; soft round edge. Reads and writes bgpng/leg.png, leg-wide.png."""
import json, sys
import numpy as np
from PIL import Image, ImageFilter
import scipy.ndimage as nd
F = json.load(open(sys.argv[1]))["you"]["leg"]["toWide"]
for wide in (False, True):
    f = f"bgpng/leg{'-wide' if wide else ''}.png"; a = np.asarray(Image.open(f).convert("RGB")).astype(float); h, w = a.shape[:2]
    u, v = 0.7 + 0.3 * 455 / 900, 0.12 * 165 / 640
    a_, b_, c_, d_ = F if wide else (1, 0, 1, 0)
    cx, cy, r = (a_ * u + b_) * w, (c_ * v + d_) * h, 0.085 * w * a_ * 1.05
    x0, x1, y0, y1 = int(cx - 2 * r), min(w, int(cx + 2 * r)), 0, int(cy + 2 * r)
    s = a[y0:y1, x0:x1]; k = int(r * 0.75) | 1
    m = np.stack([nd.percentile_filter(s[..., c], 35, size=k) for c in range(3)], -1); m = nd.gaussian_filter(m, (r * .12, r * .12, 0))
    m += np.random.default_rng(1).normal(0, 1.2, m.shape[:2])[..., None]
    yy, xx = np.mgrid[y0:y1, x0:x1]; t = np.clip((r * 1.18 - np.hypot(xx - cx, yy - cy)) / (r * .3), 0, 1)[..., None]
    a[y0:y1, x0:x1] = s * (1 - t) + np.minimum(s, m) * t
    Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(f)
