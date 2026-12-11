"""Dele's body for the v50 thumbnails: the v49 hero body (MakeHuman, CC0), new shapes, an open
mouth (jaw turned about its hinge, lips cut apart), and poses built from aim + two-bone reach:
  B  the hand-over-eye celebration (upside-down OK ring round the left eye, right arm out pointing)
  C  the Palace volley (right foot meets the ball at knee height, body leaning away)
  plus simple poses for the out-of-focus players (baked to still meshes with bake()).
Everything here works in the armature's own space: Z up, he faces -Y, his left is +X."""
import bpy, bmesh, os, sys, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion
V49 = "/home/user/Tierlist/docs/marketing/videos/v49-haaland-thumb/build"
sys.path.insert(0, V49)
import hero  # noqa: E402

FINGERS = ("Index", "Middle", "Ring", "Little")
X = Vector((1, 0, 0)); Y = Vector((0, 1, 0)); Z = Vector((0, 0, 1))


def R(ax, deg): return Quaternion(ax, math.radians(deg))


# ───────────── the face: jaw open (glTF rest metres: y up, z forward) ─────────────
# The jaw is placed on the plain body (the landmarks are for it), then the same turn is
# applied to the shaped body about a hinge moved by the shapes.
JAW = dict(angle=0.0, pivot=(1.650, 0.020), slit=1.6331, mouth_w=0.03, corner=1.0)
TEETH = {}
BASE = {}   # vertex count -> plain (unshaped) glTF positions, for every mesh in the file


def _load_base():
    if BASE: return
    import humanio
    g = humanio.Glb(hero.PLAIN)
    for m in g.j["meshes"]:
        if m["name"] == "Shapes": continue
        pr = m["primitives"][0]
        a = g.acc(pr["attributes"]["POSITION"]); BASE[len(a)] = a
        if m["name"] == "Body.body":   # the teeth: each row moves whole (upper stays, lower goes with the jaw)
            part = g.acc(pr["attributes"]["_PART"])[:, 0].astype(int)
            I = g.acc(pr["indices"]).astype(int).reshape(-1, 3)
            par = np.arange(len(a))
            def find(i):
                while par[i] != i: par[i] = par[par[i]]; i = par[i]
                return i
            for t in I:
                if part[t[0]] == 15:
                    r0 = find(t[0]); par[find(t[1])] = r0; par[find(t[2])] = r0
            teeth = np.where(part == 15)[0]
            roots = np.array([find(i) for i in teeth])
            w = np.zeros(len(a))
            for r in np.unique(roots):
                ids = teeth[roots == r]
                w[ids] = 1.0 if a[ids, 1].mean() < JAW["slit"] else 0.0
            TEETH[len(a)] = (teeth, w[teeth])


def jaw_weight(b):
    y, z, x = b[:, 1], b[:, 2], b[:, 0]
    w = np.clip((JAW["slit"] - y) / 0.0015, 0, 1)                 # below the lip line
    w *= np.clip((z - 0.0) / 0.05, 0, 1)                          # the front of the face
    w *= np.clip((y - 1.525) / 0.045, 0, 1)                       # fades into the neck
    w *= np.clip((0.085 - np.abs(x)) / 0.03, 0, 1)                # not the ears
    return w


def jaw_field(ref):
    a = math.radians(JAW["angle"])
    if not a or len(ref) not in BASE: return np.zeros_like(ref)
    b = BASE[len(ref)]
    w = jaw_weight(b)
    if len(ref) in TEETH:
        ids, tw = TEETH[len(ref)]; w[ids] = tw
    sel = w > 0.5
    off = (ref[sel] - b[sel]).mean(0) if sel.any() else np.zeros(3)
    py, pz = JAW["pivot"][0] + off[1], JAW["pivot"][1] + off[2]
    y, z, x = ref[:, 1], ref[:, 2], ref[:, 0]
    dy, dz = y - py, z - pz
    ny = py + dy * math.cos(a) - dz * math.sin(a)
    nz = pz + dy * math.sin(a) + dz * math.cos(a)
    d = np.zeros_like(ref); d[:, 1] = (ny - y) * w; d[:, 2] = (nz - z) * w
    # the corners of the mouth pull wide and back a little when shouting
    by, bz, bx = b[:, 1], b[:, 2], b[:, 0]
    cw = np.exp(-(((np.abs(bx) - 0.024) / 0.012) ** 2) - ((by - JAW["slit"]) / 0.008) ** 2) * (bz > 0.08) * JAW["corner"]
    d[:, 0] += np.sign(bx) * cw * 0.004 * (a / 0.3); d[:, 2] -= cw * 0.004 * (a / 0.3)
    return d


_orig_field = hero.sculpt_field


def field(ref, brushes):
    return _orig_field(ref, brushes) + jaw_field(ref)


hero.sculpt_field = field


def cut_lips(skin, nverts):
    """Open the mouth: remove any skin faces that join upper and lower lip (plain-body coords)."""
    b = BASE[nverts]
    bm = bmesh.new(); bm.from_mesh(skin.data)
    ol = bm.verts.layers.int["orig"]; s = JAW["slit"]; mw = JAW["mouth_w"]
    kill = []
    for f in bm.faces:
        ps = [b[v[ol]] for v in f.verts]
        ys = [p[1] for p in ps]
        if min(ys) < s < max(ys) and all(abs(p[0]) < mw for p in ps) and all(p[2] > 0.125 for p in ps):
            kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context="FACES_ONLY")
    bm.to_mesh(skin.data); bm.free()
    return len(kill)


# ───────────── build ─────────────
def build(shapes, brushes=(), jaw=0.0):
    JAW["angle"] = jaw; _load_base()
    arm, objs, extras = hero.load_body(shapes, list(brushes))
    teeth = None
    try:
        teeth = hero.split_part(objs["Body.body"], ["teeth"], "Teeth")
        if len(teeth.data.vertices) == 0:
            bpy.data.objects.remove(teeth, do_unlink=True); teeth = None
    except Exception as e:
        print("no teeth", e)
    P = hero.dress(arm, objs)
    P["teeth"] = teeth
    P["skin_rest"] = hero.REST["Body.skin"]; P["eyes_rest"] = hero.REST["Body.body"]
    P["arm"] = arm; P["extras"] = extras
    P["palm_sign"] = hero.rest_palm_sign(arm, extras)
    if jaw:
        print("lip faces cut", cut_lips(P["skin"], len(P["skin_rest"])))
    return P


# ───────────── posing tools ─────────────
def upd(): bpy.context.view_layer.update()


def rot_about(pb, q):
    M = pb.matrix.copy(); h = M.to_translation()
    pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ M
    upd()


def aim(pb, child_head, d):
    cur = (child_head - pb.head).normalized()
    rot_about(pb, cur.rotation_difference(Vector(d).normalized()))


def reset(arm):
    for b in arm.pose.bones:
        b.rotation_mode = "QUATERNION"; b.matrix_basis = Matrix.Identity(4); b.scale = (1, 1, 1)
    upd()


def S(arm): return 1.0 / arm.matrix_world.to_scale()[0]   # metres -> armature units


def two_bone(a, b, c, target, pole):
    """Bones a (root) and b, end at c.head: put c.head on target, middle joint towards pole."""
    Sx = a.head.copy(); l1 = (b.head - a.head).length; l2 = (c.head - b.head).length
    dv = target - Sx; D = min(dv.length, (l1 + l2) * 0.999); dn = dv.normalized()
    aa = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = math.sqrt(max(l1 * l1 - aa * aa, 0))
    p = Vector(pole); p = (p - dn * p.dot(dn)).normalized()
    E = Sx + dn * aa + p * h
    aim(a, b.head, E - Sx)
    aim(b, c.head, target - b.head)


def tip(arm, name, k=0.85):
    """The far end of a finger's last bone (the importer's bone tails are not usable):
    the rest-pose point past its head, carried by the bone's posed matrix."""
    pb = arm.pose.bones[name]; b = pb.bone
    prev = b.parent
    d = (b.head_local - prev.head_local)
    rest_tip = b.head_local + d * k
    M = pb.matrix @ b.matrix_local.inverted()
    return M @ rest_tip


def end_of(arm, name):
    """Posed end point of a finger bone: the next bone's head, or its tip for the last one."""
    b = arm.pose.bones[name]
    if name[-1] in "12":
        return arm.pose.bones[name[:-1] + str(int(name[-1]) + 1)].head.copy()
    return tip(arm, name)


def hand_frame(pb, side):
    ha = pb[side + "Hand"]
    a_ = (pb[side + "HandMiddle1"].head - ha.head).normalized()
    b_ = (pb[side + "HandIndex1"].head - pb[side + "HandLittle1"].head).normalized()
    n_ = a_.cross(b_).normalized(); b_ = n_.cross(a_).normalized()
    return Matrix((a_, b_, n_)).transposed(), n_


def set_hand(arm, side, along, palm, twist_share=0.6):
    """Turn the hand so the fingers run along `along` and the palm faces `palm`."""
    pb = arm.pose.bones; sign = PALM[side]
    def q_():
        F0, _ = hand_frame(pb, side)
        a1 = Vector(along).normalized(); p = Vector(palm); p = (p - a1 * p.dot(a1)).normalized()
        n1 = p * sign; b1 = n1.cross(a1).normalized()
        return (Matrix((a1, b1, n1)).transposed() @ F0.inverted()).to_quaternion()
    fo, ha = pb[side + "ForeArm"], pb[side + "Hand"]
    q = q_(); f = (ha.head - fo.head).normalized()
    tw = Quaternion((q.w, *(f * Vector(q[1:4]).dot(f)))); tw.normalize()
    rot_about(fo, Quaternion().slerp(tw, twist_share))
    rot_about(ha, q_())


def curl(arm, side, fgr, angs, spread=0.0):
    pb = arm.pose.bones; sign = PALM[side]
    _, n_ = hand_frame(pb, side); palm_dir = n_ * sign
    kn = (pb[side + "HandIndex1"].head - pb[side + "HandLittle1"].head).normalized()
    if spread: rot_about(pb[f"{side}Hand{fgr}1"], Quaternion(palm_dir, math.radians(spread * sign)))
    for i, ang in enumerate(angs):
        nm = f"{side}Hand{fgr}{i + 1}"; b = pb[nm]
        t_ = (end_of(arm, nm) - b.head).normalized()
        q1 = Quaternion(kn, math.radians(ang)); q2 = Quaternion(kn, -math.radians(ang))
        if (q1 @ t_).dot(palm_dir) < (q2 @ t_).dot(palm_dir): q1 = q2
        rot_about(b, q1)


def thumb_to(arm, side, target, bend_dir):
    """Thumb chain: Thumb1 swung part way, then Thumb2/3 reach so the tip lands on target."""
    pb = arm.pose.bones
    n1, n2, n3 = side + "HandThumb1", side + "HandThumb2", side + "HandThumb3"
    t1, t2, t3 = pb[n1], pb[n2], pb[n3]
    aim(t1, t2.head, (target - t1.head).normalized().lerp((t2.head - t1.head).normalized(), 0.4))
    for _ in range(8):
        e = tip(arm, n3)
        l1 = (t3.head - t2.head).length; l2 = (e - t3.head).length
        Sx = t2.head.copy(); dv = target - Sx; D = min(dv.length, (l1 + l2) * 0.999); dn = dv.normalized()
        aa = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = math.sqrt(max(l1 * l1 - aa * aa, 0))
        p = Vector(bend_dir); p = (p - dn * p.dot(dn)).normalized()
        E = Sx + dn * aa + p * h
        aim(t2, t3.head, E - Sx)
        e = tip(arm, n3)
        rot_about(t3, (e - t3.head).normalized().rotation_difference((target - t3.head).normalized()))
        if (tip(arm, n3) - target).length < 1e-3: break


def trunk(arm, pitch=0.0, side=0.0, turn=0.0):
    """Spine bend: pitch + = lean back (chest up), side + = lean to his left, turn + = shoulders to his left."""
    pb = arm.pose.bones
    for n, k in (("Spine02", 0.3), ("Spine01", 0.35), ("Spine", 0.35)):
        rot_about(pb[n], R(X, -pitch * k)); rot_about(pb[n], R(Y, -side * k)); rot_about(pb[n], R(Z, turn * k))


def head(arm, pitch=0.0, turn=0.0, tilt=0.0):
    """pitch + = chin up, turn + = to his left, tilt + = ear to his left shoulder."""
    pb = arm.pose.bones
    for n, k in (("neck", 0.4), ("Head", 0.6)):
        rot_about(pb[n], R(X, -pitch * k)); rot_about(pb[n], R(Z, turn * k)); rot_about(pb[n], R(Y, -tilt * k))


PALM = {}


def eye_centre(P, side_sign):
    """World-space (armature space) centre of one eye ball, +1 = his left."""
    v, _ = hero.eval_co(P["eyes"])
    er = P["eyes_rest"]
    o = np.zeros(len(P["eyes"].data.vertices), dtype=np.int32); P["eyes"].data.attributes["orig"].data.foreach_get("value", o)
    sel = (er[o][:, 0] * side_sign) > 0
    pts = v[sel]; rz = er[o][sel][:, 2]
    front = pts[rz > rz.max() - 0.002].mean(0)
    return pts.mean(0), front


def to_arm(arm, p):
    return arm.matrix_world.inverted() @ Vector(p)


def from_arm(arm, p):
    return arm.matrix_world @ Vector(p)


# ───────────── pose B: hand over the eye ─────────────
def pose_B(P, cfg):
    """Ring hand = cfg['ring_side'] ('Left' or 'Right'); every sideways number in cfg is written
    for the left hand and mirrored for the right."""
    arm = P["arm"]; pb = arm.pose.bones; s = S(arm)
    PALM.update(P["palm_sign"])
    side = cfg.get("ring_side", "Left"); sg = 1 if side == "Left" else -1
    other = "Right" if side == "Left" else "Left"
    def mx(v): v = list(v); return Vector((v[0] * sg, v[1], v[2]))
    reset(arm)
    trunk(arm, cfg.get("pitch", 6), sg * cfg.get("side", -4), sg * cfg.get("turn", 6))
    head(arm, cfg.get("head_pitch", 8), sg * cfg.get("head_turn", 10), sg * cfg.get("head_tilt", 6))
    ec, ef = eye_centre(P, sg)
    ec_a = to_arm(arm, ec); ef_a = to_arm(arm, ef)
    fwd = (ef_a - ec_a).normalized()
    P["fwd_arm"] = fwd
    # ── upside-down OK ring round one eye ──
    hk = cfg.get("hand_scale", 0.9)
    def solve(ro):
        out = Vector((sg, 0, 0))
        ring_target = ef_a + fwd * (ro * s) + Z * (cfg.get("ring_up", 0.0) * s) + out * (cfg.get("ring_x", 0.0) * s)
        wrist = ring_target + Z * (0.07 * s) + out * (0.03 * s)
        up_ = mx(cfg.get("elbow_pole", (1.0, 0.3, 0.6)))
        for it in range(10):
            reset_arm(arm, side); pb[side + "Hand"].scale = (hk, hk, hk); upd()
            two_bone(pb[side + "Arm"], pb[side + "ForeArm"], pb[side + "Hand"], wrist, up_)
            along = mx(cfg.get("hand_along", (0.25, 0.0, -1.0))).normalized()
            palm_dir = (fwd + mx(cfg.get("palm_tilt", (0, 0, 0)))) if cfg.get("palm_out") else -fwd + mx(cfg.get("palm_tilt", (0, 0, 0)))
            set_hand(arm, side, along, palm_dir)
            ok_ring(arm, side, cfg)
            err = ring_target - ring_centre(arm, side)
            wrist = wrist + err
            if err.length < 0.0008 * s: break
        return err.length / s
    ro = cfg.get("ring_out", 0.022)
    for k in range(10):
        e = solve(ro)
        d, n = hand_clear(P, side)
        print(f"ring_out {ro*1000:.0f}mm  ring error {e*1000:.1f}mm  hand deepest {d*1000:.1f}mm into the face ({n} points)")
        if d <= -cfg.get("clear", 0.002): break
        ro += max(0.003, d + 0.003)
    P["ring_out_used"] = ro; P["hand_depth_mm"] = d * 1000
    print("thumb-index gap mm", round((tip(arm, side + "HandThumb3") - tip(arm, side + "HandIndex3")).length / s * 1000, 1))
    # ── the other arm: out wide, pointing ──
    reset_arm(arm, other)
    sh = pb[other + "Arm"].head
    d = mx(cfg.get("point_dir", (-0.85, -0.35, -0.25))).normalized()
    wrist = sh + d * (0.53 * s)
    two_bone(pb[other + "Arm"], pb[other + "ForeArm"], pb[other + "Hand"], wrist, mx(cfg.get("point_pole", (0, 0.6, -1))))
    set_hand(arm, other, d, mx(cfg.get("point_palm", (0, 0.2, -1))))
    point_hand(arm, other)
    legs_stand(arm, cfg)


def hand_clear(P, side):
    """How deep the hand's skin goes into the head (m, > 0 = inside), and how many points do."""
    from mathutils.bvhtree import BVHTree
    sk = P["skin"]
    v, tris = hero.eval_co(sk)
    part = np.zeros(len(sk.data.vertices), dtype=np.int32); sk.data.attributes["part"].data.foreach_get("value", part)
    hp = hero.PARTS.index("skin.head")
    names = [g.name for g in sk.vertex_groups]
    if "_hand_ids" not in P:
        ids = []
        for vx in sk.data.vertices:
            g = max(vx.groups, key=lambda x: x.weight) if vx.groups else None
            if g and names[g.group].startswith(side + "Hand"): ids.append(vx.index)
        P["_hand_ids"] = np.array(ids)
    head_tris = [t for t in tris if part[t[0]] == hp and part[t[1]] == hp and part[t[2]] == hp]
    tree = BVHTree.FromPolygons([Vector(x) for x in v], head_tris)
    worst = -1.0; n = 0
    for p in v[P["_hand_ids"]]:
        loc, nor, idx, dist = tree.find_nearest(Vector(p))
        if loc is None or dist > 0.05: continue
        dd = -dist if (Vector(p) - loc).dot(nor) >= 0 else dist
        worst = max(worst, dd); n += dd > 0
    return worst, n


def reset_arm(arm, side):
    for n in ("Arm", "ForeArm", "Hand"):
        b = arm.pose.bones[side + n]; b.matrix_basis = Matrix.Identity(4)
    for f in FINGERS + ("Thumb",):
        for i in (1, 2, 3):
            arm.pose.bones[f"{side}Hand{f}{i}"].matrix_basis = Matrix.Identity(4)
    upd()


def ok_ring(arm, side, cfg):
    pb = arm.pose.bones
    ia = cfg.get("index_curl", (35, 70, 50))
    curl(arm, side, "Index", ia, spread=cfg.get("index_spread", 0))
    for f, sp in zip(("Middle", "Ring", "Little"), cfg.get("spreads", (0, -3, -6))):
        curl(arm, side, f, cfg.get("rest_curl", (6, 10, 6)), spread=sp)
    it_ = tip(arm, side + "HandIndex3")
    _, n_ = hand_frame(pb, side); palm_dir = n_ * PALM[side]
    thumb_to(arm, side, it_ + palm_dir * (0.006 * S(arm)), -palm_dir + (pb[side + "HandIndex1"].head - pb[side + "HandLittle1"].head).normalized())


def ring_centre(arm, side):
    pb = arm.pose.bones
    pts = [pb[side + "HandIndex2"].head, pb[side + "HandIndex3"].head, tip(arm, side + "HandIndex3"),
           pb[side + "HandThumb3"].head, tip(arm, side + "HandThumb3")]
    c = Vector((0, 0, 0))
    for p in pts: c += p
    return c / len(pts)


def point_hand(arm, side):
    curl(arm, side, "Index", (2, 4, 2))
    for f in ("Middle", "Ring", "Little"):
        curl(arm, side, f, (70, 90, 60))
    pb = arm.pose.bones
    tgt = pb[side + "HandMiddle2"].head
    _, n_ = hand_frame(pb, side); palm_dir = n_ * PALM[side]
    thumb_to(arm, side, tgt + palm_dir * (0.012 * S(arm)), palm_dir)


def legs_stand(arm, cfg):
    pb = arm.pose.bones
    for side, sg in (("Left", 1), ("Right", -1)):
        rot_about(pb[side + "UpLeg"], R(Y, -sg * 3))


# ───────────── pose C: the volley ─────────────
def pose_C(P, cfg):
    arm = P["arm"]; pb = arm.pose.bones; s = S(arm)
    PALM.update(P["palm_sign"])
    reset(arm)
    # whole body leans back and away (to his left) over the standing left leg
    rot_about(pb["Hips"], R(Y, cfg.get("hip_roll", 14)))   # + = tip to his left
    rot_about(pb["Hips"], R(X, -cfg.get("hip_back", 10)))
    rot_about(pb["Hips"], R(Z, cfg.get("hip_turn", 0)))
    trunk(arm, cfg.get("pitch", 8), cfg.get("side", 8), cfg.get("turn", -10))
    head(arm, cfg.get("head_pitch", -22), cfg.get("head_turn", -12), cfg.get("head_tilt", 0))
    # standing leg: foot flat under him (in world: straight down from the hip, a bit out)
    lh = pb["LeftUpLeg"].head
    foot_l = Vector(cfg.get("lfoot", (0.22, 0.05, 0.10))) * s
    two_bone(pb["LeftUpLeg"], pb["LeftLeg"], pb["LeftFoot"], foot_l, Vector((0, -1, 0.2)))
    aim(pb["LeftFoot"], pb["LeftToeBase"].head, Vector((0.25, -1, -0.35)))
    # kicking leg: ankle in front at knee height, knee almost straight
    foot_r = Vector(cfg.get("rfoot", (-0.15, -0.75, 0.50))) * s
    two_bone(pb["RightUpLeg"], pb["RightLeg"], pb["RightFoot"], foot_r, Vector(cfg.get("rknee_pole", (-0.6, -0.4, 1.0))))
    aim(pb["RightFoot"], pb["RightToeBase"].head, Vector(cfg.get("rtoe", (0.25, -0.5, -0.8))))
    # arms out for balance
    for side, key, dflt, pole in (("Left", "larm", (0.85, -0.25, 0.25), (0.2, 1, -0.5)),
                                  ("Right", "rarm", (-0.6, 0.55, -0.05), (0, -0.4, -1))):
        d = Vector(cfg.get(key, dflt)).normalized()
        sh = pb[side + "Arm"].head
        two_bone(pb[side + "Arm"], pb[side + "ForeArm"], pb[side + "Hand"], sh + d * (0.52 * s), Vector(cfg.get(key + "_pole", pole)))
        set_hand(arm, side, d, Vector(cfg.get(key + "_palm", (0, 0, -1))))
        for f in FINGERS: curl(arm, side, f, (14, 22, 12))


# ───────────── poses for the background players ─────────────
def pose_simple(P, kind, cfg=None):
    cfg = cfg or {}
    arm = P["arm"]; pb = arm.pose.bones; s = S(arm)
    PALM.update(P["palm_sign"])
    reset(arm)
    if kind == "run_arms_up":   # a team-mate running in to celebrate
        trunk(arm, -6, 0, 0); head(arm, 10, 0, 0)
        for side, sg in (("Left", 1), ("Right", -1)):
            sh = pb[side + "Arm"].head
            two_bone(pb[side + "Arm"], pb[side + "ForeArm"], pb[side + "Hand"], sh + Vector((sg * 0.25, -0.1, 0.45)) * s, Vector((sg, 0.3, 0)))
        two_bone(pb["LeftUpLeg"], pb["LeftLeg"], pb["LeftFoot"], pb["LeftUpLeg"].head + Vector((0.03, -0.35, -0.62)) * s, Vector((0, -1, 0)))
        two_bone(pb["RightUpLeg"], pb["RightLeg"], pb["RightFoot"], pb["RightUpLeg"].head + Vector((-0.03, 0.3, -0.75)) * s, Vector((0, -1, 0)))
    elif kind == "clap":       # walking in, hands together at the chest
        trunk(arm, 0, 0, 0); head(arm, 0, 0, 0)
        for side, sg in (("Left", 1), ("Right", -1)):
            two_bone(pb[side + "Arm"], pb[side + "ForeArm"], pb[side + "Hand"], Vector((sg * 0.06, -0.3, 1.22)) * s, Vector((sg, 0.5, -0.4)))
        two_bone(pb["LeftUpLeg"], pb["LeftLeg"], pb["LeftFoot"], pb["LeftUpLeg"].head + Vector((0.02, -0.25, -0.86)) * s, Vector((0, -1, 0)))
    elif kind == "arm_up":     # one arm up, pointing
        trunk(arm, -3, 0, 0); head(arm, 12, 0, 0)
        sh = pb["RightArm"].head
        two_bone(pb["RightArm"], pb["RightForeArm"], pb["RightHand"], sh + Vector((-0.12, -0.05, 0.55)) * s, Vector((-1, 0.4, 0)))
        two_bone(pb["LeftUpLeg"], pb["LeftLeg"], pb["LeftFoot"], pb["LeftUpLeg"].head + Vector((0.03, -0.32, -0.7)) * s, Vector((0, -1, 0)))
    elif kind == "defender":   # beaten: turning, stretching back for a ball over his head
        trunk(arm, 10, -6, 25); head(arm, 25, 20, 0)
        for side, sg in (("Left", 1), ("Right", -1)):
            sh = pb[side + "Arm"].head
            two_bone(pb[side + "Arm"], pb[side + "ForeArm"], pb[side + "Hand"], sh + Vector((sg * 0.42, 0.1, -0.25)) * s, Vector((0, 1, -0.2)))
        two_bone(pb["RightUpLeg"], pb["RightLeg"], pb["RightFoot"], pb["RightUpLeg"].head + Vector((-0.05, 0.35, -0.8)) * s, Vector((0, -1, 0)))
        two_bone(pb["LeftUpLeg"], pb["LeftLeg"], pb["LeftFoot"], pb["LeftUpLeg"].head + Vector((0.12, -0.25, -0.86)) * s, Vector((0, -1, 0)))
    elif kind == "keeper":     # full stretch dive: arms over his head, legs trailing
        trunk(arm, 6, 18, 0); head(arm, 6, 0, 12)
        for side, sg in (("Left", 1), ("Right", -1)):
            sh = pb[side + "Arm"].head
            two_bone(pb[side + "Arm"], pb[side + "ForeArm"], pb[side + "Hand"], sh + Vector((sg * 0.12 + 0.18, -0.05, 0.56)) * s, Vector((0, 1, 0)))
        two_bone(pb["RightUpLeg"], pb["RightLeg"], pb["RightFoot"], pb["RightUpLeg"].head + Vector((-0.2, 0.15, -0.82)) * s, Vector((0, -1, 0)))
    upd()


# ───────────── bake a posed body to still meshes (for the extra players) ─────────────
def bake(P, name, parts=("skin", "shirt", "shorts", "socks", "boots")):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    out = []
    for k in parts:
        o = P[k]; e = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(e)
        ob = bpy.data.objects.new(f"{name}_{k}", me); ob.matrix_world = o.matrix_world.copy()
        bpy.context.scene.collection.objects.link(ob)
        out.append(ob)
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root)
    for ob in out:
        mw = ob.matrix_world.copy(); ob.parent = root; ob.matrix_world = mw
    return root, out
