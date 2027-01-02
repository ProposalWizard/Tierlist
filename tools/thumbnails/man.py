"""Our own footballer for the thumbnails: a game body dressed in any kit, posed from our own movement clips, with a face that shows feeling.

m = Man("p3", dict(shirt=(r,g,b), ...)); m.clip("dive_left_high", .48); m.rot("Head", (1,0,0), -20); m.reach("L", (x,y,z)); m.face(open=.8, brow=.6); obj = m.build()
Blender axes: he faces -Y, his left is +X, up is +Z. Everything before build() is plain numpy, so a pose is quick to try.
Needs PLAIN = a folder of unpacked GLBs (plain.mjs makes it)."""
import os, sys, math, json, numpy as np, bpy, bmesh
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../.."); sys.path[:0] = [REPO + "/tools/unsaveable/look", REPO + "/tools/read-the-game/look"]
import kit; from glb import Glb, quat
PLAIN = os.environ["PLAIN"]; C = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float); C4 = np.eye(4); C4[:3, :3] = C
# where each head's eyes, brows and mouth are (lib/star/style3d/toon/faceLandmarks.ts), as (x, height, forward)
FACE = {"p1": dict(e=((-.0485, 1.6422), (.044, 1.6426)), ez=.1468, b=1.675, m=(.0001, 1.5547, .1712), w=.026, c=1.5047), "p2": dict(e=((-.048, 1.6541), (.042, 1.6542)), ez=.1418, b=1.6848, m=(.0016, 1.5783, .1643), w=.0285, c=1.5233),
        "p3": dict(e=((-.0515, 1.6776), (.0439, 1.6776)), ez=.1458, b=1.7064, m=(-.0001, 1.5809, .1734), w=.0325, c=1.5209), "p4": dict(e=((-.0405, 1.6466), (.0406, 1.647)), ez=.1547, b=1.6688, m=(.0009, 1.5693, .1742), w=.026, c=1.5143),
        "p5": dict(e=((-.0433, 1.6534), (.0419, 1.6533)), ez=.146, b=1.6799, m=(-.0008, 1.5717, .162), w=.026, c=1.5247), "p6": dict(e=((-.0464, 1.6741), (.0381, 1.6744)), ez=.1553, b=1.6953, m=(-.0039, 1.5931, .1709), w=.028, c=1.5321)}
FACE["p7"] = {**FACE["p3"], "c": 1.5189}; FACE["p8"] = dict(e=((-.0501, 1.6992), (.0427, 1.6992)), ez=.1458, b=1.7284, m=(-.0001, 1.5853, .1734), w=.0293, c=1.5209); FACE["p9"] = {**FACE["p3"], "c": 1.5256}
_G = {}
def glb(n):
    if n not in _G: _G[n] = Glb(f"{PLAIN}/{n}.glb")
    return _G[n]
def axr(a, deg):
    a = np.array(a, float); a /= np.linalg.norm(a); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); s = np.linalg.norm(v)
    return np.eye(3) if s < 1e-8 else axr(v / s, math.degrees(math.atan2(s, a @ b)))
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

class Man:
    def __init__(s, head="p3", kit_=None, name=None, hair=None, long_sleeves=False, gloves=None, skin=None, hair_col=None, thin=0):
        s.head, s.kit, s.hair, s.long, s.gloves, s.skin, s.hair_col, s.thin = head, kit_ or {}, hair, long_sleeves, gloves, skin, hair_col, thin; s.name = name or head
        j = json_of(f"{PLAIN}/toon-{head}.glb"); s.j = j; s.x = j["scenes"][0]["extras"]; names = [n.get("name") for n in j["nodes"]]; s.par = {}
        for i, n in enumerate(j["nodes"]):
            for c in n.get("children", []): s.par[names[c]] = names[i]
        L = {n["name"]: (np.array(n.get("translation", [0, 0, 0]), float), np.array(n.get("rotation", [0, 0, 0, 1]), float), np.array(n.get("scale", [1, 1, 1]), float)) for n in j["nodes"] if n.get("name")}; s.L = L
        s.rest = s.fk({}); s.W = {k: v.copy() for k, v in s.rest.items()}; s.f = {}; s.kids = {}
        for c, p in s.par.items(): s.kids.setdefault(p, []).append(c)
    def fk(s, R, hips=None):
        W = {}
        def w(n):
            if n in W: return W[n]
            t, q, k = s.L[n]; t = hips if hips is not None and n == "Hips" else t; m = np.eye(4); m[:3, :3] = quat(R.get(n, q)) * k; m[:3, 3] = t; W[n] = w(s.par[n]) @ m if n in s.par else m; return W[n]
        for n in s.L: w(n)
        return W
    def clip(s, name, t, src="mocap", hold=True, mix=None):
        g = glb(src); l = g.local(name, t); R = {n: l[i][1] for n, i in g.name.items() if n in s.L and n not in ("Armature",)}; hips = l[g.name["Hips"]][0].copy() if "Hips" in g.name else None
        if hips is not None:
            h0 = g.local()[g.name["Hips"]][0]; k = s.L["Hips"][0][1] / h0[1] if abs(h0[1]) > .1 else 1; hips = hips * k
            if hold: hips[0], hips[2] = s.L["Hips"][0][0], s.L["Hips"][0][2]
        s.W = s.fk(R, hips); s.W = {n: C4 @ m @ np.linalg.inv(C4) for n, m in s.W.items()} if False else s.W; return s
    # positions and turns are in Blender axes from here on
    def at(s, n): return C @ s.W[n][:3, 3]
    def down(s, n):
        out = [n]
        for c in s.kids.get(n, []): out += s.down(c)
        return out
    def turn(s, n, R, about=None):
        """Turn a bone and all it carries by a 3x3 (Blender axes) about its own joint."""
        p = s.at(n) if about is None else np.array(about, float); r = C.T @ R @ C; o = C.T @ p
        for k in s.down(n): m = s.W[k]; m[:3, :3] = r @ m[:3, :3]; m[:3, 3] = r @ (m[:3, 3] - o) + o
        return s
    def rot(s, n, axis, deg): return s.turn(n, axr(axis, deg))
    def all(s, axis, deg, about=None): return s.turn("Hips", axr(axis, deg), about)
    def shift(s, d):
        d = C.T @ np.array(d, float)
        for k in s.down("Hips"): s.W[k][:3, 3] += d
        return s
    def reach(s, side, to, elbow=None, limb="arm"):
        """Two-bone reach: the wrist (or ankle) goes to `to`, the elbow (or knee) towards `elbow`."""
        a, b, c = (f"{side}Arm", f"{side}ForeArm", f"{side}Hand") if limb == "arm" else (f"{side}UpLeg", f"{side}Leg", f"{side}Foot"); to = np.array(to, float)
        A, B, Q = s.at(a), s.at(b), s.at(c); l1, l2 = np.linalg.norm(B - A), np.linalg.norm(Q - B); d = to - A; D = min(np.linalg.norm(d), (l1 + l2) * .999); u = d / np.linalg.norm(d); x = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = math.sqrt(max(0, l1 * l1 - x * x))
        e = np.array(elbow, float) - A if elbow is not None else B - A; e = e - u * (e @ u); e /= np.linalg.norm(e) + 1e-9; nB = A + u * x + e * h
        s.turn(a, between(B - A, nB - A)); B = s.at(b); Q = s.at(c); s.turn(b, between(Q - B, A + u * D - B)); return s
    def palm(s, side, dirn, fingers=None):
        """Turn the hand so the palm looks along `dirn` and (if given) the fingers point along `fingers`."""
        h = s.x["hands"]["L" if side == "Left" else "R"]; n = f"{side}Hand"; D = lambda v: C @ (s.W[n][:3, :3] / np.linalg.norm(s.W[n][:3, :3], axis=0)) @ (s.rest[n][:3, :3] / np.linalg.norm(s.rest[n][:3, :3], axis=0)).T @ np.array(v, float)
        if fingers is not None: s.turn(n, between(D(h["along"]), np.array(fingers, float)))
        al = D(h["along"]); al /= np.linalg.norm(al); p = D(h["palm"]); q = np.array(dirn, float); p -= al * (p @ al); q = q - al * (q @ al); s.turn(n, between(p, q)); return s
    def fingers(s, side, curl=20, thumb=None, spread=0, only=None):
        k = "L" if side == "Left" else "R"; F = s.x["fingers"][k]
        for i, (fn, f) in enumerate(F.items()):
            if only and fn not in only: continue
            a = curl if fn != "thumb" else (thumb if thumb is not None else curl * .6)
            for q, b in enumerate(f["bones"]):
                n = f"{side}Hand"; Rr = s.W[b][:3, :3] / np.linalg.norm(s.W[b][:3, :3], axis=0) @ (s.rest[b][:3, :3] / np.linalg.norm(s.rest[b][:3, :3], axis=0)).T; ax = C @ Rr @ np.array(f["axis"]); s.rot(b, ax, a * (1 if q else .8))
                if q == 0 and spread and fn != "thumb": pal = C @ Rr @ np.array(s.x["hands"][k]["palm"]); s.rot(b, pal, spread * (i - 2.5) * (1 if side == "Left" else -1))
        return s
    def look(s, at, amount=1.0, level=0):
        """Turn neck and head so the face looks at a point."""
        for n, k in (("neck", .4), ("Head", 1.0)):
            Rr = C @ (s.W["Head"][:3, :3] / np.linalg.norm(s.W["Head"][:3, :3], axis=0)) @ (s.rest["Head"][:3, :3] / np.linalg.norm(s.rest["Head"][:3, :3], axis=0)).T @ C.T; f = Rr @ np.array([0, -1, 0]); d = np.array(at, float) - (s.at("Head") + Rr @ np.array([0, -.08, .03])); R = between(f, d); an = math.degrees(math.acos(np.clip((np.trace(R) - 1) / 2, -1, 1)))
            if an > .1: ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); s.rot(n, ax, an * k * amount)
        if level:                                               # and take out the sideways lean
            Rr = C @ (s.W["Head"][:3, :3] / np.linalg.norm(s.W["Head"][:3, :3], axis=0)) @ (s.rest["Head"][:3, :3] / np.linalg.norm(s.rest["Head"][:3, :3], axis=0)).T @ C.T; f = Rr @ np.array([0, -1, 0]); u = Rr @ np.array([0, 0, 1]); z = np.array([0, 0, 1.]) - f * f[2]; z /= np.linalg.norm(z); a = math.degrees(math.atan2(np.cross(u, z) @ f, u @ z)); s.rot("Head", f, a * level)
        return s
        if 0: ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); s.rot(n, ax, an * k * amount)
        return s
    def face(s, **k): s.f.update(k); return s      # open 0..1, wide 0..1, brow -1 (angry) .. 1 (shocked), eyes 0..1, smile 0..1, teeth
    # ── the mesh ──
    def build(s, at=(0, 0, 0), yaw=0, scale=1.0, sub=1):
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{PLAIN}/toon-{s.head}.glb"); new = set(bpy.data.objects) - before; arm = next(o for o in new if o.type == "ARMATURE"); o = next(o for o in new if o.type == "MESH" and o.vertex_groups)
        for q in new - {arm, o}: bpy.data.objects.remove(q)
        bpy.context.view_layer.update(); [q.select_set(q in (arm, o)) for q in bpy.context.view_layer.objects if q]; bpy.context.view_layer.objects.active = arm; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)   # the file is in centimetres
        me = o.data; img = [m for m in me.materials][0]; tex = [n.image for n in img.node_tree.nodes if n.type == "TEX_IMAGE"]; base = next(i for i in tex if i.size[0] == 1024); mask = next((i for i in tex if i.size[0] == 512), None) or next(i for i in bpy.data.images if i.size[0] == 512 and i not in _used); _used.add(mask); _used.add(base); mask.colorspace_settings.name = "Non-Color"
        if o.data.shape_keys: o.shape_key_clear()
        bpy.context.view_layer.objects.active = o
        try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
        except Exception as e: print("normals", e)
        F = FACE.get(s.head) if s.f else None
        if F:                                                   # round the face off first, so a big close-up has no flat facets
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.to_mesh(me); bm.free(); mods = [q for q in o.modifiers]; [setattr(q, "show_viewport", False) for q in mods]; md = o.modifiers.new("r", "SUBSURF"); md.levels = 1; dg = bpy.context.evaluated_depsgraph_get(); nm = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.remove(md); [setattr(q, "show_viewport", True) for q in mods]; o.data = nm; me = nm; sub = 0
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5);
        if s.f and F: s._refine(bm, F)
        bm.to_mesh(me); bm.free(); n = len(me.vertices); co = np.zeros(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); gn = {g.index: g.name for g in o.vertex_groups}; W = {k: np.zeros(n) for k in ("arm", "hand", "head")}
        for v in me.vertices:
            for g in v.groups:
                b = gn[g.group]
                if "Hand" in b: W["hand"][v.index] += g.weight
                elif "Arm" in b: W["arm"][v.index] += g.weight
                elif b in ("Head", "head_end", "headfront", "neck"): W["head"][v.index] += g.weight
        a = me.attributes.new("rest", "FLOAT_VECTOR", "POINT"); a.data.foreach_set("vector", co.ravel().astype(np.float32))
        for k, v in W.items(): a = me.attributes.new("w_" + k, "FLOAT", "POINT"); a.data.foreach_set("value", v.astype(np.float32))
        me.update(); no = np.zeros(n * 3); me.vertices.foreach_get("normal", no); no = no.reshape(-1, 3)
        if s.gloves: co = co + no * (W["hand"] * .012)[:, None]
        if s.long: co = co + no * (np.clip(W["arm"], 0, 1) * (1 - W["hand"]) * .004)[:, None]
        if s.f and F:
            fr = co[(co[:, 1] < -.05) & (co[:, 2] > F["c"] - .02)].copy(); s.front = lambda x, z: fr[np.argsort(np.hypot(fr[:, 0] - x, fr[:, 2] - z))[:4], 1].max(); co = s._feel(co, F)
        me.vertices.foreach_set("co", co.ravel()); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.clear(); me.materials.append(s._mat(base, mask)); me.polygons.foreach_set("material_index", [0] * len(me.polygons)); me.update()
        parts = [o]
        if s.f.get("open", 0) > .15 and F: parts.append(s._teeth(F, o, arm))
        if s.hair: parts += s._hair(arm)
        # the pose: every bone's move from rest, in Blender axes
        P = {}; order = []; 
        def walk(b): order.append(b); [walk(c) for c in b.children]
        [walk(b) for b in arm.pose.bones if not b.parent]
        for b in order:
            if b.name in s.W: D = C4 @ s.W[b.name] @ np.linalg.inv(s.rest[b.name]) @ C4.T; P[b.name] = D @ np.array(arm.data.bones[b.name].matrix_local)
            else: P[b.name] = (P[b.parent.name] @ np.linalg.inv(np.array(b.parent.bone.matrix_local)) @ np.array(b.bone.matrix_local)) if b.parent else np.array(b.bone.matrix_local)
            up = P[b.parent.name] @ np.linalg.inv(np.array(b.parent.bone.matrix_local)) @ np.array(b.bone.matrix_local) if b.parent else np.array(b.bone.matrix_local); b.matrix_basis = Matrix(np.linalg.inv(up) @ P[b.name])
        bpy.context.view_layer.update(); out = []; M = Matrix.Translation(at) @ Matrix.Rotation(math.radians(yaw), 4, "Z") @ Matrix.Scale(scale, 4)
        for p in parts:
            if sub and p is o: md = p.modifiers.new("sub", "SUBSURF"); md.levels = md.render_levels = sub; md.uv_smooth = "NONE" if hasattr(md, "uv_smooth") else md.uv_smooth
            dg = bpy.context.evaluated_depsgraph_get(); nm = bpy.data.meshes.new_from_object(p.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); q = bpy.data.objects.new(s.name, nm); bpy.context.scene.collection.objects.link(q); q.matrix_world = M @ p.matrix_world; out.append(q)
        for p in parts + [arm]: bpy.data.objects.remove(p)
        s.obj = out; s.M = np.array(M); return s
    def world(s, n): return Vector((s.M @ np.append(s.at(n), 1))[:3])
    def _refine(s, bm, F):
        mx, mz, my = F["m"]; my = -my
        def want(p):
            dm = math.hypot((p.x - mx) * .7, p.z - mz); front = p.y < my + .075
            if not front: return 1
            if abs(p.x - mx) < F["w"] * 1.5 and abs(p.z - mz) < .008: return .0011
            if dm < .05: return .0032
            if abs(p.z - F["b"]) < .055 and abs(p.x) < .1: return .0045
            return 1
        for _ in range(5):
            ed = [e for e in bm.edges if e.calc_length() > 1.35 * want((e.verts[0].co + e.verts[1].co) / 2)]
            if not ed: break
            bmesh.ops.subdivide_edges(bm, edges=ed, cuts=1, use_grid_fill=False); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
        fv = [v for v in bm.verts if v.co.y < my + .075 and F["c"] - .012 < v.co.z < F["b"] + .06 and abs(v.co.x) < .085]
        for _ in range(5): bmesh.ops.smooth_vert(bm, verts=fv, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    def _feel(s, co, F):
        f = s.f; mx, mz, my = F["m"]; my = -my; x, y, z = co[:, 0].copy(), co[:, 1].copy(), co[:, 2].copy(); front = smooth(-y, -my - .09, -my - .05); out = co.copy(); dx, dz = x - mx, z - mz
        op = f.get("open", 0); W = F["w"] * (1 + .25 * f.get("wide", 0) - .12 * op * (1 - f.get("wide", 0))); H = .046 * op; lens = np.sqrt(np.clip(1 - (dx / W) ** 2, 0, 1)); sm = f.get("smile", 0)
        if op:
            side = np.exp(-(dx / (W * 1.7)) ** 2); low = smooth(-dz, -.0004, .0012); chin = F["c"]; fade = smooth(z, chin - .05, chin - .004)
            drop = H * low * fade * front * (lens * np.exp(-(np.clip(-dz, 0, 1) / .02) ** 2) + side * (1 - np.exp(-(np.clip(-dz, 0, 1) / .02) ** 2)))
            up = H * .24 * smooth(dz, -.0004, .0012) * lens * np.exp(-(np.clip(dz, 0, 1) / .018) ** 2) * front
            out[:, 2] += up - drop; out[:, 1] += drop * .25
            band = np.exp(-(dz / .0016) ** 4) * smooth(1 - np.abs(dx) / W, 0, .12) * front; out[:, 1] += band * (.030 * min(1, op * 1.6)); s.mouth = (mx, mz, my, W, H)
        if sm:
            c = np.exp(-((np.abs(dx) - W) / .014) ** 2 - (dz / .016) ** 2) * front; out[:, 2] += c * .011 * sm; out[:, 0] += np.sign(dx) * c * .007 * sm; ck = np.exp(-((np.abs(dx) - W * 1.55) / .018) ** 2 - ((dz - .026) / .018) ** 2) * front; out[:, 1] -= ck * .006 * sm; out[:, 2] += ck * .004 * sm
        b = f.get("brow", 0)
        g = np.exp(-((z - F["b"]) / .013) ** 2) * front * smooth(.1 - np.abs(x), 0, .03); inn = np.clip(1 - np.abs(x) / .06, 0, 1)
        if f.get('worry'): out[:, 2] += g * .016 * f['worry'] * (inn - .45)
        if b > 0: out[:, 2] += g * .013 * b * (1 - .15 * inn)
        if b < 0: out[:, 2] += g * b * (.017 * inn - .005); out[:, 0] -= np.sign(x) * g * .004 * -b; out[:, 1] += g * b * .003
        w = f.get("eyes", 0)
        if w:
            for ex, ez in F["e"]:
                a, d = x - ex, z - ez; r = np.exp(-(a / .024) ** 2 - (d / .015) ** 2) * front; out[:, 2] += r * d * .95 * w; out[:, 0] += r * a * .22 * w
        return out
    def _teeth(s, F, o, arm):
        mx, mz, my, W, H = s.mouth; v, f = [], []; N = 13; r = kit.mat("teeth", (.88, .86, .80), .25, .5, coat=.4)
        for lo, hi, dd in ((-H * .47, H * .10, .0095), (-H * .93, -H * .53, .0115)) if s.f.get('clench') else ((-min(.011, H * .30), H * .06, .0095),) + (((-H * .92, -H * .92 + .0075, .012),) if H > .026 and s.f.get("low", 1) else ()):
            k0 = len(v)
            for i in range(N): t = (i / (N - 1) * 2 - 1); X = mx + t * W * .93; Y = max(my + dd + (t * t) * W * .55, max(s.front(X, mz + q) for q in (-.002, .001, .004, .008)) + .004); e = 1 - .7 * t * t; v += [(X, Y, mz + lo * e), (X, Y + .001, mz + hi)]
            f += [(k0 + 2 * i, k0 + 2 * i + 2, k0 + 2 * i + 3, k0 + 2 * i + 1) for i in range(N - 1)]
        q = kit.obj("teeth", kit.mesh("teeth", v, f), r); q.matrix_world = o.matrix_world; near = min(o.data.vertices, key=lambda p: (p.co - Vector((mx, my, mz + H * .3))).length)      # the teeth turn exactly as the lip above them does
        for e in near.groups: g = q.vertex_groups.new(name=o.vertex_groups[e.group].name); g.add(list(range(len(v))), e.weight, "REPLACE")
        m = q.modifiers.new("a", "ARMATURE"); m.object = arm; sd = q.modifiers.new("s", "SOLIDIFY"); sd.thickness = .002; return q
    def _hair(s, arm):
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{PLAIN}/hair-h3-{s.hair}.glb"); new = set(bpy.data.objects) - before; keep = [q for q in new if q.type == "MESH" and not q.name.startswith("Icosphere")]; m = kit.mat("hair", s.hair_col or (.016, .012, .010), .55, .45, sheen=.2)
        pass
        for q in keep:
            M = q.matrix_world.copy(); q.parent = None; q.matrix_world = M; [q.modifiers.remove(k) for k in list(q.modifiers)]
            if not q.vertex_groups: g = q.vertex_groups.new(name="Head"); g.add(list(range(len(q.data.vertices))), 1, "REPLACE")
            md = q.modifiers.new("a", "ARMATURE"); md.object = arm; q.data.materials.clear(); q.data.materials.append(m)
        for q in new - set(keep): bpy.data.objects.remove(q)
        return keep
    def _mat(s, base, mask):
        k = s.kit; K = s.x["kit"]; m = bpy.data.materials.new(s.name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; B = N["Principled BSDF"]
        n = lambda t, **p: (lambda q: ([setattr(q, a, b) for a, b in p.items()], q)[1])(N.new("ShaderNode" + t))
        def mth(op, a, b=None, cl=False):
            q = n("Math", operation=op, use_clamp=cl); [L.new(v, q.inputs[i]) if hasattr(v, "is_output") else setattr(q.inputs[i], "default_value", v) for i, v in enumerate((a, b)) if v is not None]; return q.outputs[0]
        def mix(t, a, b, mode="MIX"):
            q = n("Mix", data_type="RGBA", blend_type=mode); [L.new(v, q.inputs[i]) if hasattr(v, "is_output") else setattr(q.inputs[i], "default_value", v if i == 0 else (*v, 1)) for i, v in ((0, t), (6, a), (7, b))]; return q.outputs[2]
        def step(v, a, b): q = n("MapRange", clamp=True); L.new(v, q.inputs[0]); q.inputs[1].default_value, q.inputs[2].default_value = a, b; return q.outputs[0]
        at = lambda nm: n("Attribute", attribute_name=nm)
        tb = n("TexImage"); tb.image = base; tm = n("TexImage"); tm.image = mask; ms = n("SeparateColor"); L.new(tm.outputs[0], ms.inputs[0]); r = at("rest"); sx = n("SeparateXYZ"); L.new(r.outputs["Vector"], sx.inputs[0]); X, Y, Z = sx.outputs
        arm, hand, head = (at("w_" + q).outputs["Fac"] for q in ("arm", "hand", "head")); bw = n("RGBToBW"); L.new(tb.outputs[0], bw.inputs[0]); fold = mth("ADD", mth("MULTIPLY", bw.outputs[0], 1.1), .30)
        shirt, trim, shorts, socks, boots = k.get("shirt", (.7, .02, .02)), k.get("trim", (.9, .9, .9)), k.get("shorts", (.9, .9, .9)), k.get("socks", k.get("shirt", (.7, .02, .02))), k.get("boots", (.02, .02, .025))
        top = shirt; ax = mth("ABSOLUTE", X)
        if k.get("sleeves"): top = mix(step(arm, .45, .55), top, k["sleeves"])
        if k.get("stripes"): w = k.get("stripe_w", .075); top = mix(step(mth("ABSOLUTE", mth("SUBTRACT", mth("FRACT", mth("ADD", mth("DIVIDE", X, w * 2), .25 + 10)), .5)), .24, .26), top, k["stripes"])
        if k.get("hoops"): top = mix(step(mth("ABSOLUTE", mth("SUBTRACT", mth("FRACT", mth("DIVIDE", Z, .16)), .5)), .24, .26), top, k["hoops"])
        if k.get("half"): top = mix(step(X, -.002, .002), top, k["half"])
        if k.get("sash"): top = mix(mth("MULTIPLY", step(mth("ADD", X, mth("SUBTRACT", Z, 1.24)), -.055, -.05), step(mth("ADD", X, mth("SUBTRACT", Z, 1.24)), .055, .05)), top, k["sash"])
        # collar, cuffs, hem and side seams
        rad = mth("SQRT", mth("ADD", mth("MULTIPLY", X, X), mth("MULTIPLY", mth("SUBTRACT", Y, .015), mth("SUBTRACT", Y, .015)))); top = mix(mth("MULTIPLY", mth("MULTIPLY", step(Z, K["collarY"] - .07, K["collarY"] - .065), step(arm, .5, .4)), step(rad, .098, .094)), top, trim)
        low = mix(step(ax, .172, .176) if k.get("side") else 0.0, shorts, trim); leg = mix(step(Z, K["sockY"] - .05, K["sockY"] - .047), socks, trim); leg = mix(step(Z, K["sockY"] - .02, K["sockY"] - .017), leg, socks)
        c = mix(step(Z, K["bootY"] - .002, K["bootY"] + .002), boots, leg); c = mix(step(Z, K["sockY"] + .02, K["sockY"] + .03), c, low); body = mth("MAXIMUM", step(Z, K["hemY"] - .002, K["hemY"] + .002), step(arm, .4, .5)); c = mix(body, c, top); c = mix(1.0, c, comb(n, L, fold), "MULTIPLY")
        if k.get("num"): im = number(k["num"], k.get("num_col", (1, 1, 1))); c = s._decal(n, L, mth, mix, step, c, im, X, Y, Z, k.get("num_at", "back"), K)
        # what is cloth, what is skin, what is hair
        red = n("SeparateColor"); L.new(tb.outputs[0], red.inputs[0]); wrong = mth("MULTIPLY", step(mth("SUBTRACT", red.outputs[0], mth("MULTIPLY", red.outputs[1], 4.5)), .02, .05), step(head, .6, .4)); cloth = mth("MAXIMUM", ms.outputs[0], wrong)
        if s.long: cloth = mth("MAXIMUM", cloth, mth("MULTIPLY", step(arm, .2, .3), step(hand, .55, .45)))
        skin = tb.outputs[0]
        if s.skin: q = n("Mix", data_type="RGBA", blend_type="MULTIPLY"); q.inputs[0].default_value = 1; L.new(skin, q.inputs[6]); q.inputs[7].default_value = (*s.skin, 1); skin = mix(mth("SUBTRACT", 1.0, step(mth("SUBTRACT", red.outputs[0], red.outputs[2]), .03, .10)) if False else 1.0, skin, q.outputs[2])
        if s.hair_col and not s.hair: skin = mix(mth("MULTIPLY", ms.outputs[2], step(head, .4, .5)), skin, mix(1.0, comb(n, L, mth("ADD", mth("MULTIPLY", bw.outputs[0], 3.0), .4)), s.hair_col, "MULTIPLY"))
        F = FACE.get(s.head); wet = 0.0
        if s.f.get("open") and F:
            mx, mz, my, W, H = s.mouth; inb = mth("MULTIPLY", step(mth("ABSOLUTE", mth("SUBTRACT", Z, mz)), .0016, .0011), mth("MULTIPLY", step(mth("ABSOLUTE", mth("SUBTRACT", X, mx)), W, W * .96), step(Y, my + .06, my + .05))); skin = mix(inb, skin, (.075, .008, .008))
        c = mix(cloth, skin, c)
        if s.gloves: g = step(hand, .5, .62); c = mix(g, c, s.gloves); 
        L.new(c, B.inputs["Base Color"]); clo = mth("MAXIMUM", cloth, step(hand, .5, .62)) if s.gloves else cloth; isboot = mth("MULTIPLY", cloth, step(Z, K["bootY"] + .002, K["bootY"] - .002)); rough = mth("ADD", mth("ADD", mth("MULTIPLY", clo, .24), .46), mth("MULTIPLY", ms.outputs[2], .22)); rough = mth("SUBTRACT", rough, mth("MULTIPLY", isboot, .4)); L.new(rough, B.inputs["Roughness"])
        B.inputs["Specular IOR Level"].default_value = .38; L.new(mth("MULTIPLY", mth("SUBTRACT", 1.0, clo), .16), B.inputs["Subsurface Weight"]); B.inputs["Subsurface Radius"].default_value = (1, .35, .2); B.inputs["Subsurface Scale"].default_value = .012; L.new(mth("MULTIPLY", clo, .35), B.inputs["Sheen Weight"]); L.new(mth("ADD", mth("MULTIPLY", isboot, .5), mth("MULTIPLY", mth("SUBTRACT", 1.0, clo), .03)), B.inputs["Coat Weight"]); B.inputs["Coat Roughness"].default_value = .25
        # knit, and soft folds in the cloth
        w = n("TexNoise"); w.inputs["Scale"].default_value = 900; L.new(r.outputs["Vector"], w.inputs["Vector"]); w2 = n("TexNoise"); w2.inputs["Scale"].default_value = 6; w2.inputs["Detail"].default_value = 3; w2.inputs["Distortion"].default_value = 1.4; L.new(r.outputs["Vector"], w2.inputs["Vector"])
        b2 = n("Bump"); b2.inputs["Distance"].default_value = .02; L.new(mth("MULTIPLY", clo, .28), b2.inputs["Strength"]); L.new(w2.outputs[0], b2.inputs["Height"]); b1 = n("Bump"); b1.inputs["Distance"].default_value = .0006; b1.inputs["Strength"].default_value = .35; L.new(w.outputs[0], b1.inputs["Height"]); L.new(b2.outputs[0], b1.inputs["Normal"]); L.new(b1.outputs[0], B.inputs["Normal"]); return m
    def _decal(s, n, L, mth, mix, step, c, im, X, Y, Z, where, K):
        for w in ([where] if isinstance(where, str) else where):
            h, zc, sg, side = (.26, 1.20, 1, step(Y, -.01, .01)) if w == "back" else (.17, 1.22, 1, step(Y, .01, -.01)); wd = h * im.size[0] / im.size[1]; u = mth("ADD", mth("DIVIDE", mth("MULTIPLY", X, -1.0 if w == "back" else 1.0), wd), .5); v = mth("ADD", mth("DIVIDE", mth("SUBTRACT", Z, zc), h), .5); cb = n("CombineXYZ"); L.new(u, cb.inputs[0]); L.new(v, cb.inputs[1]); t = n("TexImage", extension="CLIP"); t.image = im; L.new(cb.outputs[0], t.inputs[0]); c = mix(mth("MULTIPLY", t.outputs[1], side), c, t.outputs[0])
        return c
_used = set()
def comb(n, L, v): q = n("CombineColor"); [L.new(v, q.inputs[i]) for i in range(3)]; return q.outputs[0]
def json_of(p):
    import struct; b = open(p, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; return json.loads(b[20:20 + n])
def number(t, col):
    from PIL import Image, ImageDraw, ImageFont
    f = ImageFont.truetype(os.environ.get("NUMFONT", FONT), 400); l, tp, r, b = f.getbbox(str(t)); p = 10; a = Image.new("L", (r - l + 2 * p, b - tp + 2 * p), 0); ImageDraw.Draw(a).text((p - l, p - tp), str(t), 255, f); q = np.asarray(a, np.float32)[::-1] / 255; im = bpy.data.images.new("num" + str(t), a.width, a.height, alpha=True, float_buffer=True); im.colorspace_settings.name = "Linear Rec.709"; px = np.ones((*q.shape, 4), np.float32); px[..., :3] = col; px[..., 3] = q; im.alpha_mode = "CHANNEL_PACKED"; im.pixels.foreach_set(px.ravel()); im.update(); im.pack(); return im
FONT = ""
