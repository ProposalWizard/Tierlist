"""A finished model file (.glb, one skin, any standing pose) becomes a raider.
   python tools/royale/rig.py <model.glb> <name in cast.json> <out folder> [--frames] [--sheet] [--glb]
Ties it to the one skeleton every raider has, gives it idle, run, hit, cheer and down, keeps red for the kit alone (the game turns red to blue for the other side), and writes:
  --frames  name-moves.png, one picture of every move, to look at          --sheet  man-name.png, for join.py
  --glb     name.glb for the 3D screens, small, with the moves in it
Where the joints are is read off a front and a side picture and written in cast.json, in the file's own numbers: +x is his left, -y is the way he looks."""
import sys, os, json, math
import numpy as np, bpy
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import clay
from clay import rot, F32
TAU = math.tau; V = lambda *a: np.array(a, float)
BONES = [("hips", None, "chest"), ("chest", "hips", "neck"), ("head", "chest", "top")] + [(b + s, p if p in ("hips", "chest") else p + s, e + s) for s in "RL" for b, p, e in (("arm", "chest", "fore"), ("fore", "arm", "hand"), ("hand", "fore", "tip"), ("leg", "hips", "shin"), ("shin", "leg", "foot"), ("foot", "shin", "toe"))] + [("prop", "handR", "propend")]
NOT_KIT = {"head", "handL", "handR", "footL", "footR", "prop"}
unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
def swing(a, b):   # the shortest turn from a to b
    a, b = unit(a), unit(b); c = float(a @ b); v = np.cross(a, b)
    if c < -0.9999: v = unit(np.cross(a, V(0, 1, 0))); return 2 * np.outer(v, v) - np.eye(3)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)
def away(sw, out, s): return rot(rx=out * s) @ rot(ry=sw) @ V(0, 0, -1)   # a limb hanging down, swung (forward is minus) and held out to its side
def moves(act, t, kind):
    """angles for one moment. x is forward, y his left, z up"""
    s, c = math.sin(t * TAU), math.cos(t * TAU); q = dict(lean=0.06, turn=0.0, tilt=0.0, lift=0.0, nod=0.0, look=0.0, flat=0.0, armR=(0.1, 0.35), foreR=(-0.4, 0.2), armL=(0.1, 0.35), foreL=(-0.7, 0.15), legR=(0.08, 0.1), shinR=(0.2, 0.06), legL=(-0.08, 0.1), shinL=(0.12, 0.06), prop=(0.0, 0.05), squash=0.0); bag = kind == "bag"
    if act == "idle": q.update(tilt=0.05 * s, lean=0.05 + 0.02 * c, nod=0.06 * s, look=0.35 * math.sin(t * TAU), prop=(0.06 * s, 0.08)); q.update(foreL=(-1.5 - 0.15 * abs(s), -0.5)) if bag else None
    elif act == "run":
        k = 0.8 if bag else 1.0; b = abs(c); q.update(lean=0.24, turn=0.22 * s, tilt=0.1 * c, lift=0.09 * b, nod=-0.14, squash=0.05 * (b - 0.5), legR=(-1.0 * s * k - 0.1, 0.08), legL=(1.0 * s * k - 0.1, 0.08), shinR=(-1.0 * s * k + 0.55 + 0.9 * max(0, c), 0.04), shinL=(1.0 * s * k + 0.55 + 0.9 * max(0, -c), 0.04), armL=(-1.0 * s, 0.4), foreL=(-1.0 * s - 1.3, 0.1), armR=(1.0 * s, 0.4), foreR=(1.0 * s - 1.3, 0.1))
        if bag: q.update(armR=(0.35 * s, 0.95), foreR=(0.3 * s - 0.3, 0.75), prop=(0.75 * s, 0.35 + 0.2 * c))
    elif act == "hit":   # 0 wound up, .4 lands, 1 follows through
        u = min(1, t / 0.4); v = max(0, (t - 0.4) / 0.6); u2 = u * u * (3 - 2 * u)
        if bag: q.update(lean=-0.22 + 0.62 * u2 - 0.12 * v, turn=-0.5 + 0.9 * u2, lift=0.1 * math.sin(u * math.pi), armR=(-3.5 + 2.2 * u2 + 0.5 * v, 0.35 - 0.2 * u2), foreR=(-3.9 + 2.5 * u2 + 0.5 * v, 0.2), prop=(-4.4 + 3.0 * u2 + 0.9 * v, 0.1), armL=(0.5 * u2 - 0.6, 0.9), foreL=(-0.6, 0.8), legR=(0.35 - 0.3 * u2, 0.12), shinR=(0.6 - 0.2 * u2, 0.05), legL=(-0.5, 0.12), shinL=(-0.05, 0.05))
        else: sw = 1.15 * (1 - u) - 1.35 * u * (1 - v * 0.55); q.update(lean=0.1 - 0.3 * u, lift=0.04 * u, turn=0.35 - 0.7 * u, armL=(-1.2 * u, 0.9), armR=(1.0 * u, 0.7), foreL=(-1.2 * u - 0.4, 0.8), foreR=(1.0 * u - 0.4, 0.6), legR=(sw, 0.05), shinR=(sw + 1.4 * (1 - u), 0.03), legL=(0.1, 0.1), shinL=(0.3, 0.05))
    elif act == "cheer":
        b = abs(s); q.update(lean=-0.08, lift=0.22 * b, squash=0.08 * (b - 0.5), tilt=0.1 * c, nod=-0.25, armL=(-2.9, 0.45 + 0.15 * c), foreL=(-3.0, 0.2 - 0.3 * c), armR=(-2.9, 0.45 - 0.15 * c), foreR=(-3.0, 0.2 + 0.3 * c), legR=(0.1, 0.3), shinR=(0.5 * b + 0.15, 0.25), legL=(-0.1, 0.3), shinL=(0.5 * b + 0.05, 0.25))
        if bag: q.update(armR=(-2.5, 0.95 - 0.1 * c), foreR=(-2.6, 0.9), prop=(-2.7 + 0.5 * s, 0.9 + 0.2 * c))
    elif act == "down": q.update(flat=1.0, lean=0, armL=(-2.6, 0.7), foreL=(-2.9, 0.6), armR=(-2.2, 0.8), foreR=(-2.5, 0.9), legR=(-0.2, 0.3), shinR=(0.3, 0.2), legL=(0.1, 0.3), shinL=(0.5, 0.2), prop=(-2.2, 1.0))
    return q

class Raider:
    def __init__(self, src, name):
        self.C = C = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cast.json")))[name]; self.name = name; clay.reset(); bpy.ops.import_scene.gltf(filepath=src); ms = [o for o in bpy.context.scene.objects if o.type == "MESH"]
        for o in bpy.context.scene.objects: o.select_set(o in ms)
        bpy.context.view_layer.objects.active = ms[0]; (bpy.ops.object.join() if len(ms) > 1 else None); self.o = o = ms[0]; me = o.data
        P = self.get(me); M = np.array(o.matrix_world); P = P @ M[:3, :3].T + M[:3, 3]; lo, hi = P.min(0), P.max(0); J = {k: np.array(v, float) for k, v in C["joints"].items()}; k = C["tall"] / (hi[2] - lo[2]); mid = (J["hips"] + 0) * V(1, 1, 0); T = lambda p: (lambda q: np.stack([-q[..., 1], q[..., 0], q[..., 2]], -1))((p - mid - V(0, 0, lo[2])) * k)   # he looks along x
        raw = P; self.J = {a: T(b) for a, b in J.items()}; self.rest = T(P).astype(F32); o.parent = None; o.matrix_world = __import__("mathutils").Matrix(); me.vertices.foreach_set("co", self.rest.ravel())
        self.prop = np.zeros(len(P), bool)
        for b in C.get("prop", []): self.prop |= ((raw >= np.array(b[:3])) & (raw <= np.array(b[3:]))).all(1)
        if C.get("brown"):   # what he carries is brown and his coat is not
            im = next(i for i in bpy.data.images if i.size[0] > 8); n = im.size; a = np.zeros(n[0] * n[1] * 4, F32); im.pixels.foreach_get(a); a = a.reshape(n[1], n[0], 4); L = np.zeros(len(me.loops), int); me.loops.foreach_get("vertex_index", L); uv = np.zeros(len(me.loops) * 2, F32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2) % 1; c = np.zeros((len(P), 3), F32); c[L] = a[(uv[:, 1] * (n[1] - 1)).astype(int), (uv[:, 0] * (n[0] - 1)).astype(int), :3]
            for b in C["brown"]: self.prop |= ((raw >= np.array(b[:3])) & (raw <= np.array(b[3:]))).all(1) & (c[:, 1] > c[:, 2] * 1.05)
        # the weld between what he carries and his coat would stretch: cut it
        F = [tuple(p.vertices) for p in me.polygons]; mixed = [i for i, f in enumerate(F) if self.prop[list(f)].any() and not self.prop[list(f)].all() and np.linalg.norm(self.rest[list(f)].mean(0) - self.J["handR"]) > 0.16]
        import bmesh; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in mixed], context="FACES_ONLY"); bm.verts.ensure_lookup_table(); seen = set(); crumbs = []
        for v in bm.verts:
            if v in seen: continue
            isle, todo = [], [v]; seen.add(v)
            while todo: w = todo.pop(); isle.append(w); [(seen.add(x), todo.append(x)) for e in w.link_edges for x in [e.other_vert(w)] if x not in seen]
            if len(isle) < 90 and (self.prop[isle[0].index] or len(isle) < 12): crumbs += isle
        keep = np.ones(len(P), bool); keep[[v.index for v in crumbs]] = False; bmesh.ops.delete(bm, geom=crumbs, context="VERTS"); self.rest = self.rest[keep]; self.prop = self.prop[keep]; bm.to_mesh(me); bm.free(); self.skeleton(); self.weigh(); self.kit()
    get = staticmethod(lambda me: (lambda a: (me.vertices.foreach_get("co", a), a.reshape(-1, 3))[1])(np.zeros(len(me.vertices) * 3, F32)))
    def skeleton(self):
        A = bpy.data.armatures.new("raider"); self.arm = a = bpy.data.objects.new("raider", A); bpy.context.scene.collection.objects.link(a); bpy.context.view_layer.objects.active = a; bpy.ops.object.mode_set(mode="EDIT")
        self.bones = [b for b in BONES if b[0] in self.J and b[2] in self.J]
        for n, p, e in self.bones: b = A.edit_bones.new(n); b.head = self.J[n]; b.tail = self.J[e]; b.parent = A.edit_bones[p] if p else None
        bpy.ops.object.mode_set(mode="OBJECT"); self.R0 = {b.name: np.array(b.matrix_local)[:3, :3] for b in A.bones}
    def weigh(self):
        """nearest bone on a sealed copy of him, softened along the skin, then carried over to the real skin; what he carries is stiff"""
        o, a = self.o, self.arm; c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); P = self.rest
        if self.prop.any(): import bmesh; bm = bmesh.new(); bm.from_mesh(c.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(self.prop)[0]], context="VERTS"); bm.to_mesh(c.data); bm.free()
        r = c.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = self.C["tall"] / 75
        for x in bpy.context.scene.objects: x.select_set(x is c)
        bpy.context.view_layer.objects.active = c; bpy.ops.object.modifier_apply(modifier="r"); names = [b[0] for b in self.bones]; Q = self.get(c.data); k = self.C["tall"] / 1.62
        fat = dict(hips=0.27, chest=0.27, head=0.22, arm=0.1, fore=0.09, hand=0.08, leg=0.085, shin=0.075, foot=0.09, prop=1e-3); D = np.stack([self.far(Q, self.J[n], self.J[e]) / (self.C.get("fat", {}).get(n.rstrip("RL"), fat[n.rstrip("RL")]) * k) for n, _, e in self.bones], 1); W = np.eye(len(names), dtype=F32)[D.argmin(1)]
        E = np.zeros(len(c.data.edges) * 2, int); c.data.edges.foreach_get("vertices", E); E = E.reshape(-1, 2); n = np.bincount(E.ravel(), minlength=len(Q))[:, None] + 1e-9   # soft where two meet, along the skin only
        for _ in range(14): X = np.zeros_like(W); np.add.at(X, E[:, 0], W[E[:, 1]]); np.add.at(X, E[:, 1], W[E[:, 0]]); W = W * 0.4 + X / n * 0.6
        from mathutils.kdtree import KDTree; t = KDTree(len(Q)); [t.insert(q, i) for i, q in enumerate(Q)]; t.balance(); X = np.zeros((len(P), len(names)), F32)
        for i, p in enumerate(P):
            for q, j, d in t.find_n(p, 4): X[i] += W[j] / (d + 1e-3)
        bare = X.sum(1) < 1e-6; seg = np.stack([self.far(P, self.J[n], self.J[e]) for n, _, e in self.bones], 1); X[bare] = np.eye(len(names))[seg[bare].argmin(1)]
        # a big soft head is one thing: nothing but the head pulls it
        h = self.J["head"]; up = np.clip((P[:, 2] - h[2]) / (0.06 * self.C["tall"]), 0, 1) * (np.linalg.norm(P - (h + self.J["top"]) / 2, axis=1) < self.C.get("headed", 0.3) * self.C["tall"]); X /= X.sum(1, keepdims=True); X = X * (1 - up[:, None]); X[:, names.index("head")] += up
        if self.prop.any(): X[self.prop] = 0; X[self.prop, names.index("prop")] = 1
        keep = np.argsort(-X, 1)[:, :4]; Y = np.zeros_like(X); np.put_along_axis(Y, keep, np.take_along_axis(X, keep, 1), 1); self.W = Y / Y.sum(1, keepdims=True); bpy.data.objects.remove(c); self.names = names; o.vertex_groups.clear()
        for j, n in enumerate(names):
            g = o.vertex_groups.new(name=n)
            for i in np.nonzero(self.W[:, j] > 0.004)[0]: g.add([int(i)], float(self.W[i, j]), "REPLACE")
    @staticmethod
    def far(P, a, b): d = b - a; t = np.clip(((P - a) @ d) / max(d @ d, 1e-9), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)
    def kit(self):
        """red is the kit's alone: a red nose, a brick and a boot are pulled back under the line where gl.ts starts to turn red into blue"""
        me = self.o.data; im = next((i for i in bpy.data.images if i.size[0] > 8), None); self.tex = None
        if im is None: return
        n = im.size[0]; a = np.zeros(n * im.size[1] * 4, F32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], n, 4); top = self.W.argmax(1); uv = me.uv_layers.active.data; m = Image.new("L", (n, im.size[1])); d = ImageDraw.Draw(m)
        for p in me.polygons:
            if sum(self.names[top[v]] in NOT_KIT for v in p.vertices) * 2 > len(p.vertices): d.polygon([(uv[l].uv[0] * n, uv[l].uv[1] * im.size[1]) for l in p.loop_indices], fill=255, outline=255)
        q = np.array(m) > 0; s = lambda c: np.where(c <= 0.0031, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055); x = a[..., :3]; g = np.maximum(x[..., 1], np.where(q, x[..., 0] * 0.66, 0)); x[..., 1] = g; x[..., 2] = np.where(q, np.maximum(x[..., 2], np.minimum(x[..., 0] * 0.55, g)), x[..., 2]); im.pixels.foreach_set(a.ravel()); im.update(); im.pack(); self.tex = im
        for mt in me.materials:
            b = mt.node_tree.nodes.get("Principled BSDF"); b.inputs["Roughness"].default_value = 0.78; b.inputs["Specular IOR Level"].default_value = 0.3
    def pose(self, act, t, yaw=0.0):
        """where every bone is: name -> (turn, place)"""
        q = moves(act, t, self.C.get("act")); J = self.J; out = {}; Y = rot(rz=yaw); body = Y @ (rot(ry=-math.pi / 2 * 0.95) if q["flat"] else np.eye(3)); up = V(0, 0, 1); stand = swing(J["neck"] - J["hips"], unit(up + 0.25 * unit(J["neck"] - J["hips"])))
        B = body @ rot(rz=q["turn"] * 0.5) @ rot(ry=q["lean"] * 0.5, rx=q["tilt"]) @ stand; C_ = body @ rot(rz=q["turn"]) @ rot(ry=q["lean"], rx=q["tilt"] * 0.4) @ stand; H = body @ rot(rz=q["look"] - q["turn"] * 0.3) @ rot(ry=q["nod"] + q["lean"] * 0.3) @ swing(J["top"] - J["head"], up)
        out["hips"] = (B, V(0, 0, 0)); at = lambda p, c: out[p][1] + out[p][0] @ (J[c] - J[p]); out["chest"] = (C_, at("hips", "chest")); out["head"] = (H, out["chest"][1] + C_ @ (J["head"] - J["chest"]))
        for s, m in (("R", -1), ("L", 1)):
            for n, p, e, base in (("arm", "chest", "fore", C_), ("fore", "arm", "hand", C_), ("leg", "hips", "shin", body @ rot(rz=q["turn"] * 0.2)), ("shin", "leg", "foot", body)):
                par = p if p in ("hips", "chest") else p + s; out[n + s] = (base @ stand.T @ swing(J[e + s] - J[n + s], away(*q[n + s], m)) if base is C_ else base @ swing(J[e + s] - J[n + s], away(*q[n + s], m)), at(par, n + s))
            out["hand" + s] = (out["fore" + s][0], at("fore" + s, "hand" + s)); sh = q["shin" + s][0]; toe = unit((J["toe" + s] - J["foot" + s]) * V(1, 1, 1)); out["foot" + s] = (body @ rot(ry=max(0, sh) * 0.75 if act == "run" else 0) @ swing(toe * V(1, 1, 0), V(1, m * 0.18, 0)), at("shin" + s, "foot" + s))
        if "prop" in J: out["prop"] = (body @ rot(rz=q["turn"]) @ swing(J["propend"] - J["prop"], away(*q["prop"], -1)), at("handR", "prop"))
        low = min((out[b][1] + out[b][0] @ (J[e] - J[b]))[2] - J[e][2] for b, e in (("footR", "toeR"), ("footL", "toeL"))); low = min([low] + [out["foot" + s][1][2] - J["foot" + s][2] for s in "RL"]); up_ = (0.3 * self.C["tall"] * 0.55 if q["flat"] else -low) + q["lift"] * self.C["tall"] * 0.55
        mv = V(0, 0, up_) + (Y @ V(0.45 * self.C["tall"], 0, 0) if q["flat"] else 0); return {k: (r, p + mv) for k, (r, p) in out.items()}, q["squash"]
    def put(self, act, t, yaw=0.0):
        """the skin in that pose"""
        B, sq = self.pose(act, t, yaw); X = np.zeros_like(self.rest)
        for j, n in enumerate(self.names): r, p = B[n]; X += self.W[:, j:j + 1] * ((self.rest - self.J[n]) @ r.T + p).astype(F32)
        X[:, 2] *= 1 + sq; self.o.data.vertices.foreach_set("co", X.ravel()); self.o.data.update()
    def shot(self, w, h, samples=10):
        """his picture, and then once more in black and white to know where the kit is"""
        clay.snap("/tmp/rig.png", samples); a = np.array(Image.open("/tmp/rig.png").convert("RGBA")).astype(F32); me = self.o.data; old = list(me.materials)
        if "bw" not in bpy.data.materials:
            m = bpy.data.materials.new("bw"); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new("ShaderNodeEmission"); c = t.nodes.new("ShaderNodeAttribute"); c.attribute_name = "Kit"; u = t.nodes.new("ShaderNodeOutputMaterial"); t.links.new(c.outputs["Color"], e.inputs[0]); t.links.new(e.outputs[0], u.inputs[0])
            at = me.color_attributes.new("Kit", "FLOAT_COLOR", "POINT"); k = np.array([self.names[j] not in NOT_KIT for j in self.W.argmax(1)], F32); at.data.foreach_set("color", np.repeat(k, 4))
        for i in range(len(old)): me.materials[i] = bpy.data.materials["bw"]
        v = bpy.context.scene.view_settings; was = v.view_transform, v.look, v.exposure; v.view_transform = "Raw"; v.look = "None"; v.exposure = 0; C = bpy.context.scene.cycles; C.use_denoising = False; clay.snap("/tmp/rig2.png", 4); C.use_denoising = True; v.view_transform = was[0]; v.look = was[1]; v.exposure = was[2]
        for i, m in enumerate(old): me.materials[i] = m
        k = np.array(Image.open("/tmp/rig2.png").convert("RGBA"))[..., 0] / 255; x = a[..., :3]; x[:] = x + (x - x.mean(-1, keepdims=True)) * 0.22; x[:] = np.clip(x * 1.1, 0, 255); g = np.where(k < 0.5, np.maximum(x[..., 1], x[..., 0] * 0.635), x[..., 1]); x[..., 1] = g; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
    def sheet(self, out, ppu=72):
        FR = [("run", i / 6) for i in range(6)] + [("hit", 0.0), ("hit", 0.4), ("hit", 1.0), ("idle", 0.0), ("cheer", 0.25), ("down", 0.0)]; DIRS = [math.pi / 4, 0, -math.pi / 4, -math.pi / 2, -math.pi * 3 / 4]; W, H, SS = 232, 236, 2; im = Image.new("RGBA", (W * 12, H * 5)); clay.camera(W * SS, H * SS, max(W, H) / ppu, (0, 0, 56 / math.cos(math.radians(40)) / ppu))
        for j, yaw in enumerate(DIRS):
            for i, (a, t) in enumerate(FR): self.put(a, t, yaw); im.paste(self.shot(W, H), (i * W, j * H))
            print("row", j, flush=True); im.save(f"{out}/man-{self.name}.png")
    def frames(self, out):
        L = [("idle", 0.0), ("idle", 0.25)] + [("run", i / 6) for i in range(6)] + [("hit", 0.0), ("hit", 0.2), ("hit", 0.4), ("hit", 1.0), ("cheer", 0.0), ("cheer", 0.25), ("cheer", 0.75), ("down", 0.0)]; im = Image.new("RGBA", (8 * 300, 600), (108, 160, 74, 255)); clay.camera(300, 300, 3.0, (0, 0, 0.9))
        for i, (a, t) in enumerate(L): self.put(a, t, math.pi / 4 + 0.35); im.alpha_composite(self.shot(300, 300, 6), (i % 8 * 300, i // 8 * 300))
        im.convert("RGB").save(f"{out}/{self.name}-moves.png")
    def glb(self, out, tris=7000, px=512):
        """small enough for a phone"""
        from mathutils import Matrix; o, a = self.o, self.arm; o.data.vertices.foreach_set("co", self.rest.ravel()); o.data.update(); n = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if n > tris: d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / n; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="d")
        if self.tex: self.tex.scale(px, px); self.tex.pack()
        o.parent = a; m = o.modifiers.new("a", "ARMATURE"); m.object = a; a.animation_data_create(); R = {b: self.R0[b] for b in self.names}; par = {b: p for b, p, _ in self.bones}
        for pb in a.pose.bones: pb.rotation_mode = "QUATERNION"; pb.bone.use_deform = True
        for act, N, T in (("idle", 24, 2.4), ("run", 12, 0.62), ("hit", 10, 0.6), ("cheer", 14, 0.9), ("down", 1, 0.1)):
            A = bpy.data.actions.new(act); a.animation_data.action = A; last = {}
            for i in range(N + 1):
                B, _ = self.pose(act, i / N * (1 if act != "down" else 0)); f = 1 + i / N * T * 24; world = {b: (B[b][0] @ R[b], B[b][1]) for b in self.names}
                for b in self.names:
                    Rw, Pw = world[b]; p = par[b]; Rr, Pr = R[b], self.J[b]
                    if p: Rp, Pp = world[p]; L = Rp.T @ Rw; l = Rp.T @ (Pw - Pp); L0 = R[p].T @ Rr; l0 = R[p].T @ (Pr - self.J[p])
                    else: L, l, L0, l0 = Rw, Pw, Rr, Pr
                    pb = a.pose.bones[b]; q = Matrix((L0.T @ L).tolist()).to_quaternion(); q = -q if b in last and last[b].dot(q) < 0 else q; last[b] = q.copy(); pb.rotation_quaternion = q; pb.location = (L0.T @ (l - l0)).tolist(); pb.keyframe_insert("rotation_quaternion", frame=f); pb.keyframe_insert("location", frame=f)
            tr = a.animation_data.nla_tracks.new(); tr.name = act; st = tr.strips.new(act, 1, A); tr.mute = True; a.animation_data.action = None
        for t in a.animation_data.nla_tracks: t.mute = False
        for x in bpy.context.scene.objects: x.select_set(x in (o, a))
        bpy.ops.export_scene.gltf(filepath=f"{out}/{self.name}.glb", use_selection=True, export_animation_mode="NLA_TRACKS", export_image_format="WEBP", export_image_quality=82, export_yup=True, export_optimize_animation_size=True); print("glb", os.path.getsize(f"{out}/{self.name}.glb") // 1024, "KB")
if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x[:2] != "--"]; r = Raider(a[0], a[1]); os.makedirs(a[2], exist_ok=True)
    if "--frames" in sys.argv: r.frames(a[2])
    if "--sheet" in sys.argv: r.sheet(a[2])
    if "--glb" in sys.argv: r.glb(a[2])
