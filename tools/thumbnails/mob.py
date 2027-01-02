"""The six raiders of Football Raiders, posed for the camera.  python mob.py OUT.blend        (20 seconds)
They come as finished models standing with their arms out (CAST = the folder with badger, kitman, ref, tea, half .glb and doris/m.glb). The game's own rig (tools/royale/rig.py) gives them bones;
this adds where the joints are, what is stiff (bag, urn, card, flags, skirt) and one charging pose each. Each man is saved as one mesh looking along -y, feet at z = 0."""
import os, sys, json, math, numpy as np, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../royale"); import rig
from mathutils import Vector
from rig import V, rot, F32
def both(**k):                                                  # joints given once for his left are mirrored (x about 0)
    o = {}
    for n, p in k.items():
        if n in ("arm", "fore", "hand", "tip", "leg", "shin", "foot", "toe"): o[n + "L"] = list(p); o[n + "R"] = [-p[0], p[1], p[2]]
        else: o[n] = list(p)
    return o
A = 9
JOINTS = {
    "badger": dict(tall=1.80, joints=both(hips=(0, .28, -.33), chest=(0, .28, -.1), neck=(0, .27, .15), head=(0, .26, .2), top=(0, .26, .83), arm=(.31, .30, .1), fore=(.45, .30, -.02), hand=(.56, .28, -.14), tip=(.67, .25, -.34), leg=(.15, .27, -.42), shin=(.17, .27, -.56), foot=(.2, .27, -.68), toe=(.25, -.05, -.8)), stiff=dict(head=[(-A, -A, .205, A, A, A), (-A, -A, .09, A, .11, A)])),
    "kitman": dict(tall=1.98, joints=both(hips=(0, -.35, -.25), chest=(0, -.33, 0), neck=(0, -.42, .24), head=(0, -.47, .28), top=(0, -.5, .58), arm=(.24, -.33, .22), fore=(.42, -.31, .07), hand=(.58, -.32, -.09), tip=(.72, -.33, -.25), leg=(.14, -.32, -.33), shin=(.2, -.31, -.54), foot=(.24, -.32, -.72), toe=(.33, -.45, -.87)), stiff=dict(head=[(-.13, -A, .26, .13, -.43, .6)], chest=[(-A, -.20, -.45, A, A, A), (-A, -.40, .45, A, A, A), (-A, -.48, .605, A, A, A), (-A, -.285, -.1, -.5, A, A), (.5, -.285, .05, A, A, A)])),
    "ref": dict(tall=2.26, joints=dict(hips=(.05, .07, -.15), chest=(.05, .08, .05), neck=(.05, .07, .28), head=(.05, .05, .33), top=(.05, .08, .6), armR=(-.06, .09, .22), foreR=(-.18, .12, .04), handR=(-.31, .0, .17), tipR=(-.38, -.02, .25), armL=(.17, .1, .2), foreL=(.3, .13, .03), handL=(.43, .07, -.11), tipL=(.58, -.03, -.23), legR=(-.02, .07, -.25), shinR=(-.11, .06, -.47), footR=(-.17, .09, -.7), toeR=(-.28, -.02, -.83), legL=(.12, .07, -.25), shinL=(.21, .06, -.47), footL=(.29, .09, -.7), toeL=(.4, -.02, -.83)), stiff=dict(head=[(-.1, -A, .34, .2, A, A), (-.05, -A, .28, .15, -.01, .45)], handR=[(-A, -A, .09, -.3, A, A), (-A, -A, .3, -.16, A, A)])),
    "tea": dict(tall=1.86, joints=both(hips=(0, -.13, -.2), chest=(0, -.13, .1), neck=(0, -.13, .41), head=(0, -.13, .46), top=(0, -.13, .75), arm=(.29, -.05, .34), fore=(.46, -.06, .2), hand=(.62, -.15, .06), tip=(.8, -.2, -.08), leg=(.17, -.1, -.45), shin=(.2, -.1, -.58), foot=(.22, -.08, -.7), toe=(.32, -.25, -.83)), stiff=dict(head=[(-.16, -.3, .47, .16, .0, .76)], hips=[(-.48, -A, -.54, .48, A, -.06)], chest=[(-.45, .10, -.2, .45, A, A), (-.3, .0, .5, .45, A, A), (-.3, -.1, .68, .45, A, A)])),
    "half": dict(tall=2.12, joints=both(hips=(0, .13, -.25), chest=(0, .13, .1), neck=(0, .08, .45), head=(0, .04, .5), top=(0, .03, .77), arm=(.33, .15, .33), fore=(.52, .15, .07), hand=(.68, .02, -.15), tip=(.83, -.05, -.33), leg=(.16, .12, -.36), shin=(.2, .1, -.55), foot=(.25, .12, -.7), toe=(.37, -.03, -.82)), stiff=dict(head=[(-.14, -.2, .52, .14, .14, A)], chest=[(.15, .09, .5, A, A, A)], hips=[(-.33, -A, -.28, .33, A, -.05)])),
}
_moves = rig.moves; NOW = {}
rig.moves = lambda act, t, kind: NOW["q"]
def charge(name):
    """One moment each. Swing: minus is forward and up; out: away from his side."""
    r = lambda t, **k: {**_moves("run", t, None), **k}
    return {"half": r(.25, lean=.30, nod=-.12, turn=.12, armR=(-.75, 1.05), foreR=(-1.55, .75), armL=(-.55, 1.1), foreL=(-1.45, .7), look=0, lift=.02),
            "badger": r(.70, lean=.22, nod=.02, turn=-.1, armR=(-.25, 1.05), foreR=(-1.3, .8), armL=(-.3, .9), foreL=(-1.3, .5), look=.0, lift=.10),
            "doris": {**_moves("run", .25, "bag"), "lean": .22, "nod": -.1, "turn": .0, "armR": (.15, .95), "foreR": (-.15, .95), "prop": (-.35, .85), "armL": (-.6, .9), "foreL": (-1.5, .45), "lift": .03, "look": 0},
            "ref": r(.75, lean=.18, nod=-.12, turn=-.1, armR=(-.35, 2.0), foreR=(-.3, 2.9), armL=(.55, .6), foreL=(-.5, .55), look=.1, lift=.05),
            "tea": r(.22, lean=.12, nod=-.05, turn=.05, armR=(-.35, 1.5), foreR=(-.45, 2.15), armL=(-.35, 1.5), foreL=(-.45, 2.15), legR=(-.55, .08), legL=(.45, .08), lift=.05, look=0),
            "kitman": r(.72, lean=.16, nod=-.12, turn=-.12, look=0, lift=.05, armR=(.4, .5), foreR=(-.8, .35), armL=(-.9, .5), foreL=(-1.9, .2))}[name]
class Raider(rig.Raider):
    def __init__(self, src, name):
        import bmesh, mathutils; self.name = name; k = JOINTS.get(name) or json.load(open(HERE + "/../royale/cast.json"))[name]; self.C = {**k, "name": name}
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        bpy.ops.import_scene.gltf(filepath=src); self.o = o = next(q for q in bpy.data.objects if q.type == "MESH"); me = o.data; me.transform(o.matrix_world); o.parent = None; o.matrix_world = mathutils.Matrix(); bpy.context.view_layer.objects.active = o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(me); P = self.get(me)      # the file is cut along every seam of its picture: sew it up, or it tears
        J = {a: np.array(b, float) for a, b in k["joints"].items()}; lo = P[:, 2].min(); q = k["tall"] / (P[:, 2].max() - lo); mid = J["hips"] * V(1, 1, 0) + V(0, 0, lo); F = lambda p: np.stack([-(p - mid)[..., 1], (p - mid)[..., 0], (p - mid)[..., 2]], -1) * q; self.J = {a: F(b) for a, b in J.items()}; self.prop = np.zeros(len(P), bool); inn = lambda b: ((P >= np.array(b[:3])) & (P <= np.array(b[3:]))).all(1)
        for b in k.get("prop", []): self.prop |= inn(b)
        if k.get("brown"):                                      # what she carries is brown and her coat is not
            im = next(i for i in bpy.data.images if i.size[0] > 8); n = im.size; a = np.zeros(n[0] * n[1] * 4, F32); im.pixels.foreach_get(a); a = a.reshape(n[1], n[0], 4); L = np.zeros(len(me.loops), int); me.loops.foreach_get("vertex_index", L); uv = np.zeros(len(me.loops) * 2, F32); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2) % 1; c = np.zeros((len(P), 3), F32); c[L] = a[(uv[:, 1] * (n[1] - 1)).astype(int), (uv[:, 0] * (n[0] - 1)).astype(int), :3]
            for b in k["brown"]: self.prop |= inn(b) & (c[:, 1] > c[:, 2] * 1.05)
        self.raw = P; self.rest = F(P).astype(F32); me.vertices.foreach_set("co", self.rest.ravel())
        if self.prop.any(): bm.clear(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len({bool(self.prop[v.index]) for v in f.verts}) > 1 and (Vector(f.calc_center_median()) - Vector(self.J["handR"])).length > .16], context="FACES_ONLY"); bm.to_mesh(me)
        bm.free(); self.skeleton(); self.weigh(k.get("stiff", {}))
    def weigh(self, stiff):
        """Blender's own bone heat on a sealed copy of him, carried over to the real skin; what is stiff is stiff."""
        if not stiff: rig.Raider.weigh(self); return          # Doris: the rig already knows her
        from mathutils.kdtree import KDTree; o, a = self.o, self.arm; P = self.rest; self.names = names = [b[0] for b in self.bones]; c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c)
        r = c.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = self.C["tall"] / 90; [x.select_set(x is c) for x in bpy.context.scene.objects]; bpy.context.view_layer.objects.active = c; bpy.ops.object.modifier_apply(modifier="r")
        if "prop" in names: a.data.bones["prop"].use_deform = False
        a.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.parent_set(type="ARMATURE_AUTO"); Q = self.get(c.data); W = np.zeros((len(Q), len(names)), F32); g = {q.index: names.index(q.name) for q in c.vertex_groups if q.name in names}
        for v in c.data.vertices:
            for e in v.groups:
                if e.group in g: W[v.index, g[e.group]] = e.weight
        print("##", self.name, "no weight", int((W.sum(1) < .01).sum()), "of", len(Q)); t = KDTree(len(Q)); ok = W.sum(1) > .01; [t.insert(q, i) for i, q in enumerate(Q) if ok[i]]; t.balance(); X = np.zeros((len(P), len(names)), F32)
        for i, p in enumerate(P):
            for q, j, d in t.find_n(p, 6): X[i] += W[j] / (d + 4e-3)
        X /= X.sum(1, keepdims=True); bpy.data.objects.remove(c)
        for b, boxes in stiff.items():
            for q in boxes: on = ((self.raw >= np.array(q[:3])) & (self.raw <= np.array(q[3:]))).all(1); X[on] = 0; X[on, names.index(b)] = 1
        if self.prop.any(): X[self.prop] = 0; X[self.prop, names.index("prop")] = 1
        if not stiff: h = self.J["head"]; up = (P[:, 2] > h[2] + .02) & ~self.prop & (np.linalg.norm(P - (h + self.J["top"]) / 2, axis=1) < self.C.get("headed", .3) * self.C["tall"]); X[up] = 0; X[up, names.index("head")] = 1
        E = np.zeros(len(o.data.edges) * 2, int); o.data.edges.foreach_get("vertices", E); E = E.reshape(-1, 2); n = np.bincount(E.ravel(), minlength=len(P))[:, None] + 1e-9; soft = ~self.prop                  # and soft across the joins
        for _ in range(3): Y = np.zeros_like(X); np.add.at(Y, E[:, 0], X[E[:, 1]]); np.add.at(Y, E[:, 1], X[E[:, 0]]); X[soft] = (X * .5 + Y / n * .5)[soft]
        self.W = X / X.sum(1, keepdims=True)
def make(name, src, q):
    NOW["q"] = q; r = Raider(src, name); r.put("run", 0, -math.pi / 2); o, me = r.o, r.o.data; o.vertex_groups.clear(); o.name = me.name = name; me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); bpy.data.objects.remove(r.arm); me.use_fake_user = True; return me
if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True); D = os.environ["CAST"]
    done = [make(n, f"{D}/{n}.glb" if n != "doris" else f"{D}/doris/m.glb", charge(n)) for n in ("half", "badger", "doris", "ref", "tea", "kitman")]; bpy.ops.file.pack_all(); bpy.data.libraries.write(sys.argv[1], set(done), compress=True)
