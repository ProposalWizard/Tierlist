"""v77: what the picture is doing, looked at very small (192 x 108, four times a second). Is a match running? Is it a still menu? Where is the pointer?"""
import json, os, subprocess
import cv2, numpy as np
from look import MEDIA
CAM_ = [1440, 810, 480, 270]


def off_cam(b, cam):
    """The piece without his camera: cut at its left side or above it, whichever keeps more."""
    l, t, w, h = b
    if l + w <= cam[0] or t + h <= cam[1]: return [int(v) for v in b]
    q = [l, t, cam[0] - l, h], [l, t, w, cam[1] - t]; return [int(v) for v in max(q, key=lambda r: max(0, r[2]) * max(0, r[3]))]
ink = lambda im: cv2.morphologyEx(cv2.cvtColor(im, cv2.COLOR_RGB2GRAY), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 36
def panel_at(im, x, y, cam):
    """The whole box on the screen that x, y is in (the offer window), with a thin edge round it. None = it is the full page, or there is no box."""
    q = im[max(0, int(y) - 60):int(y) + 60, max(0, int(x) - 150):int(x) + 150].reshape(-1, 3); k, n = np.unique(q // 8, axis=0, return_counts=True); col = np.median(q[(q // 8 == k[n.argmax()]).all(1)], 0); m = (np.abs(im.astype(np.int16) - col).max(2) <= 10).astype(np.uint8); _, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4); near = lab[max(0, int(y) - 60):int(y) + 60, max(0, int(x) - 150):int(x) + 150]; near = near[near > 0]
    if not len(near): return None
    l, t, w, h, _ = st[np.bincount(near).argmax()]
    if not (300 <= w <= 1500 and 90 <= h <= 950 and l - 20 <= x <= l + w + 20 and t - 20 <= y <= t + h + 20): return None
    l, t, r, b = max(0, l - 14), max(0, t - 14), min(1920, l + w + 14), min(1080, t + h + 14); return off_cam([l, t, r - l, b - t], cam)
class Eyes:
    """Answers are kept in a file, so planning again is quick."""
    def __init__(self, test, cam=None):
        self.cam = cam or CAM_; self.f = os.path.join(MEDIA, "test" if test else "work", "words", "eyes.json"); self.c = json.load(open(self.f)) if os.path.exists(self.f) else {}
    def _keep(self, key, make):
        if key not in self.c: self.c[key] = make(); os.makedirs(os.path.dirname(self.f), exist_ok=True); json.dump(self.c, open(self.f, "w"))
        return self.c[key]
    def changes(self, path, a, secs, fps=4):
        """For every quarter second: which of the small picture's dots changed. His camera is left out."""
        b = subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-ss", f"{max(0, a):.2f}", "-t", f"{secs:.2f}", "-i", path, "-an", "-vf", f"fps={fps},scale=192:108:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout; n = len(b) // (192 * 108)
        if n < 2: return np.zeros((1, 108, 192), bool)
        G = np.frombuffer(b[:n * 192 * 108], np.uint8).reshape(n, 108, 192).astype(np.int16); D = np.abs(np.diff(G, axis=0)) > 14; D[:, self.cam[1] // 10:, self.cam[0] // 10:] = False; return D
    def running(self, f, a, secs):
        """The longest stretch in which a match runs: something moves in nearly every quarter second. [start, seconds], counted from a."""
        def look():
            m = self.changes(f["path"], a, secs).mean((1, 2)); ok = (m > .0006) & (m < .35); best = [0.0, 0.0]; i = 0
            while i < len(ok):
                if ok[i]:
                    j = last = i
                    while j < len(ok) and j - last <= 3: last = j if ok[j] else last; j += 1
                    if (last - i + 1) / 4 > best[1]: best = [i / 4, (last - i + 1) / 4]
                    i = j
                i += 1
            return best
        return self._keep(f"run {f['id']} {a:.2f} {secs:.2f}", look)
    def spot(self, f, a, secs):
        """(how much changes, x, y): the middle of whatever changes, on the 1920 x 1080 picture. In a still menu that is the pointer."""
        def look():
            D = self.changes(f["path"], a, secs); q = D.sum(0)
            if not q.any(): return [0.0, None, None]
            mid = lambda v: float(np.searchsorted(np.cumsum(v), v.sum() / 2) * 10 + 5); return [float(np.median(D.mean((1, 2)))), mid(q.sum(0)), mid(q.sum(1))]
        return self._keep(f"spot {f['id']} {a:.2f} {secs:.2f}", look)
    def grass(self, f, a, secs, w):
        """The left edge of a picture w wide that shows the most of what moves on the grass, near the end of the stretch (a goal happens where the players are).
        A scrolling commentary list or a flashing board next to the pitch does not count. None = no grass found."""
        def look():
            b = subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-ss", f"{max(0, a):.2f}", "-t", f"{secs:.2f}", "-i", f["path"], "-an", "-vf", "fps=4,scale=192:108:flags=area,format=rgb24", "-f", "rawvideo", "-"], capture_output=True).stdout; n = len(b) // (192 * 108 * 3)
            if n < 2: return None
            A = np.frombuffer(b[:n * 192 * 108 * 3], np.uint8).reshape(n, 108, 192, 3).astype(np.int16); A = A[:, :self.cam[1] // 10]; g = ((A[..., 1] > A[..., 0] * 1.12) & (A[..., 1] > A[..., 2] * 1.12) & (A[..., 1] > 40)).mean(0) > .5; ok = g.mean(0) > .3; best = (0, 0); i = 0
            while i < 192:
                j = i
                while j < 192 and ok[j:j + 3].any(): j += 1
                best = (i, j) if j - i > best[1] - best[0] else best; i = j + 1
            l, r = best; q = max(1, round(w / 10))
            if r - l < 30: return None
            if r - l <= q: return int(min(max(0, (l + r - q) / 2), 192 - q) * 10)
            rows = g[:, l:r].mean(1) > .5; m = (np.abs(np.diff(A.sum(3) // 3, axis=0)) > 14)[-6:, rows].sum((0, 1)); s = [m[k:k + q].sum() for k in range(l, r - q + 1)]; top = [k for k, v in enumerate(s) if v >= max(s) - 1e-9]; return int((l + top[len(top) // 2]) * 10)
        return self._keep(f"grass {f['id']} {a:.2f} {secs:.2f} {w}", look)
    def box(self, x, y, w):
        """A zoom box of width w around x, y: inside the picture, and never with his camera in it."""
        h = w * 9 / 16; l = min(max(0, x - w / 2), 1920 - w); t = min(max(0, y - h / 2), 1080 - h)
        if l + w > self.cam[0] and t + h > self.cam[1]: t, l = (self.cam[1] - h, l) if self.cam[1] >= h else (t, max(0, self.cam[0] - w))
        return [round(l), round(t), round(w)]
    def frame_(self, x, y, f, s, w):
        """A 16:9 zoom box round x, y that cuts no words: the whole window he is in, or else edges that run through empty space. None = nothing better than a plain box."""
        def look():
            b = subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-ss", f"{s:.2f}", "-i", f["path"], "-frames:v", "1", "-vf", "scale=1920:1080", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
            if len(b) != 1920 * 1080 * 3: return None
            im = np.frombuffer(b, np.uint8).reshape(1080, 1920, 3); p = panel_at(im, x, y, self.cam)
            if p and max(p[2], p[3] * 16 / 9) <= 1440:
                v = max(p[2], p[3] * 16 / 9, 640); return self.box(p[0] + p[2] / 2, p[1] + p[3] / 2, v)
            I = ink(im); I[self.cam[1]:, self.cam[0]:] = False; I = I.astype(np.int32); C = np.vstack([np.zeros((1, 1920), np.int32), I.cumsum(0)]); R = np.hstack([np.zeros((1080, 1), np.int32), I.cumsum(1)]); best = None
            for v in range(round(w * .75), min(1440, round(w * 1.15)) + 1, 24):
                h = round(v * 9 / 16)
                for l in range(max(0, int(x - v * .85)), min(1920 - v, int(x - v * .15)) + 1, 8):
                    for t in range(max(0, int(y - h * .75)), min(1080 - h, int(y - h * .25)) + 1, 16):
                        if l + v > self.cam[0] and t + h > self.cam[1]: continue
                        side = sum(int(C[t + h, q] - C[t, q]) for k in (l, l + v - 1) if 6 < k < 1913 for q in (k - 4, k, k + 4)); top = sum(int(R[k, l + v] - R[k, l]) for k in (t, t + h - 1) if 0 < k < 1079); c = side * 6 + top + abs(v - w) * .3 + abs(l + v / 2 - x) * .1 + abs(t + h / 2 - y) * .1
                        if best is None or c < best[0]: best = (c, [l, t, v])
            return best and best[1]
        return self._keep(f"frame {f['id']} {s:.2f} {x:.0f} {y:.0f} {w}", look) or self.box(x, y, w)
