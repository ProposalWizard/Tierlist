"""
THE WOMAN'S SHAPE — MakeHuman's own female body as one more build shape of the human (WOMEN_REBUILD.md, 3 Dec 2026).

Harry on the women: "that is not a WOMAN". MakeHuman (CC0) has real female targets: the female macro (a
narrower jaw and face, a smaller head and hands, narrower shoulders, a waist and hips) plus the breast macro.
This works out, exactly as build_human.py works out each of its SHAPES, how far every body vertex and every
joint moves from the game's man (BASE + BASE_EXTRA, with the fit) to a woman of the same age, and saves it:

    python3 tools/human3d/female_shape.py <mpfb2 data dir> <out.npz>

out.npz holds:
  dV      (13380, 3) the body's move, metres, in the one body's rest pose (the same space as human.glb's Shapes)
  dJ      the joints' move (json string), as each SHAPES entry has
  h       her height before the game's height sliders (the man is `hm`)
  VB, VF  the man's and the woman's body (13380, 3), and their joints PB / PF (json): the toon women
          (tools/women3d/build_women.mjs --mh=<out.npz>) borrow her proportions from these
  T       the body's triangles; BONE (13380) each vertex's strongest bone (by name index, BONES)

Then `node tools/human3d/add_female_shape.mjs <out.npz.json> <human.glb in> <out.glb>` adds it to human.glb
as the shape "female" (HumanSpec.female).
"""
import json, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "build_human.py")
src = open(W).read()
src = src[:src.index("print(\"base …\")")]
mpfb, out = sys.argv[1], sys.argv[2]
sys.argv = ["build_human.py", mpfb, "-"]
g = {"__file__": W, "__name__": "female"}
exec(compile(src, W, "exec"), g)

BASE, BASE_EXTRA, build_pose, vrange, BONE_W = g["BASE"], g["BASE_EXTRA"], g["build_pose"], g["vrange"], g["BONE_W"]
FACES, FGROUP = g["FACES"], g["FGROUP"]


def grounded(m, e):
    Vs, Ps, _ = build_pose(m, e)
    BODY = vrange("body")
    gy = Vs[BODY, 1].min()
    Vs = Vs.copy(); Vs[:, 1] -= gy
    Ps = {k: v - np.array([0, gy, 0]) for k, v in Ps.items()}
    return Vs, Ps, Vs[BODY, 1].max()


print("man …")
VB, PB, hm = grounded(BASE, BASE_EXTRA)
# HER: the same age and heritage mix; a woman's muscle and weight (MakeHuman's average woman, a little fit);
# none of the man's extras (his V-shaped torso, thick neck, wide chin and cheekbones); MakeHuman's breast macro.
F = json.loads(json.dumps(BASE))
F.update({"gender": 0.0, "muscle": 0.55, "weight": 0.45})
FE = {"breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness": 0.35,
      "stomach/stomach-tone-incr": 0.2,
      "cheek/l-cheek-volume-incr": 0.1, "cheek/r-cheek-volume-incr": 0.1}
print("woman …")
VF, PF, hf = grounded(F, FE)
dV = VF - VB
dJ = {k: (PF[k] - PB[k]) for k in PB}
print(f"man {hm:.3f} m, woman {hf:.3f} m, most a vertex moves {np.abs(dV[:13380]).max() * 100:.1f} cm")
for k in ("LeftArm", "LeftShoulder", "Hips", "LeftUpLeg", "neck", "Head", "LeftHand"):
    print(f"  {k}: man {np.round(PB[k], 3)}  woman {np.round(PF[k], 3)}")


# ── HER MEASUREMENTS against his, for the toon women (tools/women3d/build_women.mjs reads tools/women3d/mh_measures.json) ──
# Each body: MakeHuman's woman of that age and weight against the game's man. The torso as width / front depth / back depth
# ratios at each height between the hips joint and the neck joint (t 0 … 1, below the hips negative), and the limbs' girth,
# the hands, the neck and the head as ratios. All are hers over his, in metres (not scaled to her height).
VB0 = VB[:13380]
DOM = np.array([lst[0][0] if lst else "" for lst in BONE_W[:13380]])
BODYV = np.zeros(13380, bool); BODYV[vrange("body")[vrange("body") < 13380]] = True
TORSO = {"Hips", "Spine02", "Spine01", "Spine", "LeftShoulder", "RightShoulder"}


def profile(V, P):
    hy, ny = P["Hips"][1], P["neck"][1]
    sel = BODYV & np.isin(DOM, list(TORSO))
    X, Y, Z = V[sel, 0], V[sel, 1], V[sel, 2]
    t = (Y - hy) / (ny - hy)
    zc = np.interp(t, [0, 1], [P["Hips"][2], P["neck"][2]])
    out = []
    for tb in np.arange(-0.3, 1.051, 0.05):
        m = np.abs(t - tb) < 0.035
        if m.sum() < 8:
            out.append(None); continue
        out.append([float(np.percentile(np.abs(X[m]), 97)), float(np.percentile(Z[m] - zc[m], 97)), float(np.percentile(zc[m] - Z[m], 97))])
    return out


def girth(V, P, bone, child):
    a, b = P[bone], P[child]
    d = (b - a) / np.linalg.norm(b - a)
    sel = BODYV & (DOM == bone)
    r = V[sel] - a
    along = r @ d
    perp = r - along[:, None] * d
    return float(np.median(np.linalg.norm(perp, axis=1))), float(np.linalg.norm(b - a))


def head_box(V):
    sel = BODYV & (DOM == "Head")
    H = V[sel]
    return [float(H[:, 0].max() - H[:, 0].min()), float(H[:, 1].max() - H[:, 1].min()), float(H[:, 2].max() - H[:, 2].min())]


def jaw_width(V, P):
    # the face's width a little above the chin (the jaw), and at the cheekbones (eye height)
    sel = BODYV & (DOM == "Head") & (V[:, 2] > P["Head"][2])
    H = V[sel]
    ey = (P["eyeL"][1] + P["eyeR"][1]) / 2
    def w_at(y):
        m = np.abs(H[:, 1] - y) < 0.006
        return float(np.abs(H[m, 0]).max()) if m.any() else 0.0
    return w_at(P["jaw"][1] - 0.01), w_at(ey - 0.02)


def measures(VF, PF):
    VF = VF[:13380]
    VB = VB0
    pm, pf = profile(VB, PB), profile(VF, PF)
    tor = [[round(float(tb), 2)] + [round(f / m, 4) for f, m in zip(a, b)] for tb, a, b in zip(np.arange(-0.3, 1.051, 0.05), pf, pm) if a and b]
    g = {}
    for S in ("Left",):
        for bone, child, nm in ((f"{S}Arm", f"{S}ForeArm", "upperArm"), (f"{S}ForeArm", f"{S}Hand", "foreArm"), (f"{S}UpLeg", f"{S}Leg", "thigh"), (f"{S}Leg", f"{S}Foot", "shin"), ("neck", "Head", "neck")):
            rf, lf = girth(VF, PF, bone, child); rm, lm = girth(VB, PB, bone, child)
            g[nm] = {"girth": round(rf / rm, 4), "length": round(lf / lm, 4)}
    hand = lambda P: np.linalg.norm(P["LeftHandMiddle3"] - P["LeftHand"]) if "LeftHandMiddle3" in P else 0
    hb_f, hb_m = head_box(VF), head_box(VB)
    jf, jm = jaw_width(VF, PF), jaw_width(VB, PB)
    return {
        "height": round(float(VF[BODYV, 1].max() / VB0[BODYV, 1].max()), 4),
        "hipsY": round(float(PF["Hips"][1] / PB["Hips"][1]), 4),
        "shoulderX": round(float(PF["LeftArm"][0] / PB["LeftArm"][0]), 4),
        "torso": tor, "limbs": g,
        "hand": round(float(hand(PF) / hand(PB)), 4) if hand(PB) else None,
        "head": [round(f / m, 4) for f, m in zip(hb_f, hb_m)],
        "jaw": round(jf[0] / jm[0], 4) if jm[0] else None, "cheek": round(jf[1] / jm[1], 4) if jm[1] else None,
    }


VARIANTS = {
    "w1": ({"age": 0.5, "muscle": 0.55, "weight": 0.45}, FE),
    "w2": ({"age": 0.75, "muscle": 0.45, "weight": 0.68}, {**FE, "breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness": 0.45}),
    "w3": ({"age": 0.21, "muscle": 0.5, "weight": 0.42}, {"stomach/stomach-tone-incr": 0.2}),
}
MEAS = {}
for k, (mch, ext) in VARIANTS.items():
    M = json.loads(json.dumps(F)); M.update(mch)
    Vk, Pk, hk = grounded(M, ext)
    MEAS[k] = measures(Vk, Pk)
    print(k, json.dumps({a: b for a, b in MEAS[k].items() if a != "torso"}))
mout = os.environ.get("MH_MEASURES", os.path.join(HERE, "..", "women3d", "mh_measures.json"))
json.dump(MEAS, open(mout, "w"), indent=1)
print("wrote", mout)

BONES = sorted({b for lst in BONE_W for b, _ in lst})
BONE = np.array([BONES.index(lst[0][0]) if lst else -1 for lst in BONE_W[:13380]], dtype=np.int32)
T = np.array([(f[0], f[k], f[k + 1]) for f, gr in zip(FACES, FGROUP) if gr == "body" for k in range(1, len(f) - 1)], dtype=np.int32)
np.savez_compressed(out, dV=dV[:13380].astype(np.float32), VB=VB[:13380].astype(np.float32), VF=VF[:13380].astype(np.float32), T=T, BONE=BONE,
                    meta=json.dumps({"h": float(hf), "hm": float(hm), "BONES": BONES,
                                     "dJ": {k: [round(float(x), 5) for x in v] for k, v in dJ.items()},
                                     "PB": {k: [round(float(x), 5) for x in v] for k, v in PB.items()},
                                     "PF": {k: [round(float(x), 5) for x in v] for k, v in PF.items()}}))
# the same, readable by node (add_female_shape.mjs, build_women.mjs)
json.dump({"h": float(hf), "hm": float(hm), "BONES": BONES, "dJ": {k: [round(float(x), 5) for x in v] for k, v in dJ.items()},
           "PB": {k: [round(float(x), 5) for x in v] for k, v in PB.items()}, "PF": {k: [round(float(x), 5) for x in v] for k, v in PF.items()},
           "dV": [round(float(x), 5) for x in dV[:13380].reshape(-1)], "VB": [round(float(x), 5) for x in VB[:13380].reshape(-1)],
           "T": T.reshape(-1).tolist(), "BONE": BONE.tolist()}, open(out + ".json", "w"))
print("wrote", out, out + ".json")
