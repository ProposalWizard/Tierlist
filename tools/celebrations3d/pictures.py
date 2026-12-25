"""Quick solid pictures of a performance, straight from the numbers (numpy and Pillow; no browser, no 3D engine).

For looking while a move is being made: the real skin of one of the six heads, in a red kit, on striped grass
with its shadow, from any camera. The last word is always the game's own picture (/star-celebrations-dev).

    sheet([you, mate], frames, [cam, cam], "out.jpg")      cam = dict(pos=, look=, fov=) or a function of the frame
"""
import numpy as np
from PIL import Image, ImageDraw

from body import CANON, qr, unit, FPS

KIT = dict(shirt=(205, 38, 52), trim=(245, 245, 245), shorts=(240, 240, 240), socks=(200, 34, 46), boots=(28, 28, 32), skin=(214, 150, 108), hair=(48, 34, 28), mouth=(120, 40, 40))
SUN = unit(np.array([0.55, 0.8, 0.35]))


def paint(body, which, kit):
    """A colour for every skin point, by where it is on the standing body."""
    k0 = body.skin[which]["kit"]
    B = body.skin[which]["bones"]
    from rig import NAMES
    cols = {}
    for k in CANON:
        p = np.array(B[NAMES["p3"][k]]["p"]) + body.points(which, k)[:, :3]
        y = p[:, 1]
        c = np.zeros((len(p), 3))
        if k == "head" or k == "neck":
            c[:] = kit["skin"]
            c[(y > 1.735) | ((p[:, 2] < 0.02) & (y > 1.60))] = kit["hair"]
            c[y < k0["collarY"] - 0.005] = kit["shirt"]
        elif k[:-1] in ("fore", "hand"):
            c[:] = kit["skin"]
        elif k[:-1] == "arm":
            al = np.abs(p[:, 0]) + 0
            lo = B[NAMES["p3"][k]]["p"][1] - 0.243 * k0["sleeveT"]
            c[:] = np.where((y > lo)[:, None], kit["shirt"], kit["skin"])
        elif k[:-1] in ("foot", "toe"):
            c[:] = np.where((y < k0["bootY"])[:, None], kit["boots"], kit["socks"])
        elif k[:-1] == "shin":
            c[:] = np.where((y < k0["bootY"])[:, None], kit["boots"], np.where((y < k0["sockY"])[:, None], kit["socks"], kit["skin"]))
        else:
            c[:] = np.where((y > k0["hemY"])[:, None], kit["shirt"], np.where((y > k0["shortsLoY"])[:, None], kit["shorts"], kit["skin"]))
        cols[k] = c
    return cols


SIZE = {"fore": 0.026, "hand": 0.017, "head": 0.016, "neck": 0.018, "arm": 0.021, "thigh": 0.020, "shin": 0.020, "foot": 0.018, "toe": 0.016}


class Man:
    def __init__(self, take, which="toon-p1", kit=None, name=""):
        self.t, self.which, self.name = take, which, name
        self.kit = {**KIT, **(kit or {})}
        self.cols = paint(take.b, which, self.kit)
        self.D, self.P = take.on(which)

    def points(self, i):
        i = min(max(i, 0), self.t.n - 1)
        pos, nor, col, rad = [], [], [], []
        for k in CANON:
            s = self.t.b.points(self.which, k)
            q = self.D[k][i]
            pos.append(self.P[k][i] + qr(q, s[:, :3]))
            nor.append(qr(q, s[:, 3:]))
            col.append(self.cols[k])
            rad.append(np.full(len(s), SIZE.get(k.rstrip("LR") if k[-1] in "LR" else k, 0.028)))
        return np.concatenate(pos), np.concatenate(nor), np.concatenate(col), np.concatenate(rad)


def view(cam, w, h):
    pos, look = np.array(cam["pos"], float), np.array(cam["look"], float)
    f = unit(look - pos)
    r = unit(np.cross(f, [0, 1.0, 0]))
    u = np.cross(r, f)
    return pos, np.stack([r, u, f]), (h / 2) / np.tan(np.radians(cam.get("fov", 35)) / 2)


def shot(men, i, cam, size=(220, 300), label=None, lines=()):
    w, h = size
    if callable(cam):
        cam = cam(i)
    pos, M, F = view(cam, w, h)
    # the grass: stripes, metre lines, the men's shadow
    yy, xx = np.mgrid[0:h, 0:w]
    ray = np.stack([(xx + 0.5 - w / 2) / F, -(yy + 0.5 - h / 2) / F, np.ones((h, w))], -1) @ M
    img = np.zeros((h, w, 3)) + np.array([92, 104, 128.0])
    hit = ray[..., 1] < -1e-4
    k = np.where(hit, -pos[1] / np.where(hit, ray[..., 1], -1), 0)
    gx, gz = pos[0] + ray[..., 0] * k, pos[2] + ray[..., 2] * k
    far = hit & (k < 60)
    stripe = (np.floor(gz / 1.0).astype(int) + np.floor(gx / 1.0).astype(int)) % 2
    g = np.where(stripe[..., None] == 0, np.array([74, 142, 72.0]), np.array([66, 130, 65.0]))
    img[far] = g[far]
    data = [m.points(i) for m in men]
    P = np.concatenate([d[0] for d in data])
    N = np.concatenate([d[1] for d in data])
    C = np.concatenate([d[2] for d in data])
    R = np.concatenate([d[3] for d in data])
    cell = 0.03
    c0 = P[:, [0, 2]].min(0) - 1.0
    S = np.zeros((int((np.ptp(P[:, 0]) + 3) / cell) + 2, int((np.ptp(P[:, 2]) + 3) / cell) + 2))
    t = np.maximum(P[:, 1], 0) / SUN[1]
    ix = ((P[:, 0] - SUN[0] * t - c0[0]) / cell).astype(int)
    iz = ((P[:, 2] - SUN[2] * t - c0[1]) / cell).astype(int)
    ok = (ix > 1) & (iz > 1) & (ix < S.shape[0] - 2) & (iz < S.shape[1] - 2)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            S[ix[ok] + a, iz[ok] + b] = 1
    with np.errstate(invalid="ignore"):
        sx, sz = np.where(far, (gx - c0[0]) / cell, -1), np.where(far, (gz - c0[1]) / cell, -1)
    inside = far & (sx >= 0) & (sz >= 0) & (sx < S.shape[0]) & (sz < S.shape[1])
    sh = np.zeros((h, w))
    sh[inside] = S[sx[inside].astype(int), sz[inside].astype(int)]
    img *= (1 - 0.45 * sh)[..., None]
    # the men: every skin point a small disc, nearest last
    q = (P - pos) @ M.T
    face = np.sum(N * unit(pos - P), -1)
    keep = (q[:, 2] > 0.15) & (face > -0.15)
    q, N, C, R = q[keep], N[keep], C[keep], R[keep]
    lit = 0.52 + 0.55 * np.clip(N @ SUN, 0, 1) + 0.10 * np.clip(N[:, 1], -1, 1)
    C = np.clip(C * lit[:, None], 0, 255)
    px, py, pr = q[:, 0] / q[:, 2] * F + w / 2, -q[:, 1] / q[:, 2] * F + h / 2, np.maximum(R / q[:, 2] * F, 0.7)
    m = int(np.ceil(min(pr.max() if len(pr) else 1, 14)))
    idx, dep, src = [], [], []
    base = np.arange(len(px))
    for dy in range(-m, m + 1):
        for dx in range(-m, m + 1):
            d2 = dx * dx + dy * dy
            s = d2 <= pr * pr
            if not s.any():
                continue
            X, Y = (px[s] + dx).astype(int), (py[s] + dy).astype(int)
            o = (X >= 0) & (Y >= 0) & (X < w) & (Y < h)
            idx.append(Y[o] * w + X[o])
            dep.append(q[s, 2][o] + d2 / (F * F) * 0.5)
            src.append(base[s][o])
    if idx:
        idx, dep, src = np.concatenate(idx), np.concatenate(dep), np.concatenate(src)
        order = np.argsort(-dep, kind="stable")
        flat = img.reshape(-1, 3)
        flat[idx[order]] = C[src[order]]
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    if label:
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 7 + 6 * len(label), 12], fill=(0, 0, 0))
        d.text((3, 1), label, fill=(255, 255, 120))
    return im


def sheet(men, frames, cams, out, size=(200, 270), cols=None, labels=None):
    """Rows: one per camera; columns: the frames."""
    cams = cams if isinstance(cams, (list, tuple)) else [cams]
    n = len(frames)
    cols = cols or n
    rows = int(np.ceil(n / cols))
    W, H = size
    im = Image.new("RGB", (cols * (W + 3), rows * len(cams) * (H + 3)), (12, 12, 14))
    for c, cam in enumerate(cams):
        for j, f in enumerate(frames):
            t = f"{f / FPS:.2f}" + (f" {labels[c]}" if labels and j % cols == 0 else "")
            im.paste(shot(men, f, cam, size, t), ((j % cols) * (W + 3), ((j // cols) * len(cams) + c) * (H + 3)))
    im.save(out, quality=88)
    return im.size


def around(take, side="front", dist=4.2, fov=34, up=0.95, eye=1.0, bone="hips", yaw=None):
    """A camera that keeps beside him: front, back, left (his left), right, or an angle from his front."""
    ang = {"front": 0, "left": 90, "right": -90, "back": 180, "three": 40}.get(side, side)
    _, P = take.fk()
    def at(i):
        i = min(max(i, 0), take.n - 1)
        p = P[bone][i]
        y = (yaw[i] if np.ndim(yaw) else yaw) if yaw is not None else 0.0
        a = np.radians(ang) + y
        return dict(pos=[p[0] + np.sin(a) * dist, eye, p[2] + np.cos(a) * dist], look=[p[0], up, p[2]], fov=fov)
    return at
