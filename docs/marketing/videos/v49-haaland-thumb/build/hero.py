"""The hero: the game's human body (MakeHuman, CC0) turned into our tall blond number 9.
Stage by stage: import -> build shapes -> split parts -> pose -> face sculpt -> hair -> materials."""
import bpy, bmesh, os, sys, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import humanio

REC = "/home/user/Tierlist/.recordings/v49-haaland-thumb"
PLAIN = os.path.join(REC, "human_plain.glb")
PARTS = None
REST = {}   # mesh name -> rest positions in glTF metres (shapes + sculpt)


def conv(a):  # glTF (x, y, z) -> Blender (x, -z, y)
    a = np.asarray(a, dtype=np.float64)
    return np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1)


def mesh_co(me):
    v = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", v); return v.reshape(-1, 3)


def set_co(me, v):
    me.vertices.foreach_set("co", np.asarray(v, dtype=np.float64).reshape(-1)); me.update()


# Build shapes (the body's own morphs). Tall, long-limbed, broad, lean-muscular; a long square-jawed face.
SHAPES = dict(muscle=0.55, shoulders=0.75, legs=0.55, lean=0.15, neck=0.35,
              faceLong=0.8, faceSquare=0.45, jaw=0.6, chin=0.25, caucasian=0.9, cheeks=0.15, nose=0.0, eyes=-0.3, lips=-0.1)


SCULPT = []   # (centre xyz glTF m, radius m, move xyz m, mirror) gaussian move brushes on the face


def sculpt_field(ref, brushes):
    """A smooth move field: every brush moves points near its centre (gaussian falloff)."""
    d = np.zeros_like(ref)
    for c, r, mv, mir in brushes:
        for sx in ((1, -1) if mir else (1,)):
            cc = np.array([c[0] * sx, c[1], c[2]]); m = np.array([mv[0] * sx, mv[1], mv[2]])
            w = np.exp(-np.sum((ref - cc) ** 2, 1) / (r * r))
            d += w[:, None] * m
    return d


def load_body(weights=SHAPES, brushes=None):
    global PARTS
    brushes = SCULPT if brushes is None else brushes
    custom, shapes, extras = humanio.load(PLAIN, REC)
    PARTS = extras["human"]["parts"]
    arm = bpy.data.objects["Armature"]
    keep = {"Body.skin", "Body.body", "Body.tee", "Body.shoes06", "Body.brows"}
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o.data.name not in keep:
            bpy.data.objects.remove(o, do_unlink=True)
    objs = {}
    for o in [o for o in bpy.data.objects if o.type == "MESH"]:
        name = o.data.name; me = o.data; cu = custom[name]
        v = mesh_co(me); ref = conv(cu["POSITION"])
        s = (v.max(0) - v.min(0))[2] / (ref.max(0) - ref.min(0))[2]
        assert abs(v - ref * s).max() < 1e-3 * s, (name, abs(v - ref * s).max())
        a = cu["_ANCHOR"].astype(int); w = cu["_ANCHORW"]
        d = np.zeros_like(v)
        for n, k in weights.items():
            if k:
                sh = shapes[n]
                d += k * (sh[a[:, 0]] * w[:, 0:1] + sh[a[:, 1]] * w[:, 1:2] + sh[a[:, 2]] * w[:, 2:3])
        rg = cu["POSITION"] + d          # glTF metres, after the shapes
        rg = rg + sculpt_field(rg, brushes)
        set_co(me, conv(rg) * s)
        REST[name] = rg
        at = me.attributes.new("part", "INT", "POINT"); at.data.foreach_set("value", cu["_PART"][:, 0].astype(np.int32))
        zt = me.attributes.new("zone", "FLOAT", "POINT"); zt.data.foreach_set("value", cu["_ZONE"][:, 0].astype(np.float32))
        ot = me.attributes.new("orig", "INT", "POINT"); ot.data.foreach_set("value", np.arange(len(me.vertices), dtype=np.int32))
        objs[name] = o
    # joints follow the shapes
    jd = {}
    for sh in extras["human"]["shapes"]:
        k = weights.get(sh["name"], 0)
        if k:
            for b, dl in sh["joints"].items():
                jd[b] = jd.get(b, np.zeros(3)) + k * np.array(dl)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    sc = 1.0 / arm.scale[0]
    for eb in arm.data.edit_bones:
        if eb.name in jd:
            dv = Vector(conv(jd[eb.name]) * sc)
            eb.head += dv; eb.tail += dv
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm, objs, extras


def split_part(obj, names, newname):
    """A copy of obj holding only the verts whose part is in names."""
    ids = {PARTS.index(n) for n in names}
    o = obj.copy(); o.data = obj.data.copy(); o.name = newname
    bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    lay = bm.verts.layers.int["part"]
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[lay] not in ids], context="VERTS")
    bm.to_mesh(o.data); bm.free()
    return o


def dress(arm, objs):
    skin = split_part(objs["Body.skin"], ["skin.head", "skin.neck", "skin.hand", "skin.wrist", "skin.forearm", "skin.uparmLow",
                                          "skin.thighLow", "skin.knee", "skin.torso"], "Skin")
    solid = split_part(objs["Body.skin"], ["skin.torso", "skin.hips", "skin.thighTop", "skin.neck", "skin.thighLow"], "Solid")
    solid.hide_render = True
    eyes = split_part(objs["Body.body"], ["eyes"], "EyesOld")
    socks = split_part(objs["Body.body"], ["kit.socks"], "Socks")
    shirt = split_part(objs["Body.tee"], ["kit.tee"], "Shirt")
    shorts = split_part(objs["Body.tee"], ["kit.teeShorts"], "Shorts")
    boots = objs["Body.shoes06"]; boots.name = "Boots"
    brows = objs["Body.brows"]; brows.name = "Brows"
    for n in ("Body.skin", "Body.body", "Body.tee"):
        bpy.data.objects.remove(objs[n], do_unlink=True)
    return dict(solid=solid, skin=skin, eyes=eyes, socks=socks, shirt=shirt, shorts=shorts, boots=boots, brows=brows)


# ───────────────────────── pose: hands on hips ─────────────────────────
FINGERS = ("Index", "Middle", "Ring", "Little")


def _upd():
    bpy.context.view_layer.update()


def _rot_about(pb, q):
    """Turn a pose bone by quaternion q (armature space) about its own head."""
    M = pb.matrix.copy(); h = M.to_translation()
    pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ M
    _upd()


def _aim(pb, child, d):
    cur = (child.head - pb.head).normalized()
    _rot_about(pb, cur.rotation_difference(Vector(d).normalized()))


def pose(arm, P, out=0.0, curl=None, thumb=0.0):
    """Hands on hips, thumbs forward, fingers down the back of the hip (the reference photo).
    out: pushes both wrists away from the body (m). curl: finger -> 0..1.5. thumb: 0 open .. 1 closed."""
    curl = curl or {}
    pb = arm.pose.bones
    for b in pb:
        b.rotation_mode = "QUATERNION"; b.matrix_basis = Matrix.Identity(4)
    _upd()
    s = 1.0 / arm.matrix_world.to_scale()[0]
    X = Vector((1, 0, 0)); Y = Vector((0, 1, 0)); Z = Vector((0, 0, 1))  # he faces -Y, his left is +X
    def R(ax, deg): return Quaternion(ax, math.radians(deg))
    # trunk: chest up, a touch of lean back; head turned a little, chin up
    _rot_about(pb["Spine02"], R(X, -2.0)); _rot_about(pb["Spine01"], R(X, -2.5)); _rot_about(pb["Spine"], R(X, -3.0))
    hp = P.get("head_pitch", -5)   # + = chin down
    _rot_about(pb["neck"], R(X, hp * 0.4)); _rot_about(pb["neck"], R(Z, P.get("head_turn", -8) * 0.45))
    _rot_about(pb["Head"], R(X, hp * 0.6)); _rot_about(pb["Head"], R(Z, P.get("head_turn", -8) * 0.55)); _rot_about(pb["Head"], R(Y, P.get("head_tilt", 2)))
    for side, sg in (("Left", 1), ("Right", -1)):
        if "foot_x" in P:   # feet this far from the middle (m)
            up_, ft = pb[side + "UpLeg"], pb[side + "Foot"]
            want = Vector((sg * P["foot_x"] * s, ft.head.y, ft.head.z))
            _rot_about(up_, (ft.head - up_.head).normalized().rotation_difference((want - up_.head).normalized()))
        else:
            _rot_about(pb[side + "UpLeg"], R(Y, -sg * 2.5))
        _rot_about(pb[side + "Foot"], R(Y, sg * 2.5)); _rot_about(pb[side + "Foot"], R(Z, sg * 6))
    hipz = pb["LeftUpLeg"].head.z
    for side, sg in (("Left", 1), ("Right", -1)):
        sh, up, fo, ha = pb[side + "Shoulder"], pb[side + "Arm"], pb[side + "ForeArm"], pb[side + "Hand"]
        _rot_about(sh, R(Y, -sg * 4)); _rot_about(sh, R(Z, sg * 5))   # shoulders a bit up and back
        S = up.head.copy()
        l1 = (fo.head - up.head).length; l2 = (ha.head - fo.head).length
        Wt = Vector((sg * (0.150 + out) * s, P.get("wrist_y", -0.005) * s, hipz + P.get("wrist_z", 0.130) * s))
        dv = Wt - S; D = min(dv.length, (l1 + l2) * 0.999); dn = dv.normalized()
        a = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = math.sqrt(max(l1 * l1 - a * a, 0))
        pole = Vector((sg * 1.0, P.get("elbow_back", 0.55), 0.0))
        pole = (pole - dn * pole.dot(dn)).normalized()
        E = S + dn * a + pole * h
        _aim(up, fo, E - S)
        _aim(fo, ha, Wt - fo.head)
        sign = P["palm_sign"][side]
        def frame():
            mid, idx, lit = pb[side + "HandMiddle1"], pb[side + "HandIndex1"], pb[side + "HandLittle1"]
            a_ = (mid.head - ha.head).normalized(); b_ = (idx.head - lit.head).normalized()
            n_ = a_.cross(b_).normalized(); b_ = n_.cross(a_).normalized()
            return Matrix((a_, b_, n_)).transposed(), n_
        def hand_q():
            F0, n0 = frame()
            a1 = Vector((sg * P.get("fing_out", 0.10), 0.34, -0.93)).normalized()   # fingers: down the back of the hip
            pal = Vector((-sg * 0.97, -0.20, -0.10))                                  # palm onto the hip
            pal = (pal - a1 * pal.dot(a1)).normalized()
            n1 = pal * sign; b1 = n1.cross(a1).normalized()
            return (Matrix((a1, b1, n1)).transposed() @ F0.inverted()).to_quaternion()
        q = hand_q()
        f = (ha.head - fo.head).normalized()
        tw = Quaternion((q.w, *(f * Vector(q[1:4]).dot(f)))); tw.normalize()
        _rot_about(fo, Quaternion().slerp(tw, 0.65))
        _rot_about(ha, hand_q())
        _, ncur = frame(); palm_dir = ncur * sign
        kn = (pb[side + "HandIndex1"].head - pb[side + "HandLittle1"].head).normalized()
        spread = {"Index": 5, "Middle": 0, "Ring": -4, "Little": -9}
        for fgr in FINGERS:
            k = curl.get(fgr, 0.0)
            b0 = pb[f"{side}Hand{fgr}1"]
            _rot_about(b0, Quaternion(palm_dir, math.radians(spread[fgr] * sign * 1.0)))
            for i, ang in enumerate((38, 42, 28)):
                b = pb[f"{side}Hand{fgr}{i + 1}"]
                tip = (b.tail - b.head).normalized()
                q1 = Quaternion(kn, math.radians(ang * k)); q2 = Quaternion(kn, -math.radians(ang * k))
                if (q1 @ tip).dot(palm_dir) < (q2 @ tip).dot(palm_dir): q1 = q2
                _rot_about(b, q1)
        # thumb: forward along the waist; closes in towards the belly
        t_open = Vector((sg * 0.55, -0.72, -0.42)).normalized(); t_shut = Vector((-sg * 0.45, -0.80, -0.40)).normalized()
        tgt = t_open.lerp(t_shut, thumb).normalized()
        _aim(pb[side + "HandThumb1"], pb[side + "HandThumb2"], tgt)
        _aim(pb[side + "HandThumb2"], pb[side + "HandThumb3"], tgt.lerp(t_shut, 0.25 * thumb).normalized())
    # girth: thicker arms and neck (bone length kept: y scale 1); head and hands keep their own size
    ga, gn = P.get("arm_girth", 1.0), P.get("neck_girth", 1.0)
    for side in ("Left", "Right"):
        gf = P.get("fore_girth", ga)
        pb[side + "Arm"].scale = (ga, 1.0, ga); pb[side + "ForeArm"].scale = (gf / ga, 1.0, gf / ga)
        arm.data.bones[side + "Hand"].inherit_scale = "NONE" if (ga != 1.0 or gf != 1.0) else "FULL"
    pb["neck"].scale = (gn, 1.0, gn); arm.data.bones["Head"].inherit_scale = "NONE" if gn != 1.0 else "FULL"
    _upd()


def rest_palm_sign(arm, extras):
    pb = arm.pose.bones; out = {}
    for side, k in (("Left", "L"), ("Right", "R")):
        ha = pb[side + "Hand"]
        a_ = (pb[side + "HandMiddle1"].head - ha.head).normalized(); b_ = (pb[side + "HandIndex1"].head - pb[side + "HandLittle1"].head).normalized()
        out[side] = 1.0 if a_.cross(b_).dot(Vector(conv(extras["hands"][k]["palm"]))) > 0 else -1.0
    return out


def eval_co(obj):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    e = obj.evaluated_get(dg); me = e.to_mesh()
    v = mesh_co(me); M = np.array(obj.matrix_world)
    v = v @ M[:3, :3].T + M[:3, 3]
    tris = [(p.vertices[0], p.vertices[i], p.vertices[i + 1]) for p in me.polygons for i in range(1, len(p.vertices) - 1)]
    e.to_mesh_clear()
    return v, tris


class Fitter:
    """Sinks nothing: measures how far each piece of the hand is from the clothed body.
    The body under the cloth is a closed surface, so inside/outside is certain; the cloth's own
    thickness over it is added on top. Depth > 0 = the hand is inside the cloth."""
    def __init__(self, P):
        self.P = P; sk = P["skin"]
        names = [g.name for g in sk.vertex_groups]
        dom = []
        for v in sk.data.vertices:
            g = max(v.groups, key=lambda x: x.weight) if v.groups else None
            dom.append(names[g.group] if g else "")
        dom = np.array(dom)
        self.sets = {"palm": np.array([("Hand" in d and not any(f in d for f in FINGERS + ("Thumb",))) or "ForeArm" in d for d in dom])}
        for f in FINGERS + ("Thumb",):
            self.sets[f] = np.array([("Hand" + f) in d for d in dom])
        self.sets["all"] = np.array([("Hand" in d) for d in dom])
        self.trees = None

    def build_trees(self):
        from mathutils.bvhtree import BVHTree
        bv, bt = eval_co(self.P["solid"]); self.solid = BVHTree.FromPolygons([Vector(x) for x in bv], bt)
        self.cloth = []
        for body in (self.P["shirt"], self.P["shorts"]):
            cv, ct = eval_co(body); self.cloth.append(BVHTree.FromPolygons([Vector(x) for x in cv], ct))

    def sd(self, p):
        loc, nor, idx, dist = self.solid.find_nearest(Vector(p))
        return dist if (Vector(p) - loc).dot(nor) >= 0 else -dist

    def depth(self, which):
        sv, _ = eval_co(self.P["skin"]); worst = -9.0; n = 0
        for p in sv[self.sets[which]]:
            t = 0.0
            for tr in self.cloth:
                loc, nor, idx, dist = tr.find_nearest(Vector(p))
                if loc is not None and dist < 0.05: t = max(t, self.sd(loc))
            pen = t - self.sd(p)
            n += pen > 0; worst = max(worst, pen)
        return worst, n


def fit_hands(arm, P, clear=0.0012):
    F = Fitter(P)
    lo, hi = -0.04, 0.10
    for it in range(8):
        out = (lo + hi) / 2
        pose(arm, P, out); F.build_trees()
        if max(F.depth("palm")[0], F.depth("all")[0]) > -clear: lo = out
        else: hi = out
    out = hi; pose(arm, P, out); F.build_trees()
    curl = {}
    for f in FINGERS:
        best = 0.0
        for k in np.arange(0.0, 1.31, 0.1):
            c = dict(curl); c[f] = float(k); pose(arm, P, out, c)
            if F.depth(f)[0] > -clear * 0.5: break
            best = float(k)
        curl[f] = best
    th = 0.0
    for k in np.arange(0.0, 1.01, 0.1):
        pose(arm, P, out, curl, float(k))
        if F.depth("Thumb")[0] > -clear * 0.5: break
        th = float(k)
    pose(arm, P, out, curl, th)
    d, n = F.depth("all")
    print(f"FIT out={out*1000:.1f}mm curl={ {k: round(v,1) for k,v in curl.items()} } thumb={th:.1f}  deepest={d*1000:.2f}mm (negative = clear of the cloth)  verts inside={n}")
    P["fit"] = dict(out=out, curl=curl, thumb=th, deepest_mm=d * 1000, inside=int(n))


def build(stage=9, weights=None, brushes=None, posep=None):
    arm, objs, extras = load_body(weights or SHAPES, brushes)
    tris = [tuple(p.vertices) for p in objs["Body.skin"].data.polygons]
    P = dress(arm, objs)
    P["skin_rest"] = REST["Body.skin"]; P["skin_polys"] = tris; P["eyes_rest"] = REST["Body.body"]
    P["arm"] = arm; P["extras"] = extras
    P.update(posep or {})
    P["palm_sign"] = rest_palm_sign(arm, extras)
    fit_hands(arm, P)
    hb = arm.pose.bones["Head"]
    P["head_z"] = (arm.matrix_world @ hb.head).z + 0.09
    return P
