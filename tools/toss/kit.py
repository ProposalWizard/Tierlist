"""Mind the Window: the modelling kit. Plain numpy shapes with bevels, wood grain that runs the
right way, and a colour of their own; then into Blender to be lit, and out again as a .glb.

Everything is built in the GAME's axes (metres, x right, y up, z towards the house) and only
turned into Blender's on the way in, so one set of numbers (lib/toss/sets/garden.json) serves both.

A Bag is all the geometry that shares one material. Per point it holds: place, normal, texture
place, tint (r, g, b, paint) and, after baking, light (r, g, b of soft light, a = how much of the
sun gets there).
"""
import json, math, struct
import numpy as np

RNG = np.random.default_rng(7)
def rnd(a=0.0, b=1.0): return float(RNG.uniform(a, b))

# ---------------------------------------------------------------- small maths
def T(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = (x, y, z); return m
def S(x=1, y=None, z=None): return np.diag([x, x if y is None else y, x if z is None else z, 1.0])
def _r(a, i, j): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); m = np.eye(4); m[i, i] = c; m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def RX(a): return _r(a, 1, 2)
def RY(a): return _r(a, 2, 0)
def RZ(a): return _r(a, 0, 1)
I4 = np.eye(4)
WHITE = (1.0, 1.0, 1.0, 0.0)
def shade(t, k): return (t[0] * k, t[1] * k, t[2] * k, t[3])
def vary(t, k=0.1): return shade(t, 1 + rnd(-k, k))
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)

class Bag:
    def __init__(self, name): self.name = name; self.parts = []; self.n = 0
    def add(self, P, N, U, F, tint=WHITE, M=None):
        P = np.asarray(P, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); U = np.asarray(U, float).reshape(-1, 2); F = np.asarray(F, int).reshape(-1, 3)
        if M is not None:
            A = M[:3, :3]; P = P @ A.T + M[:3, 3]; N = unit(N @ np.linalg.inv(A)); 
            if np.linalg.det(A) < 0: F = F[:, ::-1]
        t = np.asarray(tint, float); t = np.tile(t, (len(P), 1)) if t.ndim == 1 else t
        if len(U): U = U - np.floor(U.min(0) + 1e-6) # pictures repeat, so every piece starts in the first one (keeps the numbers small)
        self.parts.append([P, N, U, F + self.n, t]); self.n += len(P)
    def arrays(self):
        if not self.parts: return None
        P, N, U, F, C = (np.concatenate([p[i] for p in self.parts]) for i in range(5)); return P, N, U, F, C
    def tris(self): return sum(len(p[3]) for p in self.parts)

# ---------------------------------------------------------------- shapes
def box(bag, size, M=I4, bevel=0.004, cuts=(0, 0, 0), grain=0, tex=(1.0, 1.0), at=None, tint=WHITE, skip="", band=None):
    """A bevelled block, centred. `grain`: axis the texture's length runs along. `tex`: metres in one
    repeat. `at`: texture offset (random if none). `band`: (v0, v1) of one plank in the texture: the
    block's faces stay inside it. `skip`: faces to leave out, like "-y+x"."""
    h = np.asarray(size, float) / 2; b = min(bevel, h.min() * 0.45); n = np.asarray(cuts) + 1
    if at is None: at = (rnd(), rnd())
    g = grain; p, q = [a for a in (0, 1, 2) if a != g]
    P, N, U, F = [], [], [], []; idx = {}
    def uvof(axis, sgn, X):
        L = X[..., g]
        if axis == q: v = X[..., p] if sgn > 0 else -X[..., p]
        elif axis == p: v = sgn * h[p] + sgn * (h[q] - X[..., q]) if sgn > 0 else -h[p] - (h[q] - X[..., q])
        else: L = sgn * (h[g] + 0.3 * (h[q] - X[..., q])); v = X[..., p]
        if band is not None:
            mid, half = (band[0] + band[1]) / 2, (band[1] - band[0]) / 2 * 0.94; w = v / tex[1]
            # keep inside the plank by folding back
            w = np.abs(((w / half + 1) % 4) - 2) - 1; vv = mid + w * half
        else: vv = v / tex[1] + at[1]
        return np.stack([L / tex[0] + at[0], vv], -1)
    count = 0
    for a in range(3):
        u, v = (a + 1) % 3, (a + 2) % 3
        us = np.linspace(-h[u] + b, h[u] - b, n[u] + 1); vs = np.linspace(-h[v] + b, h[v] - b, n[v] + 1)
        for s in (1, -1):
            G = np.zeros((len(us), len(vs), 3)); G[..., u] = us[:, None]; G[..., v] = vs[None, :]; G[..., a] = s * h[a]
            nn = np.zeros(3); nn[a] = s
            idx[a, s] = count + np.arange(len(us) * len(vs)).reshape(len(us), len(vs)); count += len(us) * len(vs)
            P.append(G.reshape(-1, 3)); N.append(np.tile(nn, (len(us) * len(vs), 1))); U.append(uvof(a, s, G).reshape(-1, 2))
    P = np.concatenate(P); N = np.concatenate(N); U = np.concatenate(U)
    name = "xyz"; off = {(name.index(skip[i + 1]), 1 if skip[i] == "+" else -1) for i in range(0, len(skip), 2)}
    def tri(i, j, k, out):
        nrm = np.cross(P[j] - P[i], P[k] - P[i]); F.append((i, j, k) if nrm @ out >= 0 else (i, k, j))
    for (a, s), id_ in idx.items():
        if (a, s) in off: continue
        out = np.zeros(3); out[a] = s
        for i in range(id_.shape[0] - 1):
            for j in range(id_.shape[1] - 1): tri(id_[i, j], id_[i + 1, j], id_[i + 1, j + 1], out); tri(id_[i, j], id_[i + 1, j + 1], id_[i, j + 1], out)
    for a in range(3):
        c1, c2 = (a + 1) % 3, (a + 2) % 3  # edge along a, between faces c1 and c2
        for s1 in (1, -1):
            for s2 in (1, -1):
                if (c1, s1) in off or (c2, s2) in off: continue
                f1, f2 = idx[c1, s1], idx[c2, s2]
                # face c1 has axes (c2, a): row index runs along c2; face c2 has axes (a, c1)
                e1 = f1[-1 if s2 > 0 else 0, :]; e2 = f2[:, -1 if s1 > 0 else 0]
                out = np.zeros(3); out[c1] = s1; out[c2] = s2
                for i in range(len(e1) - 1): tri(e1[i], e1[i + 1], e2[i + 1], out); tri(e1[i], e2[i + 1], e2[i], out)
    for sx in (1, -1):
        for sy in (1, -1):
            for sz in (1, -1):
                if (0, sx) in off or (1, sy) in off or (2, sz) in off: continue
                k = lambda s: -1 if s > 0 else 0
                tri(idx[0, sx][k(sy), k(sz)], idx[1, sy][k(sz), k(sx)], idx[2, sz][k(sx), k(sy)], np.array([sx, sy, sz], float))
    used = np.unique(np.asarray(F)); remap = -np.ones(len(P), int); remap[used] = np.arange(len(used))
    bag.add(P[used], N[used], U[used], remap[np.asarray(F)], tint, M)

def lathe(bag, prof, segs=32, M=I4, tex=(1.0, 1.0), tint=WHITE, hard=40, turn=(0, 360), ovalz=1.0, planks=None):
    """Turned round y. `prof`: (radius, height) points, outside going up. Corners sharper than `hard` degrees stay crisp."""
    prof = [tuple(p) for p in prof]; segsN = len(prof) - 1; runs = []; cur = [0]
    d = [unit(np.array([prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]])) for i in range(segsN)]
    for i in range(1, segsN):
        cur.append(i)
        if d[i - 1] @ d[i] < math.cos(math.radians(hard)): runs.append(cur); cur = [i]
    cur.append(segsN); runs.append(cur)
    A = np.radians(np.linspace(turn[0], turn[1], segs + 1)); R = max(p[0] for p in prof); L = 0
    for run in runs:
        pts = np.array([prof[i] for i in run]); m = len(pts); nr = np.zeros((m, 2))
        for i in range(m):
            for j in (i - 1, i):
                if 0 <= j < m - 1: q = pts[j + 1] - pts[j]; nr[i] += np.array([q[1], -q[0]]) / (np.linalg.norm(q) + 1e-9)
        nr = unit(nr); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]) + L; L = s[-1]
        c, n_ = np.cos(A), np.sin(A)
        P = np.stack([pts[:, 0:1] * c, np.repeat(pts[:, 1:2], len(A), 1), pts[:, 0:1] * n_ * ovalz], -1)
        N = np.stack([nr[:, 0:1] * c * ovalz, np.repeat(nr[:, 1:2], len(A), 1), nr[:, 0:1] * n_], -1)
        U = np.stack([np.repeat((A * R / tex[0])[None], m, 0), np.repeat((s / tex[1])[:, None], len(A), 1)], -1)
        W = len(A); F = []
        for i in range(m - 1):
            for j in range(W - 1):
                a0, b0, c0, d0 = i * W + j, i * W + j + 1, (i + 1) * W + j + 1, (i + 1) * W + j
                if pts[i, 0] > 1e-6: F.append((a0, c0, b0))
                if pts[i + 1, 0] > 1e-6: F.append((a0, d0, c0))
        bag.add(P, unit(N), U, F, tint, M)

def tube(bag, path, r, segs=8, M=I4, tex=(1.0, 1.0), tint=WHITE, caps=False, wob=0.0):
    """A pipe along points. `r`: one number or one a point."""
    P0 = np.asarray(path, float); n = len(P0); r = np.full(n, r) if np.isscalar(r) else np.asarray(r, float)
    t = unit(np.gradient(P0, axis=0)); up = np.array([0, 1.0, 0]) if abs(t[0][1]) < 0.9 else np.array([1.0, 0, 0]); P, N, U = [], [], []; s = 0
    x = unit(np.cross(up, t[0]))
    for i in range(n):
        x = unit(x - t[i] * (x @ t[i])); y = np.cross(t[i], x); s += np.linalg.norm(P0[i] - P0[i - 1]) if i else 0
        for j in range(segs + 1):
            a = 2 * math.pi * j / segs; w = 1 + wob * (math.sin(a * 3 + i * 0.7) * 0.6 + math.sin(a * 5 - i * 1.3) * 0.4); d = x * math.cos(a) + y * math.sin(a)
            P.append(P0[i] + d * r[i] * w); N.append(d); U.append((a / (2 * math.pi) * max(1, round(2 * math.pi * r.max() / tex[0])), s / tex[1]))
    F = []; W = segs + 1
    for i in range(n - 1):
        for j in range(segs): a0 = i * W + j; F += [(a0, a0 + 1, a0 + W + 1), (a0, a0 + W + 1, a0 + W)]
    if caps:
        for e, sg in ((0, -1), (n - 1, 1)):
            k = len(P); P.append(P0[e]); N.append(t[e] * sg); U.append((0.5, 0.5))
            for j in range(segs + 1): P.append(P[e * W + j]); N.append(t[e] * sg); U.append((0.5 + 0.3 * math.cos(j), 0.5 + 0.3 * math.sin(j)))
            for j in range(segs): F.append((k, k + 1 + j, k + 2 + j) if sg > 0 else (k, k + 2 + j, k + 1 + j))
    bag.add(P, N, U, F, tint, M)

def sheet(bag, o, du, dv, nu=1, nv=1, tex=(1.0, 1.0), at=(0, 0), tint=WHITE, holes=(), flip=False, uv=None, M=None):
    """A flat sheet of quads from corner `o` along `du` and `dv`. `holes`: (u0, u1, v0, v1) in metres, left open."""
    o, du, dv = (np.asarray(x, float) for x in (o, du, dv)); lu, lv = np.linalg.norm(du), np.linalg.norm(dv); eu, ev = du / lu, dv / lv
    us = sorted(set([lu * i / nu for i in range(nu + 1)] + [h[k] for h in holes for k in (0, 1)])); vs = sorted(set([lv * i / nv for i in range(nv + 1)] + [h[k] for h in holes for k in (2, 3)]))
    us = [u for u in us if -1e-9 <= u <= lu + 1e-9]; vs = [v for v in vs if -1e-9 <= v <= lv + 1e-9]
    n = np.cross(eu, ev) * (-1 if flip else 1); P = [o + eu * u + ev * v for u in us for v in vs]; W = len(vs)
    U = [((u / tex[0] + at[0], v / tex[1] + at[1]) if uv is None else (uv[0] + (uv[2] - uv[0]) * u / lu, uv[1] + (uv[3] - uv[1]) * v / lv)) for u in us for v in vs]; F = []
    for i in range(len(us) - 1):
        for j in range(W - 1):
            cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            if any(h[0] < cu < h[1] and h[2] < cv < h[3] for h in holes): continue
            a = i * W + j; q = [(a, a + W, a + W + 1), (a, a + W + 1, a + 1)]; F += [t[::-1] for t in q] if flip else q
    used = np.unique(np.asarray(F)); rm = -np.ones(len(P), int); rm[used] = np.arange(len(used))
    bag.add(np.asarray(P)[used], np.tile(n, (len(used), 1)), np.asarray(U)[used], rm[np.asarray(F)], tint, M)

def curve(pts, n=24):
    """A smooth line through points (Catmull-Rom)."""
    P = np.asarray(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []; k = len(P) - 3
    for i in range(n + 1):
        t = min(k - 1e-6, i / n * k); j = int(t); t -= j; a, b, c, d = P[j:j + 4]
        out.append(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(out)

# ---------------------------------------------------------------- into Blender
def b3(P): P = np.asarray(P, float); return np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1)
def g3(P): P = np.asarray(P, float); return np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1)

def to_blender(bag, mat, scene):
    import bpy
    a = bag.arrays()
    if a is None: return None
    P, N, U, F, C = a; me = bpy.data.meshes.new(bag.name); n, f = len(P), len(F)
    me.vertices.add(n); me.vertices.foreach_set("co", b3(P).astype(np.float32).ravel()); me.loops.add(f * 3); me.loops.foreach_set("vertex_index", F.astype(np.int32).ravel())
    me.polygons.add(f); me.polygons.foreach_set("loop_start", np.arange(0, f * 3, 3, dtype=np.int32)); me.update(calc_edges=True)
    uv = me.uv_layers.new(name="uv"); uv.data.foreach_set("uv", U[F.ravel()].astype(np.float32).ravel())
    t = me.color_attributes.new("tint", "FLOAT_COLOR", "POINT"); t.data.foreach_set("color", C.astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices(b3(N).astype(np.float32).tolist())
    me.materials.append(mat); o = bpy.data.objects.new(bag.name, me); scene.collection.objects.link(o); o["bag"] = bag.name
    assert len(me.vertices) == n; return o

def from_objects(objs, tint=WHITE, uvmap=None):
    """Loose Blender meshes → one array set in game axes (points split where normals or texture places differ)."""
    import bpy
    dg = bpy.context.evaluated_depsgraph_get(); Ps, Ns, Us, Fs = [], [], [], []; base = 0
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); nl = len(me.loops); mw = np.array(o.matrix_world)
        co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); vi = np.zeros(nl, np.int32); me.loops.foreach_get("vertex_index", vi)
        nr = np.zeros(nl * 3, np.float32); me.corner_normals.foreach_get("vector", nr); uv = np.zeros(nl * 2, np.float32)
        if me.uv_layers.active: me.uv_layers.active.data.foreach_get("uv", uv)
        tr = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", tr)
        P = co.reshape(-1, 3)[vi] @ mw[:3, :3].T + mw[:3, 3]; N = unit(nr.reshape(-1, 3) @ np.linalg.inv(mw[:3, :3])); U = uv.reshape(-1, 2)
        key = np.round(np.hstack([P * 1e4, N * 60, U * 4096])).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
        F = inv[tr].reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        if np.linalg.det(mw[:3, :3]) < 0: F = F[:, ::-1]
        Ps.append(g3(P[first])); Ns.append(g3(N[first])); Us.append(U[first] if uvmap is None else uvmap(U[first], o)); Fs.append(F + base); base += len(first); ev.to_mesh_clear()
    return np.concatenate(Ps), np.concatenate(Ns), np.concatenate(Us), np.concatenate(Fs)

# ---------------------------------------------------------------- out again: a small .glb writer
UVS = 16.0 # texture places are stored in sixteenths of this many repeats; the shader multiplies back
class Glb:
    def __init__(self): self.j = {"asset": {"version": "2.0", "generator": "mind-the-window kit"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [], "accessors": [], "bufferViews": [], "buffers": []}; self.b = bytearray(); self.mats = {}
    def acc(self, a, kind, target=None, norm=False):
        ct = {np.dtype("float32"): 5126, np.dtype("uint32"): 5125, np.dtype("uint16"): 5123, np.dtype("uint8"): 5121}[a.dtype]
        while len(self.b) % 4: self.b.append(0)
        v = {"buffer": 0, "byteOffset": len(self.b), "byteLength": a.nbytes}
        if target: v["target"] = target
        self.b += a.tobytes(); self.j["bufferViews"].append(v)
        d = {"bufferView": len(self.j["bufferViews"]) - 1, "componentType": ct, "count": len(a), "type": kind}
        if norm: d["normalized"] = True
        if kind == "VEC3" and ct == 5126: d["min"] = a.min(0).tolist(); d["max"] = a.max(0).tolist()
        self.j["accessors"].append(d); return len(self.j["accessors"]) - 1
    def mat(self, name):
        if name not in self.mats: self.mats[name] = len(self.j["materials"]); self.j["materials"].append({"name": name})
        return self.mats[name]
    def mesh(self, name, mat, P, N, U, F, tint=None, light=None, at=None, extras=None, lamp=None):
        A = {"POSITION": self.acc(P.astype(np.float32), "VEC3", 34962), "NORMAL": self.acc(N.astype(np.float32), "VEC3", 34962), "TEXCOORD_0": self.acc(np.round(np.clip(U / UVS, 0, 1) * 65535).astype(np.uint16), "VEC2", 34962, True)}
        if U.max() > UVS or U.min() < -1e-4: print("  texture places out of range in", name, U.min(), U.max())
        q = lambda c: np.round(np.clip(c, 0, 1) * 255).astype(np.uint8)
        if light is not None: A["COLOR_0"] = self.acc(q(light), "VEC4", 34962, True)
        if tint is not None: A["COLOR_1"] = self.acc(q(tint), "VEC4", 34962, True)
        if lamp is not None: A["COLOR_2"] = self.acc(q(lamp), "VEC4", 34962, True)
        F = F.astype(np.uint32 if len(P) > 65535 else np.uint16).ravel()
        self.j["meshes"].append({"name": name, "primitives": [{"attributes": A, "indices": self.acc(F, "SCALAR", 34963), "material": self.mat(mat)}]})
        nd = {"name": name, "mesh": len(self.j["meshes"]) - 1}
        if at is not None: nd["translation"] = [float(x) for x in at]
        if extras: nd["extras"] = extras
        self.j["nodes"].append(nd); self.j["scenes"][0]["nodes"].append(len(self.j["nodes"]) - 1)
    def save(self, path):
        while len(self.b) % 4: self.b.append(0)
        self.j["buffers"] = [{"byteLength": len(self.b)}]; js = json.dumps(self.j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
        with open(path, "wb") as f: f.write(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(self.b)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(self.b), b"BIN\0") + self.b)

# ---------------------------------------------------------------- skins stretched over rings
def loft(bag, rings, M=I4, tex=(1.0, 1.0), tint=WHITE, crease=(), cap=(False, False), closed=True, flip=False, tints=None):
    """A skin over a stack of rings (each a list of points, same count). `crease`: ring numbers where the light breaks."""
    R = np.asarray(rings, float); m, n = R.shape[:2]; cr = set(crease); order = []
    for i in range(m): order += [i, i] if i in cr and 0 < i < m - 1 else [i]
    segs = []; k = 0
    while k < len(order) - 1:
        if order[k] != order[k + 1]: segs.append((k, k + 1))
        k += 1
    Q = R[order]; W = n + 1 if closed else n; Q = np.concatenate([Q, Q[:, :1]], 1) if closed else Q; N = np.zeros_like(Q); F = []
    for a, b in segs:
        for j in range(W - 1):
            p, q, r, s = Q[a, j], Q[a, j + 1], Q[b, j + 1], Q[b, j]; f = np.cross(q - p, s - p) + np.cross(s - r, q - r); N[a, j] += f; N[a, j + 1] += f; N[b, j] += f; N[b, j + 1] += f; A, B = a * W, b * W; F += [(A + j, A + j + 1, B + j + 1), (A + j, B + j + 1, B + j)]
    if closed: s = N[:, 0] + N[:, -1]; N[:, 0] = s; N[:, -1] = s
    sg = -1 if flip else 1; N = unit(N) * sg; F = [f[::-1] for f in F] if flip else F
    du = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q[len(Q) // 2], axis=0), axis=1))]); dv = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q.mean(1), axis=0), axis=1) + 1e-6)]); U = np.stack(np.broadcast_arrays(du[None, :] / tex[0], dv[:, None] / tex[1]), -1)
    t = tint if tints is None else np.repeat(np.asarray(tints, float)[order], W, 0); bag.add(Q.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), F, t, M)
    for e, on in ((0, cap[0]), (m - 1, cap[1])):
        if not on: continue
        c = R[e].mean(0); P = np.vstack([c[None], R[e], R[e][:1]]); nn = unit(np.cross(R[e][1] - c, R[e][0] - c)) * (1 if e == 0 else -1) * sg; Fc = [(0, j + 2, j + 1) if (e == 0) != flip else (0, j + 1, j + 2) for j in range(n)]; bag.add(P, np.tile(nn, (len(P), 1)), P[:, [0, 2]] / tex[0], Fc, tint if tints is None else tints[e], M)

def rounded(w, d, r, n=5, y=0.0, cz=0.0):
    """A rounded rectangle, half sizes w (x) and d (z), going round so the skin faces out."""
    P = []
    for cx, cz_, a0 in ((w - r, d - r, 0), (-(w - r), d - r, 90), (-(w - r), -(d - r), 180), (w - r, -(d - r), 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); P.append((cx + r * math.cos(a), y, cz + cz_ + r * math.sin(a)))
    return P[::-1]
