"""Puts every printed picture on a few big sheets: `python pack.py <folder with out, out2, men2, men, bits> <public/royale> [scale]`. Also the small pictures the menus show."""
import sys, os, json, glob, math
import numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; K = float(sys.argv[3]) if len(sys.argv) > 3 else 0.86; W = 2048; PAD = 6; CELL = 160; TALL = 184; FEET = 148
os.makedirs(dst + "/ui", exist_ok=True); items = []
def add(name, im, ax, ay, k=K):
    b = im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox() or (0, 0, 1, 1); im = im.crop(b); ax -= b[0]; ay -= b[1]
    if k != 1: n = (max(1, round(im.width * k)), max(1, round(im.height * k))); p = im.convert("RGBa").resize(n, Image.LANCZOS).convert("RGBA"); im = p
    items.append((name, im, ax * k, ay * k, k))
ui = {}
for d in ("out", "out2"):
    L = json.load(open(f"{src}/{d}/list.json"))
    for n, (w, h, ax, ay) in L.items():
        im = Image.open(f"{src}/{d}/{n}.png"); add(n, im, ax, ay); ui[n] = im
for f in sorted(glob.glob(f"{src}/men2/man-*.png")):
    k = os.path.basename(f)[4:-4]; im = Image.open(f)
    for j in range(im.height // TALL):
        for i in range(im.width // CELL):
            c = im.crop((i * CELL, j * TALL, (i + 1) * CELL, (j + 1) * TALL))
            if k == "keeper": a = np.array(c); a[122:] = 0; c = Image.fromarray(a)   # he stands in a box: only the top of him shows
            add(f"m-{k}-{j}-{i}", c, CELL / 2, FEET)
for f in sorted(glob.glob(f"{src}/bits/*.png")): im = Image.open(f); n = os.path.basename(f)[:-4]; add(n, im, im.width / 2, im.height / 2, 1 if n[:2] in ("n-", "w-", "wh") else K)
items.sort(key=lambda t: -t[1].height); sheets = []; pics = {}
class Sheet:
    def __init__(s): s.im = Image.new("RGBA", (W, W)); s.sky = [(0, 0, W)]
    def fit(s, w, h):
        best = None
        for i, (x, y, l) in enumerate(s.sky):
            if x + w > W: break
            top = y; r = w; j = i
            while r > 0: top = max(top, s.sky[j][1]); r -= s.sky[j][2] if j > i or True else 0; j += 1
            if top + h <= W and (best is None or top < best[1]): best = (x, top)
        return best
    def take(s, x, y, w, h):
        out = []
        for a, b, l in s.sky:
            if a + l <= x or a >= x + w: out.append((a, b, l)); continue
            if a < x: out.append((a, b, x - a))
            if a + l > x + w: out.append((x + w, b, a + l - x - w))
        out.append((x, y + h, w)); out.sort(); s.sky = out
for name, im, ax, ay, k in items:
    w, h = im.width + PAD, im.height + PAD
    for l, s in enumerate(sheets + [None]):
        if s is None: s = Sheet(); sheets.append(s)
        p = s.fit(w, h)
        if p: s.take(*p, w, h); s.im.paste(im, (p[0] + PAD // 2, p[1] + PAD // 2)); pics[name] = [l, p[0] + PAD // 2, p[1] + PAD // 2, im.width, im.height, round(ax, 1), round(ay, 1), round(1 / k, 4)]; break
if os.path.exists(f"{src}/ui/cup.png"):   # the cup you win stands on the map too
    im = Image.open(f"{src}/ui/cup.png"); q = 184 / max(im.size); im = im.convert("RGBa").resize((round(im.width * q), round(im.height * q)), Image.LANCZOS).convert("RGBA"); s = sheets[-1]; p = s.fit(im.width + PAD, im.height + PAD); s.take(*p, im.width + PAD, im.height + PAD); s.im.paste(im, (p[0] + PAD // 2, p[1] + PAD // 2)); pics["cup"] = [len(sheets) - 1, p[0] + PAD // 2, p[1] + PAD // 2, im.width, im.height, round(im.width / 2, 1), im.height - 6, 1]
for f in glob.glob(dst + "/sheet*.webp"): os.remove(f)
total = 0
for i, s in enumerate(sheets): s.im.save(f"{dst}/sheet{i}.webp", quality=82, alpha_quality=90, method=5); total += os.path.getsize(f"{dst}/sheet{i}.webp")
json.dump(dict(sheets=len(sheets), pics=pics), open(f"{dst}/sheets.json", "w"), separators=(",", ":"))
def small(im, name, h): im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 150 else 0).getbbox()); k = h / max(im.size); im.convert("RGBa").resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert("RGBA").save(f"{dst}/ui/{name}.webp", quality=86, method=5)
for kind in ("stadium", "turnstile", "office", "scout", "academy", "training", "changing", "range", "keeper", "tackle", "hut", "cannon", "tower", "sprinkler", "lobber", "flag"):
    for l in (1, 2, 3):
        im = ui.get(f"{kind}{l}")
        if not im: continue
        im = im.copy()
        if kind == "cannon": b = ui[f"barrel{l}-1"]; z = 0.42 * math.cos(math.radians(40)) * 72; L = json.load(open(f"{src}/out2/list.json")); p, q = L[f"{kind}{l}"], L[f"barrel{l}-1"]; im.alpha_composite(b, (round(p[2] - q[2]), max(0, round(p[3] - q[3] - z)))) if round(p[3] - q[3] - z) >= 0 else im.alpha_composite(b.crop((0, round(-(p[3] - q[3] - z)), b.width, b.height)), (round(p[2] - q[2]), 0))
        a = np.array(im); a[..., 3] = np.where(a[..., 3] > 150, a[..., 3], 0); small(Image.fromarray(a), f"{kind}{l}", 300 if kind == "stadium" else 190)
        if kind in ("stadium", "cannon"):   # the same in a rival's colours, as gl.ts does it
            f = a[..., :3].astype(float) / 255; r, g, b = f[..., 0], f[..., 1], f[..., 2]; m = np.clip((((r - g) / np.maximum(r, 1e-3)) - 0.38) / 0.12, 0, 1); m = (m * m * (3 - 2 * m) * (r >= 0.2))[..., None]; q = f * (1 - m) + np.stack([b, g * 1.7, r * 0.81], -1) * m; a = a.copy(); a[..., :3] = np.clip(q * 255, 0, 255); small(Image.fromarray(a), f"{kind}{l}r", 400 if kind == "stadium" else 190)
if "post2" in ui:
    L = json.load(open(f"{src}/out2/list.json"))
    for l in (1, 2, 3):
        im = Image.new("RGBA", (460, 300)); 
        for i in range(3):
            X, Y = 110 + i * 51 * 1.0, 130 + i * 32.7
            for n, dx, dy in ((f"post{l}", 0, 0), (f"link{l}Y{i % 2}", 25.5, 16.4)):
                if n.startswith("link") and i == 2: continue
                w, h, ax, ay = L[n]; im.alpha_composite(ui[n], (round(X + dx - ax) if X + dx - ax >= 0 else 0, max(0, round(Y + dy - ay))))
        a = np.array(im); a[..., 3] = np.where(a[..., 3] > 150, a[..., 3], 0); small(Image.fromarray(a), f"wall{l}", 180)
for f in glob.glob(f"{src}/men/face-*.png"): im = Image.open(f); a = np.array(im); a[..., 3] = np.where(a[..., 3] > 150, a[..., 3], 0); small(Image.fromarray(a), "man-" + os.path.basename(f)[5:-4], 260)
for b in ("coin0", "star", "gstar", "ball0", "sponge", "horn", "can", "burst0"): im = Image.open(f"{src}/bits/{b}.png"); im.save(f"{dst}/ui/{b}.webp", quality=90)
for f in sorted(glob.glob(f"{src}/ui/*.png")):   # the interface's own objects (ui.py)
    n = os.path.basename(f)[:-4]; h = dict(coach=330, build=250, kit=250, turf=0, card=120, minus=90, plus=130, star3=230, gate=280).get(n, 200)
    if n in ("ink", "normal", "depth", "light", "pinbuild", "pinkit", "pincoach", "plinth", "plinth2", "dugout", "tunnel", "board", "door", "boot", "hat2"): continue
    im = Image.open(f)
    if n in ("card", "minus"): q = np.array(im).astype(float); q[..., 1:3] *= 0.8; im = Image.fromarray(q.astype(np.uint8))   # a red that is red
    if not h: im = im.crop((0, 0, im.width, im.height)).resize((round(im.width * 0.3), round(im.height * 0.3)), Image.LANCZOS); im.save(f"{dst}/ui/o-{n}.webp", quality=90); continue
    k = h / max(im.size); im.convert("RGBa").resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert("RGBA").save(f"{dst}/ui/o-{n}.webp", quality=88, method=5)
print(len(items), "pictures on", len(sheets), "sheets,", round(total / 1e6, 2), "MB")
