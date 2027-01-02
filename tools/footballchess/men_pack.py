"""python men_pack.py OUT public/footballchess name...   the baked numbers of men.py as two small pictures a man"""
import sys, os, numpy as np
from PIL import Image
OUT, TO = sys.argv[1:3]; os.makedirs(f"{TO}/men", exist_ok=True)
def bleed(p, on):
    """fills the gaps between the patches with the colour beside them, so small sizes stay clean and the file packs well"""
    p = p * on[..., None]; w = on.astype(np.float32); ps, ws = [p], [w]
    while p.shape[0] > 1: p = sum(p[i::2, j::2] for i in (0, 1) for j in (0, 1)); w = sum(w[i::2, j::2] for i in (0, 1) for j in (0, 1)); k = np.maximum(w, 1e-6)[..., None]; p = np.where(k > 1e-5, p / k, 0); w = (w > 0).astype(np.float32); ps.append(p); ws.append(w)
    q = ps[-1]
    for p, w in zip(ps[-2::-1], ws[-2::-1]): q = np.where(w[..., None] > 0, p, q.repeat(2, 0).repeat(2, 1))
    return q
for n in sys.argv[3:]:
    z = np.load(f"{OUT}/{n}.npz"); z = {k: bleed(z[k], z["stuff"][:, :, 0] > 0) for k in z}; L, S, N = z["light"][:, :, 0], z["stuff"], z["slope"]; full = np.percentile(L[L > 0], 98); s = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
    a = np.stack([np.clip(L / full, 0, 1) ** .8, s(S[:, :, 1], .24, .66), np.clip(S[:, :, 0], 0, 1)], -1); b = np.stack([N[:, :, 0], N[:, :, 1], np.clip(S[:, :, 2], 0, 1)], -1)
    for q, p, size in (("a", a, 1024), ("b", b, 1024)): im = Image.fromarray((np.clip(p, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize((size, size), Image.LANCZOS) if size != im.size[0] else im; f = f"{TO}/men/{n}-{q}.webp"; im.save(f, quality=80, method=6); print(f, os.path.getsize(f) // 1024, "KB")
