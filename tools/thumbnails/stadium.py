"""Knowitball Football Raiders: the club you are building, seen from the scaffold as the next stand swings in.
The buildings are the game's own (tools/club); CLUB = that folder, SKIN = its surfaces cut into squares."""
from stage import *
sys.path.insert(0, os.environ["CLUB"]); SKIN = os.environ["SKIN"]
import kit as mine; del sys.modules["kit"]
import things, stadium, life; from kit import Model, KIT1, KIT2; sys.modules["kit"] = mine                # two files are called kit: the club's own, then ours again
s = start(.0); world((.32, .55, 1), .9); r = np.random.default_rng(8); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); BLUE, YEL = (.010, .090, .62), (1, .56, .01); MATS = {}
def skin(i):
    if i in MATS: return MATS[i]
    m = mat("skin%d" % i, (1, 1, 1), .35 if i in (0, 3, 13) else .75, .4); N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{SKIN}/{i}.png", check_existing=True); a = N.new("ShaderNodeAttribute"); a.attribute_name = "col"; x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.clamp_result = False; x.inputs[0].default_value = 1; L.new(a.outputs["Color"], x.inputs[6]); y = N.new("ShaderNodeVectorMath"); y.operation = "SCALE"; y.inputs["Scale"].default_value = 2.5 if i != 15 else 1; L.new(t.outputs[0], y.inputs[0]); L.new(y.outputs[0], x.inputs[7]); L.new(x.outputs[2], b.inputs["Base Color"])
    if i == 15: tr = N.new("ShaderNodeBsdfTransparent"); ms = N.new("ShaderNodeMixShader"); L.new(t.outputs[0], ms.inputs[0]); L.new(tr.outputs[0], ms.inputs[1]); L.new(b.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], N["Material Output"].inputs[0])
    L.new(a.outputs["Color"], b.inputs["Emission Color"]); L.new(a.outputs["Alpha"], b.inputs["Emission Strength"])
    MATS[i] = m; return m
def place(m, x=0, y=0, z=0, yaw=0, k=1., parent=None):
    """One of the club's buildings, in our axes."""
    P, U, C, X = (np.concatenate(a) for a in (m.P, m.U, m.C, m.X)); F = np.concatenate(m.F); V = np.c_[P[:, 0], -P[:, 2], P[:, 1]]; me = mesh("club", V, [tuple(int(i) for i in f) for f in F], False); c = lin(C[:, :3] / 255); c = np.where(X[:, 2:3] == 1, np.array(BLUE) * c, np.where(X[:, 2:3] == 2, np.array(YEL) * c, c)); a = me.color_attributes.new("col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[c, C[:, 3] / 255 * 1.6].astype(np.float32).ravel()); u = me.uv_layers.new(); u.data.foreach_set("uv", U[F.ravel()].astype(np.float32).ravel()); ids = X[F[:, 0], 0].astype(int); used = sorted(set(ids)); [me.materials.append(skin(i)) for i in used]; me.polygons.foreach_set("material_index", np.array([used.index(i) for i in ids], np.int32)); me.update()
    o = obj("club", me); o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(yaw)); o.scale = (k,) * 3; o.parent = parent; return o
def folk(fans, x, y, z, yaw):
    """The crowd in the seats."""
    q = math.radians(yaw); cols = [mat("f%d" % i, c, .6, .3) for i, c in enumerate([BLUE, YEL, (.85, .85, .85), (.6, .04, .04)])]; sk = [mat("s%d" % i, c, .55, .3) for i, c in enumerate([(.60, .33, .20), (.22, .10, .05), (.38, .19, .10)])]; mk = []
    for c in cols:
        for h in sk: bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=10, ring_count=6); b = bpy.context.object; me = b.data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); v = np.r_[co * [.21, .16, .34] + [0, 0, .62], co * [.135, .14, .17] + [0, 0, 1.08]]; f = [tuple(p.vertices) for p in me.polygons]; k = mesh("fan", v, f + [tuple(i + len(co) for i in g) for g in f]); k.materials.append(c); k.materials.append(h); k.polygons.foreach_set("material_index", [0] * len(f) + [1] * len(f)); mk.append(k); bpy.data.objects.remove(b)
    for f in fans: a, b = f[0], -f[2]; o = bpy.data.objects.new("fan", mk[int(r.choice([0, 0, 0, 3, 3, 6, 9])) + int(r.integers(3))]); s.collection.objects.link(o); o.location = (x + a * math.cos(q) - b * math.sin(q), y + a * math.sin(q) + b * math.cos(q), z + f[1] + .05)
YAW = -38 if not WIDE else -34; SX, SY, SZ = (1.6, 30, -11.2) if not WIDE else (4.6, 31, -11.6)
real = stadium.deck
def full(*a, **k): k["sit"] = max(k.get("sit", .2), .78); return real(*a, **k)
stadium.deck = full; st = stadium.LEVELS[6](); place(st, SX, SY, SZ, YAW); folk(st.fans, SX, SY, SZ, YAW)
g = tiled("land", "tex_leafy_grass", 5, (.75, 1.15, .45), .85); ground(g, 220, SZ - .02)
q = math.radians(YAW); at = lambda a, b: (SX + a * math.cos(q) - b * math.sin(q), SY + a * math.sin(q) + b * math.cos(q))
road = Model(5); road.box(0, 0, 0, 120, .05, 4.2, "tar", "#6d6f72", .02, 6); road.box(0, 0, 0, 4.2, .05, 120, "tar", "#6d6f72", .02, 6); [road.box(-58 + i * 4, .05, 0, 1.6, .01, .16, "paint", "#f4f1e6", .0, 9) for i in range(30)]; x, y = at(-16, 16); place(road, x, y, SZ, YAW)
for f, a, b, t in ((things.shop, 15.6, 8, -90), (things.pies, 16, 0, -90), (things.academy, 17.5, -9, -90), (things.tickets, 4, -16.2, 0), (things.trophies if hasattr(things, "trophies") else things.vault, -6, -17, 0), (things.physio, -21, 6, 90), (things.changing, -22, -5, 90), (things.shop, -8, 21.5, 180), (things.pies, 3, 21.5, 180)):
    x, y = at(a, b); place(f(3)[0], x, y, SZ, YAW + t)
leaf = mat("leaf", (.045, .17, .012), .7, .3); bark = mat("bark", (.10, .05, .025), .9, .2); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); b0 = bpy.context.object; co = np.zeros(len(b0.data.vertices) * 3); b0.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3); co *= (1 + .10 * np.sin(co * 6 + 1).sum(1) + .07 * np.sin(co @ np.array([[9, 4, 2], [3, 8, 5], [2, 5, 9]]).T).sum(1))[:, None]; b0.data.vertices.foreach_set("co", co.ravel()); b0.data.materials.append(leaf)
for i in range(130):
    a, b = r.uniform(-60, 60), r.uniform(-60, 75)
    if max(abs(a), abs(b)) < 26 or abs(a + 16) < 4 or abs(b - 16) < 4: continue
    x, y = at(a, b); h = r.uniform(1.8, 3.0)
    if y < 14: continue
    for _ in range(3): o = b0.copy(); s.collection.objects.link(o); o.location = (x + r.uniform(-.9, .9), y + r.uniform(-.9, .9), SZ + h + r.uniform(-.2, 1.1)); o.scale = (h * .5, h * .5, h * .46); o.rotation_euler = r.uniform(0, 6, 3)
bpy.data.objects.remove(b0)
# the crane, and what is on its hook
cy_ = mat("crane", (1, .42, .005), .35, .5, coat=.5); X, Y = at(-13.5, -13.5) if not WIDE else at(-14.5, -10); top = 19.5; L = []
def truss(a, b, w, n):
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); c = [(u + v) * w, (u - v) * w, (-u - v) * w, (-u + v) * w]
    for i in range(4): L.append([tuple(a + c[i]), tuple(b + c[i])]); [L.append([tuple(a + (b - a) * k / n + c[(i + k) % 4]), tuple(a + (b - a) * (k + 1) / n + c[(i + k + 1) % 4])]) for k in range(n)]
H_ = np.array([-1.9, 15.5, 4.3]) if not WIDE else np.array([4.2, 15.0, 4.6]); J = np.array([H_[0], H_[1], top + SZ + 1.2]); base = np.array([X, Y, SZ]); mast = np.array([X, Y, top + SZ]); jd = (J - mast) * np.array([1, 1, 0]); jd /= np.linalg.norm(jd); truss(base, mast + np.array([0, 0, 2.4]), .42, 22); truss(mast + [0, 0, 1.2], mast + jd * 26 + [0, 0, 1.2], .32, 26); truss(mast + [0, 0, 1.2], mast - jd * 7 + [0, 0, 1.2], .32, 7); tube("crane", L, .075, cy_, res=2); tube("ties", [[tuple(mast + [0, 0, 3.6]), tuple(mast + jd * 17 + [0, 0, 1.5])], [tuple(mast + [0, 0, 3.6]), tuple(mast - jd * 6.5 + [0, 0, 1.5])]], .04, cy_, res=2)
m = Model(77); stadium.deck = real; stadium.stand(m, 7.2, 7, word=None, sit=0, rise=.5, tread=.5, clear=1.7, stripe="#7d95a3", rcol="#e9ece8"); hung = place(m, H_[0], H_[1] - 1.5, H_[2] - 4.8, 24 if not WIDE else 18); hung.rotation_euler[1] = math.radians(-6)
steel = mat("rope", (.03, .03, .035), .5, .5); hk = H_ + np.array([0, 0, 2.4]); tube("ropes", [[tuple(hk), tuple(J)]] + [[tuple(hk), tuple(H_ + np.array([a, b, -.1 if b < 0 else .6]))] for a in (-2.6, 2.6) for b in (-1.2, 1.4)], .035, steel, res=2); box(hk[0] - .22, hk[0] + .22, hk[1] - .16, hk[1] + .16, hk[2] - .1, hk[2] + .5, cy_, .05)
# him: the boss, on the scaffold
hx = -.52 if not WIDE else -.42
b = Man("p6", dict(shirt=(1, .22, .005), trim=(1, .22, .005), hoops=None, shorts=(.02, .04, .10)), long_sleeves=True); b.clip("celebrate_statue", .7); b.all((1, 0, 0), 0)
hd = b.at("Head"); b.shift(np.array([hx - hd[0], .0 - hd[1], 1.62 - hd[2]]))
a = b.at("LeftArm"); b.reach("Left", a + np.array([.36, .22, .34]), a + np.array([.3, .2, -.5])); b.palm("Left", (.1, -.9, .5), (.8, .35, .5)); b.fingers("Left", 5, spread=15)
a = b.at("RightArm"); b.reach("Right", a + np.array([-.02, -.30, -.18]), a + np.array([-.45, .2, -.35])); b.palm("Right", (.7, .3, 0), (.2, -.8, .5)); b.fingers("Right", 62, thumb=30)
b.look((hx + .15, -3, 1.70), 1, .9); b.face(open=.75, smile=1, wide=.9, brow=.4, eyes=.3); b.build()
hat = mat("hat", (1, .60, .01), .22, .5, coat=.8); Hm = b.world("Head"); bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=48, ring_count=32); o = bpy.context.object; o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); co = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3); z = co[:, 2]; co[z < 0, 2] = 0; e = z <= 0.02; co[:, 0] *= .128; co[:, 1] *= .150; co[:, 2] = co[:, 2] * .135 + .006 * (np.abs(co[:, 0]) < .02) * (z > .1); lip = np.where(e, 1.0, 0)[:, None]; co[:, :2] *= 1 + .16 * lip; co[:, 1] -= .03 * lip[:, 0] * (co[:, 1] < 0); o.data.vertices.foreach_set("co", co.ravel()); o.data.materials.append(hat); o.location = Hm + Vector((.0, .005, .125)); o.rotation_euler = (math.radians(-7), 0, 0); md = o.modifiers.new("s", "SOLIDIFY"); md.thickness = .006
ha = b.world("RightHand"); roll = mat("plan", (.90, .92, .95), .7, .3); tube("plans", [tuple(ha + Vector((-.05, -.03, .30))), tuple(ha + Vector((.05, -.06, -.26)))], .030, roll, res=8); tube("band", [tuple(ha + Vector((-.028, -.037, .17))), tuple(ha + Vector((-.024, -.038, .15)))], .032, mat("bnd", BLUE, .4), res=8)
pole = mat("pole", (.55, .58, .60), .25, .5, metal=.8); tube("scaf", [[(-4, .42, .98), (5, .42, .98)], [(-4, .42, .55), (5, .42, .55)], [(-1.35, .42, -3), (-1.35, .42, 1.05)], [(1.35, .42, -3), (1.35, .42, 1.05)]], .028, pole, res=6)
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 4.6; sun.angle = .012; sun.color = (1, .84, .62); so = bpy.data.objects.new("sun", sun); s.collection.objects.link(so); so.rotation_euler = Vector((.75, .62, -.62)).to_track_quat("-Z", "Y").to_euler()
area((1.9, 1.5, 2.6), (hx, 0, 1.6), .7, 70, (1, .8, .5)); area((-.9, -2.3, 2.3), (hx, 0, 1.6), .9, 34, (1, .95, .9))
sky = np.zeros((256, 4, 3), np.float32); t = np.linspace(1, 0, 256); sky[:] = np.stack([np.interp(t, [.07, .15, .27, .5], c) for c in ((.40, .20, .06, .02), (.62, .48, .30, .17), (.80, .88, .86, .72))], 1)[:, None]; picture("sky", sky, 700, 150, (0, 210, 62), power=1.0)
cl = mat("cloud", (1, 1, 1), 1, 0, emit=(1, .93, .86), power=.55)
for cx, cz, k in ((-62, 44, 1.0), (30, 56, 1.3), (76, 34, 1.1), (-20, 78, 1.4)):
    for _ in range(11): bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=14, location=(cx + r.normal(0, 8 * k), 190, cz + abs(r.normal(0, 2.2 * k)))); o = bpy.context.object; q_ = r.uniform(3, 6.5) * k; o.scale = (q_ * 1.3, q_, q_ * .72); o.data.materials.append(cl); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
if WIDE:
    c = cam((0, -2.05, 1.86), (0, 10, .30), 25, roll=2, focus=6, f=14)
    for w, h, d, m in ((1.49, .485, 1.80, mat("rim", (1, .52, .01), .35, .5, coat=.4)), (1.43, .43, 1.78, mat("sign", (.006, .022, .13), .45, .4))):          # the site board the name is on
        o = box(-w / 2, w / 2, -h / 2, h / 2, -.02, .02, m, .012); o.parent = c; o.location = fixed(c, .708, .815, d)
    text("KNOWITBALL", fixed(c, .447, .765, 1.4), .165, (0, 0, 0), depth=.26, face=(1, .52, .0), side=(.40, .12, .0), glow_=.30, align="LEFT", parent=c); text("STADIUM ROYALE", fixed(c, .968, .925, 1.4), .295, (0, 0, 0), depth=.26, face=(1, 1, .98), side=(.008, .05, .36), glow_=.15, align="RIGHT", parent=c)
else: cam((0, -1.75, 1.88), (0, 10, .10), 27, roll=3, focus=6, f=14)
done()
