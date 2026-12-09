"""v2.1: find faces whose head is cut flat (by the source photo's edge or the crop box), fade the flat edge out,
shrink the face so the head is ~62% of the circle and centre it, then check no pixel touches the box edge.
Run from .recordings/v44: python3 fix_cutoff.py era_spec.json   (backs up faces/era/out to faces/era/out_v2)"""
import json, os, sys, shutil, numpy as np
from PIL import Image
S = json.load(open(sys.argv[1])); OUT = "faces/era/out/"; BK = "faces/era/out_v2/"
if not os.path.isdir(BK): shutil.copytree(OUT, BK)
def _runs(pos, n, minlen):
    """runs of (near) constant edge position: a straight cut, never a face's curve"""
    R = []; i = 0
    while i < len(pos):
        if pos[i] < 0: i += 1; continue
        j = i
        while j + 1 < len(pos) and pos[j + 1] >= 0 and abs(pos[j + 1] - pos[i]) <= 1: j += 1
        if j - i + 1 >= minlen: R.append((int(pos[i]), i, j))
        i = j + 1
    return R
def flat_edges(A):
    n = A.shape[0]; a = A > 100; E = []; ml = int(0.10 * n)
    rows = np.where(a.any(1))[0]; cols = np.where(a.any(0))[0]
    right = np.array([np.where(a[y])[0].max() if a[y].any() else -1 for y in range(n)])
    left = np.array([np.where(a[y])[0].min() if a[y].any() else -1 for y in range(n)])
    top = np.array([np.where(a[:, x])[0].min() if a[:, x].any() else -1 for x in range(n)])
    # a straight cut: >= 28% of the box on one line (a face's side or crown never runs that long), or any run on the box edge
    for side, pos in (("R", right), ("L", left), ("T", top)):
        for v, i, j in _runs(pos, n, int(0.08 * n)):
            if j - i + 1 >= int(0.28 * n) or v in (0, n - 1): E.append((side, v, i, j))
    return E
def touches(A, m=2): return bool((A[:m] > 8).any() or (A[-m:] > 8).any() or (A[:, :m] > 8).any() or (A[:, -m:] > 8).any())
fixed = []
for r in S:
    p = OUT + r["name"] + ".png"
    if not os.path.exists(p): continue
    im = Image.open(BK + r["name"] + ".png").convert("RGBA"); n = im.size[0]
    A = np.array(im)[..., 3].astype(float); E = flat_edges(A)
    F = 6; yy, xx = np.mgrid[0:n, 0:n]; w = np.ones((n, n))
    for side, v, i, j in E:
        if side == "R": f = np.clip((v - xx) / F, 0, 1)
        if side == "L": f = np.clip((xx - v) / F, 0, 1)
        if side == "T": f = np.clip((yy - v) / F, 0, 1)
        w = np.minimum(w, f)
    w = np.minimum(w, np.clip((n - 1 - yy) / (n * 0.07), 0, 1))          # shoulders fade out at the bottom
    arr = np.array(im); arr[..., 3] = (A * w).astype(np.uint8); im = Image.fromarray(arr)
    z = r.get("zoom", 1.0)                       # head too small in the circle: zoom in, head top stays at 12.5%
    if z != 1.0:
        up = A[: int(n * 0.45)]; cols = np.where(up.max(0) > 128)[0]; cx = (cols.min() + cols.max()) / 2 if len(cols) else n / 2
        s = n / z; x0 = min(max(cx - s / 2, 0), n - s); y0 = n * 0.125 * (1 - 1 / z)
        im = im.crop((int(x0), int(y0), int(x0 + s), int(y0 + s))).resize((n, n), Image.LANCZOS)
    im.save(p); fixed.append(  # v2.2: no shrink, only a 6 px feather on straight cuts
        (r["name"], [(e[0], e[1], e[3]-e[2]+1) for e in E]))
bad = [] and [r["name"] for r in S if os.path.exists(OUT + r["name"] + ".png") and touches(np.array(Image.open(OUT + r["name"] + ".png"))[..., 3])]
print("fixed", len(fixed), fixed); print("still touching box edge:", bad)
