#!/usr/bin/env python3
"""
A head file's painting seen square on, and a new face laid back into the file (28 Dec 2026, RUL-3D-017, RUL-3D-021: only
the paint changes; the mesh, the bones and the size of everything stay).

  python3 tools/faces3d/bake.py fronts            writes fronts/<head>.webp (picture | mask, 0.45 mm a dot) for paint.py
  python3 tools/faces3d/bake.py faces [head ...]  every head: a clean mask round its own painted eyes and brows, and the
                                                  four files that shared one face (paint.py WEAR) each their own painting
Start from the files as they were (git checkout them first): it paints over what is there.

Why the mask (the second picture: red kit, green skin, blue hair, nothing = keep the paint): it was made small and blurred.
The irises were marked as hair, the whites as half skin, and a brow as wide as its blur: in the game a well painted eye came
out in shards, in the colour of the man's hair and skin, under a slab of a brow.
"""
import io, json, os, struct, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(HERE, "../../public/star"); STEP = 0.00045
FILES = {**{f"h{i}": f"people3d/toon-p{i}.glb" for i in range(1, 10)}, "m1": "people3d/toon-mgr.glb", "m2": "../../tools/heads3d/retired/toon-mgr2.glb", "m3": "../../tools/heads3d/retired/toon-mgr3.glb", **{f"w{i}": f"women3d/toon-w{i}.glb" for i in (1, 2, 3)}}
LM = json.load(open(os.path.join(HERE, "fronts/landmarks.json")))

def glb(path):
    d = open(path, "rb").read(); n = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + n]); return j, d[28 + n:]
STRAP = ("h3", "h7", "h8", "h9")
def picture(j, b, i, h=""):
    # the four with a hard black strap of a beard painted in: the same painting without it (strapless/: what faceClean.ts made of it, kept)
    if h in STRAP: return Image.open(os.path.join(HERE, "strapless", ["map.webp", "mask.webp"][i])).convert("RGB")
    v = j["bufferViews"][j["images"][i]["bufferView"]]; o = v.get("byteOffset", 0); return Image.open(io.BytesIO(b[o:o + v["byteLength"]])).convert("RGB")
def mesh(path):
    g = json.loads(subprocess.run(["node", os.path.join(HERE, "geo.mjs"), path], capture_output=True, check=True).stdout)
    return np.array(g["pos"]).reshape(-1, 3), np.array(g["uv"]).reshape(-1, 2), np.array(g["idx"]).reshape(-1, 3)
def tris(xy, W, H):
    """Every triangle's dots: (triangle, rows, columns, the three weights)."""
    for t in range(len(xy)):
        p = xy[t]; x0, y0 = np.maximum(np.floor(p.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int), [W - 1, H - 1])
        if x1 < x0 or y1 < y0: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); (ax, ay), (bx, by), (cx, cy) = p; den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-12: continue
        w0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / den; w1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / den; yield t, ys, xs, w0, w1, 1 - w0 - w1
def sample(im, u, v):
    h, w = im.shape[:2]; x = np.clip(u * w - 0.5, 0, w - 1.001); y = np.clip(v * h - 0.5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]
    return (im[j, i] * (1 - fx) + im[j, i + 1] * fx) * (1 - fy) + (im[j + 1, i] * (1 - fx) + im[j + 1, i + 1] * fx) * fy
def frame(lm):
    cx = (lm["eyes"][0][0] + lm["eyes"][1][0]) / 2; X0, Y0 = cx - 0.1, lm["chinY"] - 0.01; return X0, Y0, int(0.2 / STEP), int((lm["browY"] + 0.05 - Y0) / STEP)
def front(P, F, lm):
    """What is seen square on: the nearest skin at every dot (its depth, its triangle and place in it)."""
    X0, Y0, W, H = frame(lm); xy = np.stack([(P[:, 0] - X0) / STEP, H - 1 - (P[:, 1] - Y0) / STEP], -1)[F]; Z = np.full((H, W), -9.0); T = np.full((H, W), -1); B = np.zeros((H, W, 3))
    for t, ys, xs, a, b, c in tris(xy, W, H):
        m = (a > -1e-3) & (b > -1e-3) & (c > -1e-3); z = a * P[F[t, 0], 2] + b * P[F[t, 1], 2] + c * P[F[t, 2], 2]; m &= z > Z[ys, xs]
        if m.any(): Z[ys[m], xs[m]] = z[m]; T[ys[m], xs[m]] = t; B[ys[m], xs[m]] = np.stack([a[m], b[m], c[m]], -1)
    return Z, T, B

def fronts():
    for h, f in FILES.items():
        if os.environ.get("STRAPLESS") and h not in STRAP: continue      # (only the four, their pictures without the strap)
        j, b = glb(os.path.join(PUB, f)); P, U, F = mesh(os.path.join(PUB, f)); lm = LM[h]; Z, T, B = front(P, F, lm); uv = (U[F[np.maximum(T, 0)]] * B[..., None]).sum(2)
        im = np.concatenate([sample(np.asarray(picture(j, b, i, h if os.environ.get("STRAPLESS") else "")).astype(float), uv[..., 0], uv[..., 1]) * (T >= 0)[..., None] for i in (0, 1)], 1)
        Image.fromarray(im.astype(np.uint8)).save(os.path.join(HERE, f"fronts/{h}.webp"), quality=94, method=6); print(h, im.shape)

def replace(path, new):
    """The file again with these pictures in it (nothing else moves)."""
    j, b = glb(path); at = {j["images"][i]["bufferView"]: x for i, x in new.items()}; out = bytearray()
    for i, v in enumerate(j["bufferViews"]):
        c = v.get("extensions", {}).get("EXT_meshopt_compression"); h = c or v; o = h.get("byteOffset", 0); x = at.get(i, b[o:o + h["byteLength"]])
        while len(out) % 8: out.append(0)
        h["byteOffset"] = len(out); h["byteLength"] = len(x); out += x
    while len(out) % 4: out.append(0)
    j["buffers"][0]["byteLength"] = len(out); s = json.dumps(j, separators=(",", ":")).encode(); s += b" " * (-len(s) % 4)
    d = struct.pack("<4sII", b"glTF", 2, 28 + len(s) + len(out)) + struct.pack("<I4s", len(s), b"JSON") + s + struct.pack("<I4s", len(out), b"BIN\0") + bytes(out); open(path, "wb").write(d); return len(d)

def bake(h, arts, over):
    """arts: for the picture and for the mask, (colours, how much of them) seen square on `over`; laid on head h, eyes on eyes and mouth on mouth."""
    path = os.path.join(PUB, FILES[h]); j, b = glb(path); P, U, F = mesh(path); lm, on = LM[h], LM[over]; Z, T, _ = front(P, F, lm); X0, Y0, W, H = frame(lm); A0, B0, _, _ = frame(on); ah, aw = arts[0][1].shape
    mid = lambda m: ((m["eyes"][0][0] + m["eyes"][1][0]) / 2, (m["eyes"][0][1] + m["eyes"][1][1]) / 2, (m["eyes"][1][0] - m["eyes"][0][0]) / 2)
    a, o = mid(lm), mid(on); kx = o[2] / a[2]; ky = (o[1] - on["mouth"][1]) / (a[1] - lm["mouth"][1]); new = {}
    # only the triangles of the face
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); face = np.where((P[F][..., 1].min(1) > lm["chinY"] - 0.03) & (n[:, 2] > 0) & (P[F][..., 2].max(1) > lm["eyeZ"] - 0.12))[0]
    for i in (0, 1):
        I = np.asarray(picture(j, b, i, h)).astype(float); hh, ww = I.shape[:2]; out = I.copy(); far = np.full((hh, ww), 9.0); xy = np.stack([U[..., 0] * ww - 0.5, U[..., 1] * hh - 0.5], -1)[F[face]]
        for t, ys, xs, wa, wb, wc in tris(np.stack([xy[:, k] + 2.0 * (xy[:, k] - xy.mean(1)) / np.maximum(np.linalg.norm(xy[:, k] - xy.mean(1), axis=1, keepdims=True), 1e-6) for k in range(3)], 1), ww, hh):
            # (each triangle a little past its own edge, so no old paint shows at a seam; the triangle a dot lies in decides)
            (ax, ay), (bx, by), (cx, cy) = xy[t]; den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(den) < 1e-9: continue
            wa = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / den; wb = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / den; wc = 1 - wa - wb
            miss = np.maximum(0, -np.minimum(np.minimum(wa, wb), wc)); m = (miss < far[ys, xs]) & (miss < 1.2)
            if not m.any(): continue
            ys, xs, wa, wb, wc = ys[m], xs[m], wa[m], wb[m], wc[m]; far[ys, xs] = miss[m]; v = F[face[t]]; ca, cb, cc = np.clip(wa, 0, 1), np.clip(wb, 0, 1), np.clip(wc, 0, 1); s = ca + cb + cc
            r = (P[v[0]] * ca[:, None] + P[v[1]] * cb[:, None] + P[v[2]] * cc[:, None]) / s[:, None]
            gx = np.clip(np.round((r[:, 0] - X0) / STEP).astype(int), 0, W - 1); gy = np.clip(np.round(H - 1 - (r[:, 1] - Y0) / STEP).astype(int), 0, H - 1); f = np.clip((r[:, 2] - Z[gy, gx] + 0.006) / 0.003, 0, 1)
            x = o[0] + (r[:, 0] - a[0]) * kx; y = np.where(r[:, 1] > a[1], o[1] + r[:, 1] - a[1], o[1] + (r[:, 1] - a[1]) * ky)
            pu, pv = (x - A0) / STEP, ah - 1 - (y - B0) / STEP; ok = (pu >= 0) & (pu < aw - 1) & (pv >= 0) & (pv < ah - 1); C = sample(np.dstack(arts[i]), (pu + 0.5) / aw, (pv + 0.5) / ah)
            k = (C[:, 3] * f * ok)[:, None]; out[ys, xs] = I[ys, xs] * (1 - k) + C[:, :3] * k
        old = j["bufferViews"][j["images"][i]["bufferView"]]["byteLength"]
        for q in (90, 86, 82, 78, 74, 70, 66, 62, 58):                 # (never a bigger download than the file it replaces)
            f = io.BytesIO(); Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f, "WEBP", quality=q, method=6)
            if f.tell() <= old: break
        new[i] = f.getvalue(); print(f"  {h} picture {i}: {old} -> {len(new[i])} bytes (quality {q})")
    print(f"{h}: {replace(path, new)} bytes")

def iris_of(T, k=1.0):
    """1 inside each painted iris."""
    import paint as Q
    return np.maximum(*[Q.smooth(1.06 * k, 0.94 * k, np.hypot(T.X - i[0], T.Y - i[1]) / i[2]) for i in T.lm["iris"]])
def measure(T):
    """Each iris again, off the paint: its two sides where it is widest, its middle by its darkest part (the spots in the game can be 2 mm off)."""
    import paint as Q
    l = Q.blur(T.rgb, 0.8).mean(-1); out = []
    for e, ir in zip(T.eyes, T.lm["iris"]):
        inside = np.hypot((T.X - e[0]) / e[2], (T.Y - e[1]) / e[3]) < 0.9; hi = np.percentile(l[inside], 92); dark = inside & (l < hi * 0.62); L, R = [], []
        for r in np.where(np.abs(T.y - e[1]) < e[3] * 0.45)[0]:
            c = np.where(dark[r] & (np.abs(T.x - ir[0]) < ir[2] * 1.7))[0]
            if len(c) > 6: L.append(T.x[c[0]]); R.append(T.x[c[-1]])
        if len(L) < 4: out.append(list(ir)); continue
        a, b = np.median(L), np.median(R); rad = float(np.clip((b - a) / 2, ir[2] * 0.8, ir[2] * 1.3)); cx = float((a + b) / 2)
        pup = inside & (np.hypot(T.X - cx, T.Y - ir[1]) < rad * 1.1); pup &= l < np.percentile(l[pup], 30); cy = float(np.clip(T.Y[pup].mean(), ir[1] - rad * 0.25, ir[1] + rad * 0.25)); out.append([cx, cy, rad])
    return out
def whites(T, W):
    import paint as Q
    l = T.rgb.mean(-1); neutral = np.maximum(l, 60)[..., None] * np.array([1.004, 1.0, 0.985]); iw = iris_of(T) * Q.smooth(14, 34, l) * Q.smooth(150, 105, l)
    lift = np.clip(T.rgb * 1.28 + np.array([5, 4, 3]), 0, 255); return neutral * (1 - iw[..., None]) + lift * iw[..., None], iw

SHEET = os.path.join(PUB, "people3d/eyes.webp"); CELL = (96, 64); REACH = (1.6, 2.3); ROWS = list(FILES)
def eyes():
    """THE EYE SHEET: every head's two painted eyes, each twice: the eye with its iris taken out, and the iris. A moving face slides
    the one behind the other (toon/shader.ts TOON_FACE). A row a head (ROWS), left to right: his right eye's white, its iris, his
    left's. A cell reaches REACH half widths and half heights either side of the eye's middle. Alpha: how much is eye, not skin."""
    import paint as Q
    cw, ch = CELL; S = np.zeros((ch * len(ROWS), cw * 4, 4))
    for r, h in enumerate(ROWS):
        id_ = Q.WEAR.get(h); T = Q.head(h)
        if id_:
            over, spec = Q.PAINTINGS[id_]; _, prev, L = Q.paint(over, spec); O = Q.head(over); T = object.__new__(Q.Head); T.__dict__.update(O.__dict__); T.rgb = prev; T.lm = {**O.lm, "eyes": L["eyes"], "iris": L["iris"], "browY": L["browY"]}; T.eyes = L["eyes"]
        E, W = clean(h, T)[2:4]; ME = measure(T); T.lm = {**T.lm, "iris": ME}; col, iw = whites(T, W); w = np.maximum(W * 0.8, iw)[..., None]; rgb = T.rgb * (1 - w) + col * w; I = iris_of(T, 1.12)
        for i in (0, 1):
            e, ir = T.eyes[i], T.lm["iris"][i]; near = np.hypot((T.X - e[0]) / e[2], (T.Y - e[1]) / e[3])
            lum = rgb.mean(-1); good = (lum > np.percentile(lum[near < 0.9], 80) * 0.9) & (near < 0.95) & (I < 0.02); bg = Q.blur(Q.fill(rgb, 1.0 - good), 2) if good.sum() > 20 else np.full_like(rgb, 205.0); bg = bg.mean(-1)[..., None] * np.array([1.004, 1.0, 0.985]) * (1.06 - 0.2 * Q.smooth(e[1] + e[3] * 0.1, e[1] + e[3] * 0.95, T.Y))[..., None]
            inside = Q.smooth(1.0, 0.84, near); k = np.maximum(inside, I * Q.smooth(1.1, 0.95, near))[..., None]; base = rgb * (1 - k) + bg * k
            # the iris whole: what the lid's line hides of it is its own dark rim
            d = np.hypot(T.X - ir[0], T.Y - ir[1]) / ir[2]; out = Q.smooth(0.9, 1.06, np.abs(T.Y - e[1]) / np.maximum(e[3] * np.sqrt(np.clip(1 - ((T.X - e[0]) / (e[2] * 1.1)) ** 2, 0.01, 1)), 1e-4)); rim = np.median(rgb[(d < 1) & (d > 0.8) & (lum < 110)], axis=0) if ((d < 1) & (d > 0.8) & (lum < 110)).any() else np.array([45, 34, 28]); iris = rgb * (1 - out[..., None]) + rim * out[..., None]
            gx = e[0] + ((np.arange(cw) + 0.5) / cw * 2 - 1) * REACH[0] * e[2]; gy = e[1] - ((np.arange(ch) + 0.5) / ch * 2 - 1) * REACH[1] * e[3]; GX, GY = np.meshgrid(gx, gy)
            for q, (c, a) in enumerate(((base, E), (iris, Q.smooth(1.05, 0.92, d)))): x0 = (i * 2 + q) * cw; S[r * ch:(r + 1) * ch, x0:x0 + cw, :3] = T.at(c, GX, GY); S[r * ch:(r + 1) * ch, x0:x0 + cw, 3] = T.at(a, GX, GY) * 255
    Image.fromarray(np.clip(S, 0, 255).astype(np.uint8), "RGBA").save(SHEET, "WEBP", quality=76, alpha_quality=50, method=6); print("eyes.webp", S.shape, os.path.getsize(SHEET), "bytes")

def clean(h, T=None):
    """This head's own eyes and brows, marked exactly: (picture, how much), (mask, how much), square on."""
    import paint as Q
    T = T or Q.head(h); E = np.zeros((T.h, T.w)); W = np.zeros((T.h, T.w)); sk = np.maximum(T.skin, 8); lum = T.rgb.mean(-1) / sk.mean(-1); sat = lambda c: (c[..., 0] - c[..., 2]) / np.maximum(c[..., 0], 12)
    for e in T.eyes:
        px, py = (T.X - e[0]) / e[2], (T.Y - e[1]) / e[3]; near = np.hypot(px, py * 0.8); kx = np.sqrt(np.clip(1 - (px / 1.12) ** 2, 0, 1)); inside = (1 - Q.smooth(0.9, 1.1, np.abs(py) / np.maximum(kx * 1.04, 0.02))) * Q.smooth(1.1, 1.0, np.abs(px))
        white = Q.smooth(0.8, 0.55, sat(T.rgb) / np.maximum(sat(sk), 0.05)) * Q.smooth(0.5, 0.75, lum) * Q.smooth(1.75, 1.35, near); dark = Q.smooth(0.55, 0.38, lum) * Q.smooth(1.9, 1.5, near)
        E = np.maximum(E, np.maximum(np.maximum(inside, white), dark)); W = np.maximum(W, np.maximum(white, inside) * Q.smooth(0.5, 0.8, lum) * Q.smooth(110, 150, T.rgb.mean(-1)))
    E = np.clip(Q.blur(E * (1 - T.browNear), 0.8), 0, 1); W = Q.blur(W, 0.8); up = min(e[1] + 0.58 * (T.lm["browY"] - e[1]) for e in T.eyes)
    B = np.maximum(T.brow, Q.smooth(60, 130, T.mask[..., 2]) * Q.smooth(0.8, 0.6, lum) * (T.Y > up)); B = np.clip(Q.blur(B, 2.4) * 1.25, 0, 1) * (1 - E)      # (and a fringe hanging over them)
    y0 = min(e[1] - e[3] * 2.6 for e in T.eyes); half = max(abs(e[0] - T.cx) + e[2] * 1.75 for e in T.eyes); ax = np.abs(T.X - T.cx); top = T.lm["browY"] + 0.0165
    a = Q.smooth(y0, y0 + 0.004, T.Y) * Q.smooth(top + 0.002, top - 0.002, T.Y) * Q.smooth(half + 0.012, half + 0.006, ax) * (T.on * 1.0)
    # (a fringe hanging over the brows, the hair at the temples: left as they are)
    other = np.clip(Q.blur(((T.mask[..., 2] > 90) & (T.brow < 0.1) & (E < 0.1) & (T.Y > max(e[1] + e[3] * 1.4 for e in T.eyes)) & (lum < 0.7)) * 1.0, 1.5) * 3, 0, 1); a *= 1 - other
    # (the whites: one clean white to the corners; the iris a little brighter: it went black in the game's light)
    col, iw = whites(T, W * 0.8)
    return (col, np.maximum(W * 0.8, iw) * a), (np.dstack([np.zeros_like(E), 255 * (1 - E) * (1 - B), 255 * B]), a), E, W

if __name__ == "__main__":
    if sys.argv[1:2] == ["fronts"]: fronts()
    else:
        import paint
        for h in FILES:
            if len(sys.argv) > 2 and h not in sys.argv[2:]: continue
            id_ = paint.WEAR.get(h)
            if id_:
                over, spec = paint.PAINTINGS[id_]; im, _, marks = paint.paint(over, spec); w = im.shape[1] // 2; al = im[:, w:, 0] / 255; bake(h, ((im[:, :w], al), (np.dstack([im[:, w:, 0] * 0, im[:, w:, 1], im[:, w:, 2]]), al)), over); 
                # where the new features are on this head: into lib/star/style3d/toon/faceLandmarks.ts (eyes, iris, browY)
                m, o = LM[h], LM[over]; mid = lambda q: ((q["eyes"][0][0] + q["eyes"][1][0]) / 2, (q["eyes"][0][1] + q["eyes"][1][1]) / 2, (q["eyes"][1][0] - q["eyes"][0][0]) / 2); A, O = mid(m), mid(o); kx = O[2] / A[2]
                print("  ", h, json.dumps({"eyes": [[*m["eyes"][i][:2], round(marks["eyes"][i][2] / kx, 4), marks["eyes"][i][3]] for i in (0, 1)], "iris": [[round(A[0] + (q[0] - O[0]) / kx, 4), round(A[1] + q[1] - O[1], 4), q[2]] for q in marks["iris"]], "browY": round(A[1] + marks["browY"] - O[1], 4)}))
            else: bake(h, clean(h)[:2], h)
        eyes()
