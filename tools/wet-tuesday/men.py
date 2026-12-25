"""One light footballer for the raid: our own Blender man cut to about 4,400 triangles, plus the moves he needs.
python men.py <mocap-plain.glb>   ->  public/wet-tuesday/men.bin + men.json
mocap-plain.glb is public/star/anims3d/mocap-ual.glb unpacked (README). Every bone rests unturned, so a move is just turns."""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../.."); sys.path.insert(0, REPO + "/tools/read-the-game/look")
import numpy as np, bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from glb import Glb
OUT = REPO + "/public/wet-tuesday/"
BONES = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head", "clavicle_l", "upperarm_l", "lowerarm_l", "hand_l", "clavicle_r", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "ball_l", "thigh_r", "calf_r", "foot_r", "ball_r"]
bpy.ops.wm.open_mainfile(filepath=REPO + "/tools/blender-footballer/footballer.blend"); D = bpy.data; arm = D.objects["Rig"]
for b in arm.pose.bones:
    for c in list(b.constraints): b.constraints.remove(c)
arm.animation_data_clear(); arm.data.pose_position = "REST"; bpy.context.view_layer.update()
par = {}
for b in arm.data.bones:
    p = b
    while p and p.name not in BONES: p = p.parent
    par[b.name] = BONES.index(p.name) if p else 0
# part: triangles kept, kind (0 skin 1 shirt 2 shorts 3 socks 4 boots 5 hair 6 arm 7 hand 8 ponytail 9 eyes and brows)
PARTS = {"SuperHero_Male": (3000, 0), "Shirt": (1100, 1), "Shorts": (460, 2), "Socks": (260, 3), "Boots": (360, 4), "Hair_SimpleParted": (380, 5), "Eyes": (60, 9), "Eyebrows": (60, 9)}
V, N, K, J, W, I = [], [], [], [], [], []
ex = abs(arm.data.bones["upperarm_l"].head_local.x); wx = abs(arm.data.bones["hand_l"].head_local.x)
def add(me, M, names, kind):
    base = len(V); me.calc_loop_triangles()
    for v in me.vertices:
        co = M @ v.co; no = (M.to_3x3() @ v.normal).normalized(); V.append((co.x, co.z, -co.y)); N.append((no.x, no.z, -no.y)); w = {}
        for g in v.groups:
            n = names.get(g.group)
            if n in par and g.weight > .01: w[par[n]] = w.get(par[n], 0) + g.weight
        top = sorted(w.items(), key=lambda q: -q[1])[:4] or [(BONES.index("Head"), 1.)]; s = sum(q[1] for q in top); top += [(0, 0)] * (4 - len(top)); J.append([q[0] for q in top]); W.append([q[1] / s for q in top])
        K.append(kind if kind else (7 if abs(co.x) > wx - .012 and co.z > 1 else 6 if abs(co.x) > ex + .02 and co.z > 1 else 0))
    I.extend([base + i for i in t.vertices] for t in me.loop_triangles)
for name, (tris, kind) in PARTS.items():
    o = D.objects[name]
    for m in list(o.modifiers):
        if m.type != "MASK" or kind == 0: o.modifiers.remove(m)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new(name + "_low", me); bpy.context.scene.collection.objects.link(q)
    for g in o.vertex_groups: q.vertex_groups.new(name=g.name) if g.name not in q.vertex_groups else None
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    d = q.modifiers.new("d", "DECIMATE"); d.ratio = min(1, tris / max(1, len(me.polygons))); d.use_symmetry = kind not in (5,)
    dg = bpy.context.evaluated_depsgraph_get(); low = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); print(name, len(me.polygons), "->", len(low.polygons), flush=True)
    add(low, o.matrix_world, {g.index: g.name for g in o.vertex_groups}, kind)
# a ponytail, folded away unless she wears one
hb = arm.data.bones["Head"].head_local; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=7, radius=1); me = bpy.data.meshes.new("pony")
for v in bm.verts:
    t = (1 - v.co.z) / 2; r = .034 * (1.15 - .75 * t); v.co = Vector((v.co.x * r, .105 + .035 * math.sin(t * 2.4) + v.co.y * r, 1.655 - .235 * t))
bm.to_mesh(me); bm.free(); me.update(); add(me, arm.matrix_world, {}, 8)
V, N, W = np.array(V), np.array(N), np.array(W); K, J, I = np.array(K), np.array(J), np.array(I); print("verts", len(V), "tris", len(I), "tall", V[:, 1].max())
# nothing pokes through the kit: whatever is under cloth is tucked in, and any skin near an edge is painted as the cloth over it
def tuck(under, over, far, deep, only=lambda v: True):
    t = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(q) for q in I if K[q[0]] == over]); n = 0
    for i in np.where(np.isin(K, under))[0]:
        if not only(V[i]): continue
        c, m, _, d = t.find_nearest(Vector(V[i]), far)
        if c is None: continue
        s = float((Vector(V[i]) - c) @ m); r = t.ray_cast(Vector(V[i]) - Vector(N[i]) * .02, Vector(N[i]), far + .02)[0]
        if r is None and s < 0 and abs(s) > .02: continue
        want = -deep
        if s > want: V[i] += np.array(m) * (want - s); n += 1
    print("tucked", under, "under", over, n)
hem = V[K == 1][:, 1].min(); leg = V[K == 2][:, 1].min(); print("shirt hem", hem, "shorts leg", leg)
# the shirt hangs straight from the waist and stops level, like cloth: no fold between the legs
sh = np.where(K == 1)[0]; ring = [i for i in sh if .99 < V[i, 1] < 1.07 and abs(V[i, 0]) < .3]; cz = (V[ring, 2].max() + V[ring, 2].min()) / 2; ax = np.abs(V[ring, 0]).max() + .008; az = (V[ring, 2].max() - V[ring, 2].min()) / 2 + .01; HEM = .895
for i in sh:
    if V[i, 1] < 1.04 and abs(V[i, 0]) < .3:
        k = min(1, (1.04 - V[i, 1]) / .05); x, z = V[i, 0], V[i, 2] - cz; r = math.hypot(x / ax, z / az) or 1; grow = 1 + .05 * k; t = np.array([x / r * grow, 0, z / r * grow + cz]); V[i, 0] += (t[0] - V[i, 0]) * k; V[i, 2] += (t[2] - V[i, 2]) * k; V[i, 1] = max(V[i, 1], HEM)
        n = np.array([V[i, 0] / ax ** 2, 0, (V[i, 2] - cz) / az ** 2]); n /= np.linalg.norm(n); N[i] = N[i] * (1 - k) + n * k; N[i] /= np.linalg.norm(N[i]); J[i] = [0, 1, 0, 0]; W[i] = [.25 + .6 * k, .75 - .6 * k, 0, 0]
hem = HEM
# chest, shoulders and sleeves: the body's own skin, let out by the thickness of the cloth. It bends exactly as he does: no pads, no holes
old = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(q) for q in I if K[q[0]] == 1]); SEAM = 1.12; CUFF = .365; C = V[I].mean(1); kk = K[I[:, 0]]; skin = np.isin(kk, (0, 6)); up = skin & (C[:, 1] > SEAM - .05) & (C[:, 1] < 1.56) & (np.abs(V[I][:, :, 0]).min(1) < CUFF - .004)
use = np.unique(I[up]); new = np.full(len(V), -1); new[use] = np.arange(len(use)) + len(V); nv, nn = V[use].copy(), N[use].copy()
for a in range(len(use)):
    v, n = V[use[a]], N[use[a]]; x = abs(v[0]); r = old.ray_cast(Vector(v) - Vector(n) * .01, Vector(n), .07)[3]; d = r - .01 if r is not None else .012; arm_k = min(1, max(0, (x - .13) / .06)); d = min(.045, max(.012, d)) * (1 - arm_k) + (.011 + .02 * min(1, max(0, (x - .24) / .1))) * arm_k
    if v[1] > 1.42 and x < .13: d = min(d, .012)
    nv[a] = v + n * d; nv[a][0] = math.copysign(min(abs(nv[a][0]), CUFF), nv[a][0])
# neighbours share the let-out, so the cloth is smooth
nb = [set() for _ in use]
for q in new[I[up]] - len(V):
    for i in range(3): nb[q[i]].add(q[i - 1]); nb[q[i - 1]].add(q[i])
for _ in range(3):
    dd = nv - V[use]; nv = V[use] + np.array([dd[i] * .4 + dd[list(nb[i])].mean(0) * .6 for i in range(len(use))])
ay, az_ = arm.data.bones["upperarm_l"].head_local.z, -arm.data.bones["upperarm_l"].head_local.y; UA = [BONES.index("upperarm_l"), BONES.index("upperarm_r")]; J2, W2 = J[use].copy(), W[use].copy()
for a in range(len(use)):
    x = abs(nv[a][0]); nv[a][0] = math.copysign(min(x, CUFF), nv[a][0]) if abs(V[use[a]][0]) < CUFF else math.copysign(CUFF, nv[a][0])
    k = max(0, 1 - abs(x - .22) / .09); k = k * k * (3 - 2 * k) * (.42 if nv[a][1] > ay else .14); nv[a][1] += (ay - nv[a][1]) * k; nv[a][2] += (az_ - nv[a][2]) * k
    if x > .16:  # a small shoulder goes with the arm sooner, so nothing stands up like a pad
        g_ = min(1, (x - .16) / .07) * .75; w = {}
        for j_, w_ in zip(J2[a], W2[a]): w[j_] = w.get(j_, 0) + w_ * (1 - g_)
        u_ = UA[0 if nv[a][0] > 0 else 1]; w[u_] = w.get(u_, 0) + g_; top = sorted(w.items(), key=lambda q: -q[1])[:4]; t = sum(q[1] for q in top); top += [(0, 0)] * (4 - len(top)); J2[a] = [q[0] for q in top]; W2[a] = [q[1] / t for q in top]
gone = (kk == 1) & (C[:, 1] > SEAM) | up & (C[:, 1] > SEAM + .02) & ((C[:, 1] < 1.5) | (np.abs(C[:, 0]) > .12)) & (np.abs(C[:, 0]) < CUFF - .06) | skin & (((C[:, 1] > .64) & (C[:, 1] < SEAM + .03) & (np.abs(C[:, 0]) < .3)) | (C[:, 1] < .4)); I = np.concatenate([I[~gone], new[I[up]]]); V = np.concatenate([V, nv]); N = np.concatenate([N, nn]); K = np.concatenate([K, np.ones(len(use), int)]); J = np.concatenate([J, J2]); W = np.concatenate([W, W2])
keep = np.unique(I); m = np.full(len(V), -1); m[keep] = np.arange(len(keep)); I = m[I]; V, N, K, J, W = V[keep], N[keep], K[keep], J[keep], W[keep]; print("kit", len(V), len(I))
tuck([2], 1, .07, .016, lambda v: v[1] > hem + .02); tuck([0, 6], 1, .06, .014, lambda v: v[1] < 1.47 and abs(v[0]) < .36); tuck([0], 2, .06, .012, lambda v: v[1] > leg + .02); tuck([3], 4, .05, .01, lambda v: v[1] < .115); tuck([0], 3, .04, .008, lambda v: v[1] < .46)
print("sock top", V[K == 3][:, 1].max(), "collar", V[K == 1][:, 1].max())  # men.ts paints skin next to an edge as the cloth over it
# soft shade in the folds, by looking out from every point
tree = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(t) for t in I]); rng = np.random.default_rng(3); dirs = rng.normal(size=(56, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; ao = np.zeros(len(V))
for i, (v, n) in enumerate(zip(V, N)):
    h = s = 0
    for d in dirs:
        c = float(d @ n)
        if c <= .05: d, c = -d, -c
        s += c; h += 0 if K[i] != 8 and tree.ray_cast(Vector(v + n * .006), Vector(d), .35)[0] is not None else c
    ao[i] = max(h / s, .74 if K[i] in (1, 2, 3) else .62 if V[i, 1] < 1.5 else 0)
rest = np.array([[*(lambda h: (h.x, h.z, -h.y))(arm.matrix_world @ arm.data.bones[b].head_local)] for b in BONES])
prn = [-1] + [BONES.index(next(p.name for p in arm.data.bones[b].parent_recursive if p.name in BONES)) for b in BONES[1:]]
# ── the moves: name, clip, from, to (None = round the touch), loop
g = Glb(sys.argv[1]); X = g.extra["clips"]
def hit(c): c = X.get(c, {}); return c.get("contact") or c.get("ball") or 0
MOVES = {"idle": ("idle", 0, None, 1), "walk": ("walk", 0, None, 1), "jog": ("jog", 0, None, 1), "run": ("sprint", 0, None, 1), "dribble": ("dribble_run", 0, None, 1), "shufl": ("shuffle_l", 0, None, 1), "shufr": ("shuffle_r", 0, None, 1),
         "shoot": ("kick_r", -.22, .5, 0), "pass": ("pass_inside", -.14, .45, 0), "head": ("header_stand", -.2, .45, 0), "claim": ("high_claim", -.25, .7, 0), "gather": ("catch_chest", -.15, .8, 0), "throw": ("throw_out", -.2, .5, 0),
         "divel": ("dive_left_low", -.3, .75, 0), "diver": ("dive_right_low", -.3, .75, 0), "divelh": ("dive_left_high", -.34, .75, 0), "diverh": ("dive_right_high", -.34, .75, 0), "slide": ("sliding_tackle", -.32, .75, 0), "poke": ("poke_tackle", -.25, .45, 0),
         "joy": ("celebrate_airplane", 0, None, 1), "leap": ("celebrate_jump", 0, None, 0), "roar": ("celebrate_roar", 0, None, 0), "kneeslide": ("knee_slide", 0, 2.6, 0), "gutted": ("frustrated", .2, 3.0, 0), "clap": ("applause", 0, None, 1)}
def q_of(m):
    t = np.trace(m)
    if t > 0: s = math.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(1 + m[i, i] - m[j, j] - m[k, k]) * 2; q = [0, 0, 0, (m[k, j] - m[j, k]) / s]; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)
rw = g.world(); un = lambda m: m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0)
def turns(clip, t):
    A = g.world(clip, t); return [un(A[b]) @ un(rw[b]).T for b in BONES], A["pelvis"][:3, 3] - rw["pelvis"][:3, 3]
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def pack(G): return [q_of(G[i] if prn[i] < 0 else G[prn[i]].T @ G[i]) for i in range(len(BONES))]
FPS = 24; clips = {}; Q, P = [], []; at = 0
def put(name, frames, loop, contact=None):
    global at; qs = np.array([f[0] for f in frames]); ps = np.array([f[1] for f in frames])
    for b in range(qs.shape[1]):
        for f in range(1, len(qs)):
            if qs[f, b] @ qs[f - 1, b] < 0: qs[f, b] *= -1
    Q.append(qs); P.append(ps); clips[name] = [at, len(qs), loop, round(contact, 3) if contact else 0]; at += len(qs)
for name, (clip, a, b, loop) in MOVES.items():
    d = g.dur(clip); h = hit(clip) or d * .42
    if not loop and b is not None and a < 0: a, b = max(0, h + a), min(d, h + b); c = h - a
    else: b = d if b is None else b; c = None
    n = max(2, round((b - a) * FPS)); fr = []
    for i in range(n + (0 if loop else 1)):
        G, p = turns(clip, a + (b - a) * i / n)
        if name == "jog":  # hands by the ribs, not up by the ears
            for q in ("lowerarm_l", "hand_l", "lowerarm_r", "hand_r"): G[BONES.index(q)] = rx(.7) @ G[BONES.index(q)]
        fr.append((pack(G), np.array([0, p[1], 0])))
    put(name, fr, loop, c); print(name, clip, round(b - a, 2), clips[name], flush=True)
# blowing: hands on knees, shoulders going up and down
B = {n: i for i, n in enumerate(BONES)}; fr = []
for i in range(24):
    G, p = turns("idle", .3); br = math.sin(i / 24 * 2 * math.pi)
    for n in BONES:
        lean = {"pelvis": .5, "spine_01": .7, "spine_02": .82, "spine_03": .92 + .05 * br, "neck_01": .75, "Head": .5 + .04 * br}.get(n)
        if n[:4] in ("clav",): lean = .92
        if n.startswith("upperarm"): lean = -.42 - .03 * br
        if n.startswith("lowerarm"): lean = -.2
        if n.startswith("hand"): lean = .15
        if n.startswith("thigh"): lean = -.62
        if n.startswith("calf"): lean = .42
        if lean is not None: G[B[n]] = rx(lean) @ G[B[n]]
    fr.append((pack(G), np.array([0, 0, 0.])))
put("blow", fr, 1)
# keep the feet on the floor: lowest boot of every frame is put on the grass for moves that stay down
off = rest - np.array([rest[p] if p >= 0 else [0, 0, 0] for p in prn]); foot = np.where(K == 4)[0]
def rot(q, v): u, w = q[:3], q[3]; return v + 2 * np.cross(u, np.cross(u, v) + w * v)
def qm(a, b): return np.array([*(a[3] * b[:3] + b[3] * a[:3] + np.cross(a[:3], b[:3])), a[3] * b[3] - a[:3] @ b[:3]])
def low(q, p, idx):
    wq, wp = [], []
    for i in range(len(BONES)):
        if prn[i] < 0: wq.append(q[i]); wp.append(off[i] + p)
        else: wq.append(qm(wq[prn[i]], q[i])); wp.append(wp[prn[i]] + rot(wq[prn[i]], off[i]))
    m = 9
    for v in idx: b = J[v][0]; m = min(m, (wp[b] + rot(wq[b], V[v] - rest[b]))[1])
    return m
sole = V[foot][:, 1].min(); allq, allp = np.concatenate(Q), np.concatenate(P); some = foot[:: 5]; anyv = np.arange(0, len(V), 9)
for n, (a, c, loop, _) in clips.items():
    ls = [low(allq[a + i], allp[a + i], some if n not in ("divel", "diver", "divelh", "diverh", "slide", "kneeslide") else anyv) for i in range(c)]
    if n in ("run", "jog", "dribble", "leap", "head", "claim", "divelh", "diverh", "joy"): allp[a:a + c, 1] -= min(ls)
    else: allp[a:a + c, 1] -= np.array(ls)
# ── write
S = 32767 / 2.2; o = 0; blob = b""; H = {"n": len(V), "ni": int(I.size), "bones": BONES, "parent": prn, "rest": [[round(float(x), 5) for x in r] for r in rest], "fps": FPS, "clips": clips, "tall": round(float(V[:, 1].max()), 3), "at": {}}
def w(name, arr):
    global blob
    while len(blob) % 4: blob += b"\0"
    H["at"][name] = len(blob); blob += arr.tobytes()
w("pos", np.round(V * S).astype("<i2")); w("nor", np.round(N * 127).astype("i1")); w("kind", np.stack([K, np.round(ao * 255)], 1).astype("u1")); w("jo", J.astype("u1"))
wi = np.floor(W * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); w("we", wi.astype("u1")); w("idx", I.astype("<u2")); w("q", np.round(allq * 32767).astype("<i2")); w("p", np.round(allp[:, 1] * 10000).astype("<i2"))
open(OUT + "men.bin", "wb").write(blob); json.dump(H, open(OUT + "men.json", "w"), separators=(",", ":")); print("bytes", len(blob), "frames", at)
