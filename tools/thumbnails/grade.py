"""The last step: glow round the lights, deeper colour, and the title. python grade.py in.png out.png [name=value ...]"""
import sys, numpy as np
from PIL import Image
def blur(v, r):
    """A soft blur, r dots wide, on a float picture."""
    v = np.asarray(v, np.float32); k = np.arange(-int(3 * r) - 1, int(3 * r) + 2); k = np.exp(-(k / r) ** 2 / 2); k /= k.sum(); p = len(k) // 2
    for ax in (0, 1):
        q = np.pad(v, [(p, p) if i == ax else (0, 0) for i in range(v.ndim)], mode="edge"); n = q.shape[ax]; m = n + len(k); f = np.fft.irfft(np.fft.rfft(q, m, axis=ax) * np.fft.rfft(k, m).reshape([-1 if i == ax else 1 for i in range(v.ndim)]), m, axis=ax); v = np.take(f, range(2 * p, 2 * p + v.shape[ax]), axis=ax).astype(np.float32)
    return v
def grade(a, bloom=.5, hot=.82, sat=1.25, con=1.15, lift=0, vig=.35, warm=0, cx=.5, cy=.45, tint=None, sharp=.35):
    H, W = a.shape[:2]; u = max(H, W) / 1000; a = np.clip(a, 0, 1); k = np.clip((a.max(2, keepdims=True) - hot) / (1 - hot), 0, 1); h = a * k
    g = blur(h, 5 * u) * .5 + blur(h, 18 * u) * .55 + blur(h, 60 * u) * .6; a = 1 - (1 - a) * (1 - np.clip(g * bloom, 0, .95))
    l = (a @ np.array([.3, .59, .11], np.float32))[..., None]; a = l + (a - l) * sat; a = np.clip(a + lift, 0, 1); a = np.clip(a, 1e-4, 1); p = .42; a = np.where(a < p, p * (a / p) ** con, 1 - (1 - p) * ((1 - a) / (1 - p)) ** con)
    if warm: a = a * np.array([1 + warm, 1, 1 - warm], np.float32)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = np.hypot((x / W - cx) * (1.0 if W == H else 1.1), y / H - cy); a = a * (1 - vig * np.clip((d - .32) / .55, 0, 1) ** 1.3)[..., None]
    if sharp: a = a + (a - blur(a, 1.1 * u)) * sharp
    return np.clip(a, 0, 1)
def load(p): return np.asarray(Image.open(p).convert("RGB"), np.float32) / 255
def save(a, p): Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255 + .5)).save(p)
if __name__ == "__main__": save(grade(load(sys.argv[1]), **{k: float(v) for k, v in (q.split("=") for q in sys.argv[3:])}), sys.argv[2])
