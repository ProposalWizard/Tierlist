"""Football Chess: the white striker takes the red keeper, and takes him clean off his foot."""
from stage import *
s = start(.1); world((.03, .20, .10), .22); CH = os.environ["CHESS"]; r = np.random.default_rng(4); GREEN = (.10, 1, .35)
def wood(name, col, raw=(.85, .58, .30), rough=.30, ringy=.28):
    """Varnished wood: grain rings, worn light edges, and bare wood where it has snapped."""
    m = mat(name, col, rough, .5, coat=.55); N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; b.inputs["Coat Roughness"].default_value = .12; tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, .12); L.new(tc.outputs["Object"], mp.inputs[0]); w = N.new("ShaderNodeTexWave"); w.wave_type = "RINGS"; w.rings_direction = "Z"; w.inputs["Scale"].default_value = 9; w.inputs["Distortion"].default_value = 3.5; w.inputs["Detail"].default_value = 3; L.new(mp.outputs[0], w.inputs[0]); nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 60; m2 = N.new("ShaderNodeMapping"); m2.inputs["Scale"].default_value = (1, 1, .05); L.new(tc.outputs["Object"], m2.inputs[0]); L.new(m2.outputs[0], nz.inputs[0])
    def mix(f, a, c, mode="MIX"):
        x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = mode; [L.new(v, x.inputs[i]) if hasattr(v, "is_output") else setattr(x.inputs[i], "default_value", v if i == 0 else (*v, 1)) for i, v in ((0, f), (6, a), (7, c))]; return x.outputs[2]
    k = both(N, L, w.outputs[1], nz.outputs[0]); dark = tuple(c * (1 - ringy) for c in col); c = mix(k, dark, col); at = N.new("ShaderNodeAttribute"); at.attribute_name = "ao"; mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .1; mr.inputs[2].default_value = .8; mr.inputs[3].default_value = .35; L.new(at.outputs["Fac"], mr.inputs[0]); cc = N.new("ShaderNodeCombineColor"); [L.new(mr.outputs[0], cc.inputs[i]) for i in range(3)]; c = mix(1., c, cc.outputs[0], "MULTIPLY")
    rw = N.new("ShaderNodeAttribute"); rw.attribute_name = "raw"; c = mix(rw.outputs["Fac"], c, mix(k, tuple(q * .55 for q in raw), raw)); L.new(c, b.inputs["Base Color"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .12; bp.inputs["Distance"].default_value = .004; L.new(k, bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); return m
def gold(name="gold", col=(1, .56, .10)): return mat(name, col, .30, .6, metal=1.0, coat=.3)
def swell(p, neck, s_, r0=.17, r1=.21):
    """A bigger head: everything above the neck, but not the raised arm beside it."""
    w = np.clip((p[:, 1] - neck) / .05, 0, 1) * np.clip((r1 - np.hypot(p[:, 0], p[:, 2])) / (r1 - r0), 0, 1); w = w * w * (3 - 2 * w); n = np.array([0, neck, 0]); return p + (p - n) * (s_ - 1) * w[:, None]
def piece(n, parts, M, warp=None):
    out = []
    for q, m in parts:
        d = np.load(f"{CH}/{n}_{q}.npz" if q else f"{CH}/{n}.npz"); p = warp(d["p"]) if warp else d["p"]; p = np.c_[p[:, 0], -p[:, 2], p[:, 1]]; me = mesh(n, p, d["f"].tolist())
        for k, v in (("ao", d["a"]), ("raw", d["raw"])): a = me.attributes.new(k, "FLOAT", "POINT"); a.data.foreach_set("value", v.astype(np.float32))
        o = obj(n, me, m); o.matrix_world = M; out.append(o)
    return out
from mathutils import Matrix
R_ = lambda ax, d: Matrix.Rotation(math.radians(d), 4, ax); T_ = lambda *a: Matrix.Translation(a)
CREAM, RED, GOLD = wood("cream", (.95, .80, .54), ringy=.16), wood("red", (.62, .012, .012), ringy=.45), gold()
white, black, dark, tooth = mat("white", (.93, .92, .88), .12, .5, coat=1), mat("pupil", (.006, .006, .008), .08, .5, coat=1), mat("gob", (.10, .004, .006), .5, .3), mat("tooth", (.92, .88, .78), .2, .5, coat=.6)
def eyes(M, y, z, r_, look=(0, 0), warp=None, big=1, lid=None, lidm=None, open_=.036, wide=.052, tilt=(24, 1, 0), browm=None):
    """Painted eyes and teeth set into the carved face (carving axes: y up, z forward)."""
    W_ = lambda q: (lambda p: M @ Vector((p[0], -p[2], p[1])))(warp(np.array([q], float))[0] if warp else q); k = 1.3 if warp else 1
    def ell(c, rad, m, up=None):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=24); o = bpy.context.object; o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.materials.append(m); o.matrix_world = Matrix.Translation(W_(c)) @ M.to_3x3().normalized().to_4x4() @ Matrix.Diagonal((rad[0] * k, rad[2] * k, rad[1] * k, 1)); return o
    for sg in (-1, 1): c = (sg * .054, y + .012, z + r_ * .90); ell(c, (.034 * big, .037 * big, .030), white); ell((c[0] + look[0] * .016, c[1] + look[1] * .016, c[2] + .0195), (.0165, .0185, .0125), black); ell((c[0] + look[0] * .016 + .006, c[1] + look[1] * .016 + .008, c[2] + .0305), (.0042, .0046, .003), white)
    for sg in (-1, 1):                                          # painted brows
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=16); o = bpy.context.object; o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.materials.append(browm or dark); o.matrix_world = Matrix.Translation(W_((sg * .056, y + .060 + tilt[2], z + r_ * .985))) @ M.to_3x3().normalized().to_4x4() @ R_("Z", sg * 22) @ R_("Y", -sg * tilt[0]) @ Matrix.Diagonal((.050 * k, .016 * k, .0135 * k * tilt[1], 1))
    my, mz = y - r_ * .52, z + r_ * .86; ell((0, my, mz - .020), (wide * 1.0, open_ * 1.0, .02), dark); ell((0, my + open_ * .66, mz - .006), (wide * .74, open_ * .26, .014), tooth); ell((0, my - open_ * .55, mz - .004), (wide * .5, open_ * .42, .014), mat("tongue", (.75, .06, .06), .3, .5, coat=.5))
# the board: the game's own picture, one square a metre
im = bpy.data.images.load(REPO + "/public/footballchess/board.webp"); bm = mat("board", (1, 1, 1), .30, .02); N, L = bm.node_tree.nodes, bm.node_tree.links; t = N.new("ShaderNodeTexImage"); t.image = im; hs = N.new("ShaderNodeBrightContrast"); hs.inputs[1].default_value = -.06; hs.inputs[2].default_value = .42; L.new(t.outputs[0], hs.inputs["Color"]); L.new(hs.outputs[0], N["Principled BSDF"].inputs["Base Color"])
BX, BY = (0, 3.25); hx, hy = 3.82, 5.7; me = mesh("top", [(BX - hx, BY - hy, 0), (BX + hx, BY - hy, 0), (BX + hx, BY + hy, 0), (BX - hx, BY + hy, 0)], [(0, 1, 2, 3)], False); uv = me.uv_layers.new(); uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1]); obj("top", me, bm)
ground(mat("under", (.004, .02, .012), .5, .3), z=-.5)
# the two of them
SX, SY = (.46, -.02); wS = lambda p: swell(p, .88, 1.3); wK = lambda p: swell(p, .73, 1.25, .2, .26)
MS = T_(SX, SY, 0) @ T_(-.3, -.12, 0) @ R_("Y", -13) @ R_("X", 7) @ T_(.3, .12, 0) @ R_("Z", -14); piece("striker", (("body", CREAM), ("trim", GOLD)), MS, wS); eyes(MS, .985, .01, .135, (-.5, -.35), wS, tilt=(26, 1.1, -.014), browm=mat("browd", (.16, .05, .012), .4, .4, coat=.5))
MK = T_(-.50, -.34, .80) @ R_("Y", -30) @ R_("X", -4) @ R_("Z", 24) @ T_(0, 0, -.75); piece("keeper", (("top", RED),), MK, wK); eyes(MK, .835, 0, .15, (.7, .1), wK, 1.14, open_=.052, wide=.046, tilt=(-20, .9, .004), browm=mat("browk", (.02, .004, .004), .4, .4, coat=.5))
d = np.load(f"{CH}/keeper_trim.npz"); low = d["p"][:, 1] < .29                        # his gold: gloves, cuffs and number go with him, the band stays on the foot
for M, sel, wp in ((MK, ~low, wK), (None, low, None)):
    M = M or T_(-.36, .10, 0) @ R_("Z", 20) @ R_("X", 0); f = d["f"][sel[d["f"]].all(1)]; u, ix = np.unique(f, return_inverse=True); p = d["p"][u]; p = wp(p) if wp else p; me = mesh("ktrim", np.c_[p[:, 0], -p[:, 2], p[:, 1]], ix.reshape(-1, 3).tolist()); o = obj("ktrim", me, GOLD); o.matrix_world = M
piece("keeper", (("foot", RED),), T_(-.36, .10, 0) @ R_("Z", 20))
B = np.array([.06, -.80, .165]); piece("ball", ((None, gold("ballg", (1, .60, .12))),), T_(*B) @ R_("X", 30) @ Matrix.Scale(.95, 4))
# splinters
def splinters(n, c, spread, m, size, seed, out=None):
    q = np.random.default_rng(seed)
    for i in range(n):
        k = q.uniform(*size); v = np.array([(x * k * q.uniform(.10, .22), y * k * q.uniform(.08, .2), z * k * q.uniform(.5, 1.1)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]); v[1] *= (1, 1, 1.5); v[6] *= (.3, .3, 1.5); dr = q.normal(size=3); dr /= np.linalg.norm(dr); p = np.array(c) + dr * np.array(spread) * q.uniform(.35, 1) ** .8; p[2] = max(p[2], .03)
        me = mesh("sp", v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], False); a = me.attributes.new("raw", "FLOAT", "POINT"); a.data.foreach_set("value", np.float32([q.random() > .5] * 2 + [0] * 3 + [1] * 3)); a = me.attributes.new("ao", "FLOAT", "POINT"); a.data.foreach_set("value", np.ones(8, np.float32)); o = obj("sp", me, m, tuple(p)); o.rotation_euler = q.uniform(0, 6.28, 3)
HIT = (-.34, -.05, .48); splinters(46, HIT, (.75, .5, .55), RED, (.03, .085), 3); splinters(14, HIT, (.85, .8, .6), RED, (.07, .14), 8); splinters(70, HIT, (.9, .6, .7), RED, (.008, .022), 5)
# his mates look on
for n, x, y, a in (("stopper", -1.75, 2.3, 30), ("winger", 1.75, 2.7, -30), ("playmaker", -.3, 4.3, 0)): piece(n, (("body", RED), ("trim", GOLD)), T_(x, y, 0) @ R_("Z", a))
# light: floodlights behind, a warm key from the front right, green bounce
crowd(power=.55, R=26, H_=19, reps=4, base=-1.2, tint=(.35, 1.0, .55)); mist((0, 9, 2.5), 24, 9, (.06, .75, .28), .6, 3, 1.0, 2.2)
area((-3.2, 3.4, 3.6), (0, 0, .8), 1.0, 620, (.55, 1, .70)); area((3.2, 3.0, 3.8), (.2, 0, .9), 1.0, 620, (1, .85, .55)); area((.9, -2.6, 2.6), (0, 0, .8), 1.1, 105, (1, .93, .82)); area((-2.2, -2.0, .5), (-.6, -.6, .8), .8, 22, (1, .55, .35))
flash = glow("flash", (1, .72, .25), 9); streaks(HIT, np.array(HIT) + np.array([.9, .5, -.1]), 1, .02, (1, .7, .3), 4, .003)
bits(150, ((-1.6, -.9, .05), (1.5, 1.6, 2.1)), (.002, .005), glow("dust", (1, .78, .36), 10), 6)
if WIDE:
    c = cam((.02, -2.45, .60), (-.02, 0, .66), 26, roll=-4, focus=2.25, f=4, shift=(-.20, 0))
    for t, y, k in (("FOOTBALL", .47, .222), ("CHESS", .745, .345)): text(t, fixed(c, .03, y, 1.3), k, (0, 9, 2), depth=.30, face=(1, .90, .66), side=(.55, .012, .012), glow_=.16, parent=c)
else: cam((-.06, -2.22, .62), (-.085, 0, .71), 31.5, roll=-5, focus=1.95, f=4)
done()
