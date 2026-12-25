"""What can be measured when nobody can listen: loudness, peaks, the loudness a phone's little speaker makes of it, the
join of every loop, and a picture of the sound (time across, pitch up).

    python3 tools/story-sound/measure.py                      every story file: the table
    python3 tools/story-sound/measure.py --pictures DIR       and a picture sheet of them in DIR
    python3 tools/story-sound/measure.py --pictures DIR FILE...   pictures of any files
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
import kit
from kit import SR


def picture(x, w=520, h=150, top=12000, floor=-78, title=""):
    """A spectrogram: 60 Hz to `top` Hz on a log scale, 0 to `floor` dB."""
    n = 2048
    hop = max(1, (len(x) - n) // w) if len(x) > n else 1
    pad = np.concatenate([x, np.zeros(max(0, n + hop * w - len(x)))])
    win = np.hanning(n)
    S = np.empty((n // 2 + 1, w))
    for i in range(w):
        seg = pad[i * hop:i * hop + n]
        S[:, i] = np.abs(np.fft.rfft(seg * win)) if len(seg) == n else 0
    S = 20 * np.log10(S / (n / 4) + 1e-7)
    f = np.fft.rfftfreq(n, 1 / SR)
    rows = np.geomspace(top, 60, h)
    img = np.empty((h, w))
    edges = np.geomspace(top * (top / 60) ** (0.5 / h), 60 * (60 / top) ** (0.5 / h), h + 1)
    for j in range(h):
        lo, hi = np.searchsorted(f, edges[j + 1]), np.searchsorted(f, edges[j])
        img[j] = S[lo:max(hi, lo + 1)].max(axis=0) if hi > lo else S[min(len(f) - 1, np.searchsorted(f, rows[j]))]
    v = np.clip((img - floor) / -floor, 0, 1)
    rgb = np.stack([np.clip(v * 2.2 - 0.7, 0, 1), np.clip(v * 1.7 - 0.45, 0, 1) ** 1.2, np.clip(0.12 + v * 1.1 - np.clip(v - 0.55, 0, 1) * 1.6, 0, 1)], -1)
    im = Image.fromarray((rgb * 255).astype("uint8"))
    d = ImageDraw.Draw(im)
    for hz in (100, 500, 1000, 5000):
        y = int(np.interp(-np.log(hz), -np.log(rows), np.arange(h)))
        d.line([(0, y), (5, y)], fill=(255, 255, 255)); d.text((8, y - 5), f"{hz}" if hz < 1000 else f"{hz // 1000}k", fill=(200, 200, 200))
    # the level along the bottom
    k = max(1, len(x) // w); pk = np.array([np.abs(x[i * k:(i + 1) * k]).max() if i * k < len(x) else 0 for i in range(w)])
    base = Image.new("RGB", (w, h + 34), (12, 12, 14)); base.paste(im, (0, 14))
    d = ImageDraw.Draw(base)
    for i in range(w):
        a = int(18 * min(1, pk[i])); d.line([(i, h + 33 - a), (i, h + 33)], fill=(120, 200, 140))
    d.text((3, 1), title, fill=(255, 255, 255))
    return base


def sheet(items, path, cols=3, **kw):
    ims = [picture(x, title=t, **kw) for t, x in items]
    if not ims:
        return
    w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
    big = Image.new("RGB", (cols * (w + 6), rows * (h + 6)), (40, 40, 44))
    for i, im in enumerate(ims):
        big.paste(im, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
    big.save(path)


def seam(x, length):
    """How the join compares with everywhere else in the loop: the jump from one sample to the next, and the change of
    colour across it. 1 = the same as anywhere else; over about 1.5 you might hear it."""
    a = kit.n_of(kit.PRE); L = kit.n_of(length)
    y = np.concatenate([x[a:a + L], x[a:a + kit.n_of(0.2)]])
    ring = np.concatenate([x[a:a + L]] * 2)
    j = np.abs(np.diff(ring)); step = j[L - 1] / (np.percentile(j, 99) + 1e-9)
    n = 1024
    def flux(at):
        A = np.abs(np.fft.rfft(ring[at - n:at] * np.hanning(n))); B = np.abs(np.fft.rfft(ring[at:at + n] * np.hanning(n)))
        return np.sum(np.abs(A - B)) / (np.sum(A + B) + 1e-9)
    others = [flux(int(p)) for p in np.linspace(n * 2, L - n * 2, 60)]
    return float(step), float(flux(L) / max(np.median(others), .02)), len(y)      # (.02: silence there, as between two ticks)


def phone(x):
    """Loudness after a phone's own speaker (nothing much under about 500 Hz)."""
    return kit.loudness(np.clip(kit.hp(x, 520, 3), -1, 1))


def swing(x):
    """Loudest 400 ms over the middle one: how much a loop jumps out."""
    k = kit.n_of(0.4); v = np.array([20 * np.log10(kit.rms(x[i:i + k])) for i in range(0, len(x) - k, k // 2)])
    return float(v.max() - np.median(v))


def files():
    """soundFiles.ts: name, kind, seconds, goes round."""
    import re
    s = open(os.path.join(kit.ROOT, "lib", "star", "storyMode", "soundFiles.ts"), encoding="utf-8").read()
    return [(n, k, float(t), k == "place" or rest.rstrip().endswith("true")) for n, k, t, rest in re.findall(r'^  "(story-[a-z-]+)": (place|thing|music)\(([\d.]+)(.*?)\),$', s, re.M)]


if __name__ == "__main__":
    a = sys.argv[1:]; where = None
    if "--pictures" in a: i = a.index("--pictures"); where = a[i + 1]; del a[i:i + 2]
    mono = lambda x: x.mean(1) if x.ndim > 1 else x
    if a:
        sheet([(os.path.basename(p), mono(kit.read(p))) for p in a], os.path.join(where or ".", "files.png")); sys.exit()
    kept = {}
    print(f"{'':24} {'secs':>5} {'KB':>5} {'LUFS':>6} {'phone':>6} {'peak':>6}   the join: step, colour (1 = like anywhere else)")
    for name, kind, secs, loop in files():
        p = os.path.join(kit.OUT, name + ".mp3"); x = mono(kit.read(p)); kept.setdefault(kind, []).append((name, x))
        end = "" if not loop else "   {:.2f} {:.2f}".format(*seam(x, secs)[:2])
        print(f"{name:24} {secs:5.1f} {os.path.getsize(p) / 1024:5.0f} {kit.loudness(x):6.1f} {phone(x):6.1f} {20 * np.log10(np.abs(x).max() + 1e-9):6.1f}{end}", flush=True)
    if where:
        for kind, items in kept.items(): sheet(items, os.path.join(where, kind + ".png"))
