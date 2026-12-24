"""
tools/gaffers/sculpt.py: the Gaffers footballers, sculpted in code (Leo, 24 Dec 2026).

Every figure is ours, made from distance fields (smooth clay-like blends of
balls, cones and slabs), turned into a mesh and hung on the same 24 joints our
motion-capture clips use, with bobblehead proportions. No model, picture or
shape is taken from any game.

  python3 tools/gaffers/sculpt.py [name ...]      -> /tmp/gaff/raw/<name>.npz
  node tools/gaffers/pack.mjs                     -> public/gaffers/figures.bin + .json

Needs numpy, scikit-image. See README.md.
"""
import json, struct, sys, os, math
import numpy as np
from skimage import measure

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
OUT = os.environ.get("GAFF_OUT", "/tmp/gaff/raw")

# ── skeleton (rest turns from the clips' own file; our own bone lengths) ──
def rest():
    b = open(os.path.join(ROOT, "public/star/anims3d/mocap.glb"), "rb").read()
    n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); ns = j["nodes"]; par = {}
    for i, x in enumerate(ns):
        for c in x.get("children", []): par[c] = i
    return {x["name"]: dict(parent=ns[par[i]]["name"] if i in par else None, t=np.array(x.get("translation", [0, 0, 0]), float), r=np.array(x.get("rotation", [0, 0, 0, 1]), float)) for i, x in enumerate(ns)}
REST = rest()
JOINTS = ["Hips", "Spine02", "Spine01", "Spine", "neck", "Head", "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand", "RightShoulder", "RightArm", "RightForeArm", "RightHand",
          "LeftUpLeg", "LeftLeg", "LeftFoot", "LeftToeBase", "RightUpLeg", "RightLeg", "RightFoot", "RightToeBase"]
def qmat(q):
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

def skeleton(p):
    """Joint local offsets (metres) and world rest, for one build. p scales: leg, arm, spine, hip, shoulder, all."""
    a = p.get("all", 1.0)
    L = dict(up=.185 * p.get("leg", 1), leg=.20 * p.get("leg", 1), foot=.11, spine=.082 * p.get("spine", 1), neck=.05, head=.02,
             sh=.10 * p.get("shoulder", 1), arm=.165 * p.get("arm", 1), fore=.155 * p.get("arm", 1), hip=.098 * p.get("hip", 1))
    want = {"LeftLeg": L["up"], "RightLeg": L["up"], "LeftFoot": L["leg"], "RightFoot": L["leg"], "LeftToeBase": L["foot"], "RightToeBase": L["foot"],
            "Spine02": L["spine"] * .8, "Spine01": L["spine"], "Spine": L["spine"], "neck": L["spine"] * 1.05 + L["neck"], "Head": L["head"],
            "LeftArm": L["sh"], "RightArm": L["sh"], "LeftForeArm": L["arm"], "RightForeArm": L["arm"], "LeftHand": L["fore"], "RightHand": L["fore"]}
    loc, W = {}, {}
    ankle = .085
    for n in JOINTS:
        r = REST[n]; t = r["t"] * .01
        if n in want: t = t / np.linalg.norm(t) * want[n]
        elif n.endswith("UpLeg"): t = np.array([math.copysign(L["hip"], t[0]), -.055, 0])
        elif n.endswith("Shoulder"): t = np.array([math.copysign(.035 * p.get("shoulder", 1), t[0]), L["spine"] * .75, 0])
        elif n == "Hips": t = np.array([0, 0, 0.])
        loc[n] = t * a
        pr = r["parent"] if n != "Hips" else None
        R = qmat(r["r"])
        W[n] = (R, loc[n]) if pr is None else (W[pr][0] @ R, W[pr][0] @ loc[n] + W[pr][1])
    # Stand him on the floor: raise the hips so the ankles sit just above it.
    low = min(W["LeftFoot"][1][1], W["RightFoot"][1][1]); lift = ankle * a - low
    loc["Hips"] = np.array([0, lift, 0])
    W = {n: (R, t + np.array([0, lift, 0])) for n, (R, t) in W.items()}
    return loc, W

# ── distance fields ──
def ball(c, r):
    c = np.asarray(c, float); r = np.ones(3) * r if np.isscalar(r) else np.asarray(r, float)
    def f(P):
        q = (P - c) / r; k0 = np.linalg.norm(q, axis=1); k1 = np.linalg.norm(q / r, axis=1)
        return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
    return f
def cone(a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float); ba = b - a; L2 = ba @ ba
    def f(P):
        h = np.clip(((P - a) @ ba) / L2, 0, 1); return np.linalg.norm(P - a - h[:, None] * ba, axis=1) - (ra + (rb - ra) * h)
    return f
def slab(c, h, r=.01, R=None):
    c, h = np.asarray(c, float), np.asarray(h, float); R = np.eye(3) if R is None else R
    def f(P):
        q = np.abs((P - c) @ R) - (h - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def ring(c, R, r, ax=(0, 1, 0), sq=(1, 1)):
    c = np.asarray(c, float); ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax)
    u = np.cross(ax, [0, 0, 1.]) if abs(ax[2]) < .9 else np.cross(ax, [0, 1., 0]); u /= np.linalg.norm(u); v = np.cross(ax, u)
    def f(P):
        d = P - c; h = d @ ax; rad = np.sqrt(((d @ u) / sq[0]) ** 2 + ((d @ v) / sq[1]) ** 2) - R; return np.sqrt(rad ** 2 + h ** 2) - r
    return f
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def join(k, *fs):
    def f(P):
        d = fs[0](P)
        for g in fs[1:]: d = smin(d, g(P), k)
        return d
    return f
def cut(f, *gs, k=0.0):
    def h(P):
        d = f(P)
        for g in gs: d = -smin(-d, g(P), k)
        return d
    return h
def both(f, g): return lambda P: np.maximum(f(P), g(P))
def half(n, d):  # keep the side where n.P <= d
    n = np.asarray(n, float); n = n / np.linalg.norm(n); return lambda P: P @ n - d
def shift(f, r): return lambda P: f(P) - r

# Colour kinds: 0 as painted, 1 the team's shirt colour, 2 its second colour, 3 skin (kept apart for a softer light).
FIX, KIT, TRIM, SKIN = 0, 1, 2, 3
def rgb(h): h = h.lstrip("#"); return [int(h[i:i + 2], 16) for i in (0, 2, 4)]

class Fig:
    def __init__(s, name, **p):
        s.name, s.p = name, p; s.loc, s.W = skeleton(p); s.parts = []
        s.a = p.get("all", 1.0)
    def at(s, j): return s.W[j][1]
    def add(s, f, col, kind=FIX, bones=None, vox=.014, keep=1.0, gloss=0.35):
        s.parts.append(dict(f=f, col=rgb(col), kind=kind, bones=bones, vox=vox * max(.8, s.a), keep=keep, gloss=gloss)); return s

BONESEG = {"Hips": "Spine02", "Spine02": "Spine01", "Spine01": "Spine", "Spine": "neck", "neck": "Head", "LeftShoulder": "LeftArm", "LeftArm": "LeftForeArm", "LeftForeArm": "LeftHand",
           "RightShoulder": "RightArm", "RightArm": "RightForeArm", "RightForeArm": "RightHand", "LeftUpLeg": "LeftLeg", "LeftLeg": "LeftFoot", "LeftFoot": "LeftToeBase", "RightUpLeg": "RightLeg", "RightLeg": "RightFoot", "RightFoot": "RightToeBase"}
def weights(fig, P, bones):
    if len(bones) == 1:
        return np.repeat([[JOINTS.index(bones[0]), 0, 0, 0]], len(P), 0), np.repeat([[1., 0, 0, 0]], len(P), 0)
    D = np.zeros((len(P), len(bones)))
    for k, b in enumerate(bones):
        a = fig.at(b); e = fig.at(BONESEG[b]) if b in BONESEG else a + fig.W[b][0] @ np.array([0, .06, 0])
        ba = e - a; h = np.clip(((P - a) @ ba) / max(ba @ ba, 1e-9), 0, 1); D[:, k] = np.linalg.norm(P - a - h[:, None] * ba, axis=1)
    w = 1 / (D + .012) ** 5; o = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, o, 1); w /= w.sum(1, keepdims=True)
    I = np.array([JOINTS.index(b) for b in bones])[o]
    if o.shape[1] < 4: q = 4 - o.shape[1]; w = np.hstack([w, np.zeros((len(P), q))]); I = np.hstack([I, np.zeros((len(P), q), int)])
    return I, w

def mesh(fig):
    lo, hi = np.array([-1.5, -.1, -1.2]) * fig.a, np.array([1.5, 2.6, 1.2]) * fig.a
    V, N, C, K, J, WW, F, KEEP, G = [], [], [], [], [], [], [], [], []; base = 0; allf = [q["f"] for q in fig.parts]
    for q in fig.parts:
        f = q["f"]
        # Find where it is on a coarse grid, then mesh finely just there.
        s = .07 * fig.a; ax = [np.arange(lo[i], hi[i], s) for i in range(3)]; M = np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)
        d = f(M); inn = M[d < s * 1.1]
        if not len(inn): print("  empty part in", fig.name); continue
        a, b = inn.min(0) - s * 1.2, inn.max(0) + s * 1.2; v = q["vox"]; ax = [np.arange(a[i], b[i] + v, v) for i in range(3)]
        grid = np.stack(np.meshgrid(*ax, indexing="ij"), -1); val = f(grid.reshape(-1, 3)).reshape(grid.shape[:3])
        if val.min() > 0 or val.max() < 0: print("  no surface", fig.name); continue
        vs, fs, _, _ = measure.marching_cubes(val, 0.0); P = vs * v + a
        e = 1e-3; n = np.stack([f(P + np.eye(3)[i] * e) - f(P - np.eye(3)[i] * e) for i in range(3)], 1)
        P = P - n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9) * f(P)[:, None] * .9
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        # Winding: outwards.
        t = P[fs]; fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); flip = (fn * n[fs[:, 0]]).sum(1).sum() < 0
        if flip: fs = fs[:, ::-1]
        # Soft shade in the folds: how open is the space in front of this point.
        ao = np.ones(len(P))
        for h, w in ((.03, .55), (.075, .6), (.16, .5)):
            Q = P + n * h * fig.a; dm = np.full(len(P), 9.)
            for g in allf: dm = np.minimum(dm, g(Q))
            ao *= 1 - w * np.clip(1 - dm / (h * fig.a), 0, 1)
        I, w = weights(fig, P, q["bones"] or JOINTS)
        V.append(P); N.append(n); C.append(np.hstack([np.repeat([q["col"]], len(P), 0), (np.clip(ao, .12, 1) * 255)[:, None]])); K.append(np.repeat([[q["kind"], int(q["gloss"] * 255)]], len(P), 0)); J.append(I); WW.append(w)
        F.append(fs + base); KEEP.append((len(fs), q["keep"])); base += len(P)
    return dict(V=np.concatenate(V).astype("f4"), N=np.concatenate(N).astype("f4"), C=np.concatenate(C).astype("u1"), K=np.concatenate(K).astype("u1"), J=np.concatenate(J).astype("u1"), W=np.concatenate(WW).astype("f4"),
                F=np.concatenate(F).astype("u4"), P=np.array([k[0] for k in KEEP], "u4"), Q=np.array([k[1] for k in KEEP], "f4"))

def save(fig):
    os.makedirs(OUT, exist_ok=True); m = mesh(fig)
    for k in m: m[k].tofile(os.path.join(OUT, f"{fig.name}.{k}"))
    top = float(m["V"][:, 1].max())
    json.dump(dict(name=fig.name, joints=[dict(n=j, p=JOINTS.index(REST[j]["parent"]) if j != "Hips" else -1, t=[round(float(x), 5) for x in fig.loc[j]], r=[round(float(x), 6) for x in REST[j]["r"]]) for j in JOINTS], height=round(top, 3), stripe=getattr(fig, "stripe", None), hips=round(float(fig.loc["Hips"][1]), 4), verts=len(m["V"])), open(os.path.join(OUT, f"{fig.name}.json"), "w"))
    print(f"{fig.name}: {len(m['V'])} verts raw, {top:.2f} m tall")

if __name__ == "__main__":
    from figures import FIGURES
    import multiprocessing as mp
    want = sys.argv[1:] or list(FIGURES)
    def one(n): save(FIGURES[n]())
    with mp.get_context("fork").Pool(4) as p: p.map(one, want, chunksize=1)
