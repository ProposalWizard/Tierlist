#!/usr/bin/env python3
"""
NEW PAINTED FACES out of our own (28 Dec 2026, RUL-3D-017). No generator: every eye, brow and nose is one the artist
painted on one of our heads, laid on another head at that head's own places, in that head's skin. bake.py puts them in the files.

fronts/<head>.webp: each head's picture (left) and mask (right) seen square on, 0.45 mm a dot, off its own mesh (bake.py fronts).
fronts/landmarks.json: where its features are (faceLandmarks.ts, womenLandmarks.ts), metres.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../public/star/people3d/faces"); STEP = 0.00045
LM = json.load(open(os.path.join(HERE, "fronts/landmarks.json")))

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def blur(a, s):
    r = int(s * 3) + 1; k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for ax in (0, 1):
        p = [(0, 0)] * a.ndim; p[ax] = (r, r)
        b = np.pad(a, p, mode="edge"); a = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), ax, b)
    return a

def fill(rgb, hole):
    """The hole filled from the skin round it, near first (a pyramid)."""
    k = (1 - hole).astype(float); L = [(rgb * k[..., None], k)]
    while max(L[-1][1].shape) > 2:
        c, w = L[-1]; h, v = w.shape; H, V = (h + 1) // 2 * 2, (v + 1) // 2 * 2
        c = np.pad(c, ((0, H - h), (0, V - v), (0, 0))); w = np.pad(w, ((0, H - h), (0, V - v)))
        L.append((c.reshape(H // 2, 2, V // 2, 2, 3).sum((1, 3)), w.reshape(H // 2, 2, V // 2, 2).sum((1, 3))))
    up = L[-1][0] / np.maximum(L[-1][1], 1e-6)[..., None]
    for c, w in L[-2::-1]:
        h, v = w.shape
        big = np.array([np.asarray(Image.fromarray(up[..., q].astype(np.float32)).resize((up.shape[1] * 2, up.shape[0] * 2), Image.BILINEAR)) for q in range(3)]).transpose(1, 2, 0)[:h, :v]
        a = np.minimum(1, w)[..., None]; up = np.where(w[..., None] > 0, c / np.maximum(w, 1e-6)[..., None], 0) * a + big * (1 - a)
    return up

class Head:
    """One head's painting: its picture, its mask, and the same face with its features taken off (`skin`)."""
    def __init__(s, name):
        s.name, s.lm = name, LM[name]; im = np.asarray(Image.open(os.path.join(HERE, f"fronts/{name}.webp")).convert("RGB")).astype(float)
        w = im.shape[1] // 2; s.rgb, s.mask = im[:, :w], im[:, w:]; s.h, s.w = s.rgb.shape[:2]; lm = s.lm
        s.eyes = lm["eyes"]; s.cx = (s.eyes[0][0] + s.eyes[1][0]) / 2; s.half = (s.eyes[1][0] - s.eyes[0][0]) / 2
        s.X0, s.Y0 = s.cx - 0.1, lm["chinY"] - 0.01
        s.x = s.X0 + np.arange(s.w) * STEP; s.y = s.Y0 + (s.h - 1 - np.arange(s.h)) * STEP; s.X, s.Y = np.meshgrid(s.x, s.y)
        s.on = s.rgb.sum(2) > 24
        lum = s.rgb.mean(2); mx, my, mw = lm["mouth"][:3]; ey = (s.eyes[0][1] + s.eyes[1][1]) / 2
        # the brows: dark, over the eyes
        band = (np.abs(s.Y - lm["browY"]) < 0.017) & (np.abs(s.X - s.cx) < s.half * 2.05) & (np.abs(s.X - s.cx) > s.half * 0.12) & (s.Y > max(e[1] + max(e[3] * 1.3, 0.0082, 0.58 * (lm["browY"] - e[1])) for e in s.eyes))   # (never the lashes)
        ref = np.median(lum[s.on & (np.abs(s.Y - lm["browY"] - 0.024) < 0.006) & (np.abs(s.X - s.cx) < s.half)]) if (s.on & (np.abs(s.Y - lm["browY"] - 0.024) < 0.006)).any() else np.median(lum[s.on])
        sat = (s.rgb[..., 0] - s.rgb[..., 2]) / np.maximum(s.rgb[..., 0], 12); sr = np.median(sat[s.on & (np.abs(s.Y - lm["browY"] - 0.024) < 0.006) & (np.abs(s.X - s.cx) < s.half)]) if s.on.any() else 1
        grey = smooth(0.55, 0.3, sat / max(sr, 0.05)) * smooth(0.95, 0.8, lum / ref)          # (a grey man's brows are pale, but not the colour of skin)
        s.brow = np.clip(blur(band * np.maximum.reduce([grey, smooth(0.72, 0.5, lum / ref), smooth(0.5, 0.8, s.mask[..., 2] / 255) * smooth(0.95, 0.85, lum / ref)]), 0.8), 0, 1)
        E = [np.hypot((s.X - e[0]) / (e[2] * 1.75), (s.Y - e[1]) / max(e[3] * 2.3, 0.0115)) for e in s.eyes]; s.eye = np.minimum(*E); s.browNear = np.clip(blur((s.brow > 0.12) * 1.0, 2) * 4, 0, 1)
        s.mouth = np.hypot((s.X - mx) / (mw * 1.35), (s.Y - my) / 0.0125); s.nose = np.hypot((s.X - lm["nose"][0]) / 0.026, (s.Y - lm["nose"][1] + 0.002) / 0.019)
        near = np.minimum(*[np.hypot((s.X - e[0]) / (e[2] * 2.7), (s.Y - e[1] - 0.004) / max(e[3] * 2.6, 0.0175)) for e in s.eyes]) if name == "w1" else s.eye   # (her eye shadow goes too)
        hole = np.maximum.reduce([near < 1, blur((s.brow > 0.12).astype(float), 3) > 0.05, s.eye < 1, s.mouth < 1, s.nose < 1, ~s.on]).astype(float)
        if name in ("h3", "h7", "h8", "h9"):      # (what is left of the strap's own shadow on the cheek)
            ax = np.abs(s.X - s.cx) / s.half; ck = np.median(lum[s.on & (ax > 0.9) & (ax < 1.25) & (np.abs(s.Y - lm["nose"][1]) < 0.012)])
            hole = np.maximum(hole, blur(((ax > 1.3) & (s.Y < ey - 0.006) & (s.Y > my - 0.01) & (lum < ck * 0.93)) * 1.0, 3) > 0.03)
        s.skin = blur(fill(s.rgb, hole), 5)
        s.browline = [s._line(-1), s._line(1)]
    def _line(s, side):
        a = (s.X - s.cx) * side / s.half; xs, ys = [], []
        for t in np.arange(0.3, 1.9, 0.05):
            m = s.brow * (np.abs(a - t) < 0.03)
            if m.sum() > 2: xs.append(t); ys.append((m * s.Y).sum() / m.sum())
        return np.polyfit(xs, ys, 3) if len(xs) > 6 else np.array([0, 0, 0, s.lm["browY"]])
    def at(s, img, x, y):
        u = np.clip((x - s.X0) / STEP, 0, s.w - 1.001); v = np.clip(s.h - 1 - (y - s.Y0) / STEP, 0, s.h - 1.001)
        i, j = u.astype(int), v.astype(int); fu, fv = u - i, v - j
        if img.ndim == 3: fu, fv = fu[..., None], fv[..., None]
        return (img[j, i] * (1 - fu) + img[j, i + 1] * fu) * (1 - fv) + (img[j + 1, i] * (1 - fu) + img[j + 1, i + 1] * fu) * fv

HEADS = {}
def head(n):
    if n not in HEADS: HEADS[n] = Head(n)
    return HEADS[n]

def paint(over, P):
    T = head(over); col, mg, mb = T.skin.copy(), np.full((T.h, T.w), 255.0), np.zeros((T.h, T.w)); al = np.zeros((T.h, T.w)); L = {}
    own = T.skin.mean(2)
    def lay(S, x, y, a, eye=None):
        """The source's paint at (x, y): as light and dark on this head's skin; what is not skin (an eye) in its own colour."""
        nonlocal col, mg
        src, sk = S.at(S.rgb, x, y), np.maximum(S.at(S.skin, x, y), 8); r = np.clip(src / sk, 0, 1.6)
        lay_ = np.clip(col * r, 0, 255); g = np.ones_like(a)
        if eye is not None: g = 1 - eye; lay_ = lay_ * g[..., None] + src * eye[..., None]
        col = col * (1 - a[..., None]) + lay_ * a[..., None]; mg = mg * (1 - a) + 255 * g * a
    for i in (0, 1):                                                                    # (1 = his left; `one`: one good eye, mirrored)
        side = 1 if i else -1; te = T.eyes[i]
        # nose and mouth first, then the eyes, the brows last
        if i == 0:
            n = P["nose"]; S = head(n["from"]); sn, tn = S.lm["nose"], T.lm["nose"]; sx = n.get("w", 1); sy = n.get("h", 1)
            x, y = sn[0] + (T.X - tn[0]) / sx, sn[1] + (T.Y - tn[1]) / sy
            lay(S, x, y, n.get("k", 1) * (1 - smooth(0.75, 1.15, np.hypot((x - sn[0]) / 0.026, (y - sn[1] + 0.002) / 0.019))))
            if "mouth" in P:
                m = P["mouth"]; S = head(m["from"]); sm, tm = S.lm["mouth"], T.lm["mouth"]; sx = m["w"] / sm[2]; dy = T.Y - tm[1] - m.get("curve", 0) * (((T.X - tm[0]) / m["w"]) ** 2 - 0.35)
                x, y = sm[0] + (T.X - tm[0]) / sx, sm[1] + dy / np.where(dy > 0, m.get("up", 1), m.get("low", 1))
                a = 1 - smooth(0.8, 1.15, np.hypot((x - sm[0]) / (sm[2] * 1.4), (y - sm[1]) / m.get("tall", 0.0135))); was = col.copy(); lay(S, x, y, a)
                if "tint" in m:
                    red = smooth(0.04, 0.16, (S.at(S.rgb, x, y) @ [1, -1, 0]) / np.maximum(S.at(S.rgb, x, y).mean(-1), 20) - (S.at(S.skin, x, y) @ [1, -1, 0]) / np.maximum(S.at(S.skin, x, y).mean(-1), 20)) * a
                    col *= 1 + (np.array(m["tint"]) - 1) * red[..., None]
                # (the mask calls painted lips not skin, so they keep their own red on every skin)
                c = S.at(S.rgb, x, y); k = S.at(S.skin, x, y); redder = (c[..., 0] - c[..., 1]) / np.maximum(c[..., 0], 20) - (k[..., 0] - k[..., 1]) / np.maximum(k[..., 0], 20)
                mg = mg * (1 - 0.8 * blur(smooth(0.02, 0.1, redder) * (np.hypot((x - sm[0]) / (sm[2] * 1.12), (y - sm[1]) / 0.0115) < 1) * a, 1.2))
                L["mouth"] = m["w"]
        e = P["eyes"]; S = head(e["from"]); k = e.get("one", i); flip = 1 if k == i else -1; se = S.eyes[k]; ir = S.lm["iris"][k]
        sx, sy = e["w"] / se[2], e["h"] / se[3]; t = e.get("tilt", 0) * side; dx, dy = T.X - te[0], T.Y - te[1]
        qx, qy = (dx * np.cos(t) + dy * np.sin(t)) * flip, -dx * np.sin(t) + dy * np.cos(t)
        x, y = se[0] + qx / sx, se[1] + qy / sy; px, py = (x - se[0]) / se[2], (y - se[1]) / se[3]
        kx = np.sqrt(np.clip(1 - (px / 1.1) ** 2, 0, 1)); inside = 1 - smooth(0.92, 1.12, np.abs(py) / np.maximum(kx * 1.06, 0.02)); inside = inside * smooth(1.08, 1.0, np.abs(px))
        rgb = S.at(S.rgb, x, y); sk = np.maximum(S.at(S.skin, x, y), 8); lum = rgb.mean(-1) / sk.mean(-1)
        sat = lambda c: (c[..., 0] - c[..., 2]) / np.maximum(c[..., 0], 12)
        white = smooth(0.84, 0.62, sat(rgb) / np.maximum(sat(sk), 0.05)) * smooth(0.5, 0.75, lum) * smooth(1.7, 1.4, np.hypot(px, py * 0.75))
        notskin = np.maximum(np.maximum(inside, white), smooth(0.42, 0.3, lum) * smooth(1.6, 1.2, np.hypot(px, py)))
        notskin = np.clip(blur(notskin, 1.3), 0, 1)
        d = np.hypot(px / 1.75, (y - se[1]) / max(se[3] * 2.3, 0.0115)); a = (1 - smooth(0.78, 1.0, d)) * (1 - S.at(S.browNear, x, y))
        lay(S, x, y, a, notskin)
        # (the white of an eye is the same cool white to its corners: a warm one read as skin)
        w = a * np.maximum(white, inside) * smooth(0.95, 0.72, sat(rgb) / np.maximum(sat(sk), 0.05)) * smooth(120, 165, rgb.mean(-1)); w = blur(w, 1.2); g = np.maximum(col.mean(-1), 205)[..., None] * np.array([0.985, 0.995, 1.02]); col = col + (g - col) * (0.85 * w)[..., None]
        if e.get("bare"):                                                               # make-up off: the shade round the eye back to skin
            b = e["bare"] * a * (1 - notskin) * smooth(0.42, 0.6, lum) * smooth(1.0, 0.92, lum); col += (T.skin - col) * b[..., None]
        if e.get("iris"):
            rr = np.hypot(x - ir[0], y - ir[1]) / ir[2]; l = rgb.mean(-1); w = inside * (1 - smooth(0.85, 1.05, rr)) * smooth(16, 45, l) * smooth(190, 130, l); col *= 1 + (np.array(e["iris"]) - 1) * w[..., None]
        L.setdefault("eyes", [None, None])[i] = [te[0], te[1], e["w"], e["h"]]
        L.setdefault("iris", [None, None])[i] = [round(te[0] + (ir[0] - se[0]) * sx * flip, 4), round(te[1] + (ir[1] - se[1]) * sy, 4), round(ir[2] * (sx * sy) ** 0.5, 4)]
        b = P["brows"]; S = head(b["from"]); k = b.get("one", i); s2 = 1 if k else -1
        at = (T.X - T.cx) * side / T.half; u = at / b.get("long", 1); base = np.polyval(S.browline[k], np.clip(u, 0.3, 1.9))
        now = T.lm["browY"] + b.get("up", 0) + (base - S.lm["browY"]) * b.get("arch", 1) + b.get("tilt", 0) * (at - 1.0); dd = (T.Y - now) / (b.get("t", 1) * (1 - 0.6 * smooth(b.get("end", 1.66) - 0.6, b.get("end", 1.66) + 0.1, at)))      # (thinner to its end)
        x, y = S.cx + s2 * u * S.half, base + dd; w = S.at(S.brow, x, y) * smooth(0.05, 0.15, at) * (1 - smooth(b.get("end", 1.9), b.get("end", 1.9) + 0.12, at)) * (np.abs(dd) < 0.0165) * b.get("ink", 1)
        w = blur(w, 1.5); ink = np.array(head(b["from"]).rgb)[S.brow > 0.8].mean(0) if (S.brow > 0.8).any() else np.array([40, 28, 20]); src = S.at(S.rgb, x, y); src = np.minimum(src, ink * 1.35)
        col = col * (1 - w[..., None]) + src * w[..., None]; mg = mg * (1 - w); mb = mb * (1 - w) + 255 * w
    L["browY"] = round(T.lm["browY"] + P["brows"].get("up", 0), 4)
    # freckles, a mole, rosy cheeks, the lines of an age (an older painting's own, laid as light and dark)
    if "lines" in P:
        S = head(P["lines"]["from"]); sx, ssy = S.half / T.half, 1.0; ey, sy = (T.eyes[0][1] + T.eyes[1][1]) / 2, (S.eyes[0][1] + S.eyes[1][1]) / 2; my, smy = T.lm["mouth"][1], S.lm["mouth"][1]; k = (sy - smy) / (ey - my)
        x, y = S.cx + (T.X - T.cx) * sx, smy + (T.Y - my) * k; r = np.clip(S.at(S.rgb, x, y) / np.maximum(S.at(blur(S.rgb, 9), x, y), 8), 0.72, 1.06)
        w = P["lines"].get("k", 1) * smooth(0.95, 1.2, S.at(S.eye, x, y)) * smooth(0.95, 1.2, S.at(S.mouth, x, y)) * smooth(0.95, 1.2, S.at(S.nose, x, y)) * (1 - S.at(np.clip(blur((S.brow > 0.08) * 1.0, 6) * 5, 0, 1), x, y)) * smooth(2.1, 1.7, np.abs(T.X - T.cx) / T.half) * (1 - mb / 255)
        col *= 1 + (r - 1) * w[..., None]
    rng = np.random.default_rng(7)
    if P.get("freckles"):
        for _ in range(110):
            fx, fy, fr, fk = T.cx + (rng.random() + rng.random() - 1) * T.half * 1.75, T.lm["nose"][1] + 0.011 + (rng.random() + rng.random() - 1) * 0.017, 0.00045 + rng.random() * 0.0006, (0.14 + 0.24 * rng.random()) * P["freckles"]
            w = fk * (1 - smooth(fr * 0.5, fr * 2.2, np.hypot(T.X - fx, T.Y - fy))) * smooth(0.9, 1.2, T.eye); col *= 1 - w[..., None] * np.array([0.55, 1, 1.1])
    if P.get("blush"):
        w = P["blush"] * 0.2 * np.exp(-(np.hypot(np.abs(T.X - T.cx) - T.half * 1.02, (T.Y - T.lm["nose"][1] - 0.001) * 1.3) / 0.017) ** 2); col *= 1 - w[..., None] * np.array([0.12, 1, 0.9])
    if P.get("mole"):
        w = 0.6 * (1 - smooth(0.0007, 0.0018, np.hypot(T.X - T.lm["nose"][0] - P["mole"][0], T.Y - T.lm["nose"][1] - P["mole"][1]))); col *= 1 - w[..., None]
    # where it lies: the middle of the face, soft at the edge; a man's keeps his own mouth and beard
    ax = np.abs(T.X - T.cx) / T.half; top = smooth(T.lm["browY"] + 0.034, T.lm["browY"] + 0.02, T.Y); low = T.lm["chinY"] + 0.004 if "mouth" in P else T.lm["mouth"][1] + 0.013
    al = top * smooth(low, low + 0.008, T.Y) * smooth(2.25, 1.95, ax) * blur(T.on * 1.0, 1.5) ** 2 * (1 - smooth(0.3, 0.7, T.mask[..., 0] / 255))
    im = np.concatenate([np.clip(col, 0, 255), np.stack([al * 255, np.clip(mg, 0, 255), np.clip(mb, 0, 255)], -1)], 1)
    prev = T.rgb * (1 - al[..., None]) + np.clip(col, 0, 255) * al[..., None]
    return im, prev, L

W3, W2, W1 = "w3", "w2", "w1"
PAINTINGS = {
    # women, over w1
    "w-round": ("w1", {"eyes": {"from": "w3", "w": 0.0128, "h": 0.0074, "tilt": -0.04, "bare": 0.5}, "brows": {"from": "w3", "end": 1.66, "up": 0.004, "t": 0.85, "one": 0}, "nose": {"from": "w3", "w": 0.8, "h": 0.85}, "mouth": {"from": "w3", "w": 0.0225, "up": 0.9, "low": 0.95}, "freckles": 0.8, "blush": 0.5}),
    "w-lined": ("w1", {"eyes": {"from": "w2", "w": 0.0122, "h": 0.0053, "tilt": -0.1}, "brows": {"from": "w2", "up": 0.0025, "t": 0.9, "one": 0}, "nose": {"from": "w2"}, "mouth": {"from": "w2", "w": 0.026}, "lines": {"from": "w2", "k": 1}, "blush": 0.4}),
    "w-calm": ("w1", {"eyes": {"from": "h5", "w": 0.0128, "h": 0.0059, "tilt": 0.03}, "brows": {"from": "w3", "end": 1.66, "one": 1, "up": 0.0012, "t": 0.8, "arch": 0.35, "tilt": -0.001}, "nose": {"from": "h5", "w": 0.85, "h": 0.9}, "mouth": {"from": "h5", "w": 0.0215, "up": 1.35, "low": 1.35, "tint": [0.98, 0.84, 0.86]}}),
    "w-bold": ("w1", {"eyes": {"from": "m2", "w": 0.0126, "h": 0.0055, "tilt": 0.08}, "brows": {"from": "h1", "one": 1, "up": 0.0025, "t": 0.6, "arch": 1.15}, "nose": {"from": "h1", "w": 0.8, "h": 0.9}, "mouth": {"from": "h1", "w": 0.0245, "up": 1.15, "low": 1.05, "tint": [0.96, 0.82, 0.84]}, "mole": [0.024, -0.008]}),
    # men, over the one painting h3, h7, h8 and h9 share (they keep their own mouth and beard)
    "p-calm": ("h8", {"eyes": {"from": "h5", "w": 0.0175, "h": 0.0084}, "brows": {"from": "m2", "one": 0, "t": 0.72, "arch": 0.6, "up": -0.001, "end": 1.5}, "nose": {"from": "h5"}}),
    "p-keen": ("h8", {"eyes": {"from": "h1", "one": 1, "w": 0.0185, "h": 0.0098}, "brows": {"from": "h1", "one": 1, "t": 0.85, "up": 0.0015, "end": 1.45}, "nose": {"from": "h1"}}),
    "p-stern": ("h8", {"eyes": {"from": "h4", "w": 0.0165, "h": 0.0075}, "brows": {"from": "h4", "one": 0, "t": 0.95, "end": 1.5}, "nose": {"from": "h4"}}),
}

# the four kit heads that shared one painting, each its own face now
WEAR = {"h3": "p-keen", "h7": "p-calm", "h9": "p-stern"}   # (h8 keeps the first one)
