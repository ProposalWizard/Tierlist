"""v2.1: find faces whose head is cut flat (by the source photo's edge or the crop box), fade the flat edge out,
shrink the face so the head is ~62% of the circle and centre it, then check no pixel touches the box edge.
Run from .recordings/v44: python3 fix_cutoff.py era_spec.json   (backs up faces/era/out to faces/era/out_v2)"""
import json, os, sys, shutil, numpy as np
from PIL import Image
S = json.load(open(sys.argv[1])); OUT = "faces/era/out/"; BK = "faces/era/out_v2/"
if not os.path.isdir(BK): shutil.copytree(OUT, BK)
def flat_edges(A):
    a = A > 128; z = A < 20; n = A.shape[0]; E = []
    g = 4                                                                     # resized cut-outs: the step spans a few px
    r = (a[:, :-g] & z[:, g:]).sum(0); l = (z[:, :-g] & a[:, g:]).sum(0); t = (z[:-g, :] & a[g:, :]).sum(1)
    for x in np.where(r > 0.15 * n)[0]: E.append(("R", x + g))
    for x in np.where(l > 0.15 * n)[0]: E.append(("L", x))
    for y in np.where(t > 0.10 * n)[0]: E.append(("T", y))
    m = 3
    if (A[:m] > 20).any(): E.append(("T", 0))
    if (A[:, :m] > 20).any(): E.append(("L", 0))
    if (A[:, -m:] > 20).any(): E.append(("R", n - 1))
    return E
def touches(A, m=2): return bool((A[:m] > 8).any() or (A[-m:] > 8).any() or (A[:, :m] > 8).any() or (A[:, -m:] > 8).any())
fixed = []
for r in S:
    p = OUT + r["name"] + ".png"
    if not os.path.exists(p): continue
    im = Image.open(BK + r["name"] + ".png").convert("RGBA"); n = im.size[0]
    A = np.array(im)[..., 3].astype(float); E = flat_edges(A)
    if not E and not touches(A): continue
    F = 64; yy, xx = np.mgrid[0:n, 0:n]; w = np.ones((n, n))
    for side, v in E:
        if side == "R": w = np.minimum(w, np.clip((v - xx) / F, 0, 1))
        if side == "L": w = np.minimum(w, np.clip((xx - v) / F, 0, 1))
        if side == "T": w = np.minimum(w, np.clip((yy - v) / F, 0, 1))
    w = np.minimum(w, np.clip((n * 0.98 - yy) / (n * 0.22), 0, 1))          # shoulders fade out at the bottom
    arr = np.array(im); arr[..., 3] = (A * w).astype(np.uint8); im = Image.fromarray(arr)
    k = 0.62 / 0.75; s = int(n * k); sm = im.resize((s, s), Image.LANCZOS)
    can = Image.new("RGBA", (n, n), (0, 0, 0, 0)); can.alpha_composite(sm, ((n - s) // 2, (n - s) // 2))
    can.save(p); fixed.append((r["name"], sorted({e[0] for e in E})))
bad = [r["name"] for r in S if os.path.exists(OUT + r["name"] + ".png") and touches(np.array(Image.open(OUT + r["name"] + ".png"))[..., 3])]
print("fixed", len(fixed), fixed); print("still touching box edge:", bad)
