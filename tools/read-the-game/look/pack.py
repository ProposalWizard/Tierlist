"""The little men into two pictures: men.webp (light and outline) and cloth.webp (which part is which, half size), and men.json (where each frame is).
python pack.py <frames dir> <stand.png> <goal.png> <out dir>"""
import sys, os, json, glob, numpy as np
from PIL import Image, ImageFilter
src, stand, goal, out = sys.argv[1:5]; os.makedirs(out, exist_ok=True); PXM, K, WIDTH = 92, 50 / 92, 2048; LIFT = {"head": .36, "joy": .30}; aim = lambda n: (.62 + LIFT.get(n.split("_")[0], 0)) * np.cos(np.radians(40)) * PXM
FIVE = np.array([[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255], [0, 0, 0]], np.float32); flat5 = lambda a: np.uint8(FIVE[((a[:, :, None] - FIVE) ** 2).sum(-1).argmin(-1)])      # five plain colours pack four times smaller
names = sorted(os.path.basename(f)[:-4] for f in glob.glob(src + "/*.png") if not f.endswith("_m.png")); cells = []
for n in names:
    a, m = Image.open(f"{src}/{n}.png").convert("RGBA"), Image.open(f"{src}/{n}_m.png").convert("RGB"); W, H = a.size; al = np.asarray(a)[..., 3]; ys, xs = np.nonzero(al > 10); x0, x1, y0, y1 = xs.min() - 3, xs.max() + 4, ys.min() - 3, ys.max() + 4
    ox, oy = (x0 - W / 2) * K, (y0 - (H / 2 + aim(n))) * K; w, h = round((x1 - x0) * K / 2) * 2, round((y1 - y0) * K / 2) * 2; A = np.asarray(a, np.float32) / 255; g = A[..., :3].mean(-1); al = A[..., 3]
    pre = Image.fromarray(np.uint8(np.clip(g * al, 0, 1) * 255)).crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS); ai = Image.fromarray(np.uint8(al * 255)).crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS); p, q = np.asarray(pre, np.float32), np.asarray(ai, np.float32); lum = np.where(q > 6, p / np.maximum(q, 1) * 255, 0)
    # light spreads a little past the outline, so no dark edge shows; the same for the parts
    ok = q > 40; fill = np.where(ok, lum, 0); wt = ok.astype(np.float32)
    for _ in range(4): f2 = np.asarray(Image.fromarray(fill).filter(ImageFilter.BoxBlur(1))) if False else sum(np.roll(np.roll(fill, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); w2 = sum(np.roll(np.roll(wt, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); new = np.where(wt > 0, fill, f2 / np.maximum(w2, 1)); wt = (w2 > 0).astype(np.float32); fill = new
    M = np.asarray(m.crop((x0, y0, x1, y1)), np.float32); mok = (np.asarray(Image.fromarray(np.uint8(al * 255)).crop((x0, y0, x1, y1))) > 200)[..., None].astype(np.float32); M = M * mok
    for _ in range(5): s2 = sum(np.roll(np.roll(M * mok, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); w2 = sum(np.roll(np.roll(mok, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); M = np.where(mok > 0, M, s2 / np.maximum(w2, 1)); mok = (w2 > 0).astype(np.float32)
    part = Image.fromarray(np.uint8(np.clip(M, 0, 255))).resize((w // 2, h // 2), Image.BOX); cells.append((n, w, h, ox, oy, np.uint8(np.clip(fill, 0, 255)), np.uint8(q), flat5(np.asarray(part, np.float32))))
cells.sort(key=lambda c: -c[2]); x = y = row = 0; place = {}
for c in cells:
    w, h = c[1] + 2, c[2] + 2
    if x + w > WIDTH: x, y, row = 0, y + row, 0
    place[c[0]] = (x, y); x += w; row = max(row, h)
Ht = -(-(y + row) // 64) * 64; L = np.zeros((Ht, WIDTH, 4), np.uint8); C = np.zeros((Ht // 2, WIDTH // 2, 3), np.uint8); info = {}
for n, w, h, ox, oy, g, q, part in cells:
    x, y = place[n]; L[y:y + h, x:x + w, :3] = g[..., None]; L[y:y + h, x:x + w, 3] = q; C[y // 2:y // 2 + h // 2, x // 2:x // 2 + w // 2] = part; mv, t, i = n.split("_"); info.setdefault(mv, {}).setdefault(int(t), {})[int(i)] = [x, y, w, h, round(ox, 1), round(oy, 1)]
Image.fromarray(L).save(out + "/men.webp", quality=58, alpha_quality=55, method=6); Image.fromarray(C).save(out + "/cloth.webp", lossless=True, method=6)
json.dump(dict(w=WIDTH, h=Ht, ppm=50, moves={m: [[v[t][i] for i in sorted(v[t])] for t in sorted(v)] for m, v in info.items()}), open(out + "/men.json", "w"), separators=(",", ":"))
if os.path.exists(stand):
    a = np.asarray(Image.open(stand).convert("RGB"), np.float32) / 255; H, W = a.shape[:2]; y = np.linspace(0, 1, H)[:, None, None]; b = a * (.30 + .85 * np.clip(y / .72, 0, 1) ** 1.3); Image.fromarray(np.uint8(np.clip(b, 0, 1) * 255)).save(out + "/stand.webp", quality=74, method=6)
if os.path.exists(goal): Image.open(goal).convert("RGBA").save(out + "/goal.webp", quality=88, alpha_quality=95, method=6)
print({f: os.path.getsize(out + "/" + f) // 1024 for f in os.listdir(out) if "." in f}, L.shape, len(names))
