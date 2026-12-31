"""THE SHIRT WALL (look B): the players' corridor of an old ground. A brick wall, a deep frame under its own brass lamp, and
one white shirt with real folds that the game dyes in any club's colours (lib/star/hall/shirt.ts).
  blender -b -noaudio --python tools/hall/wall.py -- <out> big|small|tile|lit|shirt [draft]
big / small: a piece of wall 8 x 32 and 4 x 16 bricks with an empty frame on it; tile: 4 x 16 bricks of plain wall; lit: the wall behind a legend on his own page. Their
edges are all the plain wall's, so they can be laid side by side."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import random

OUT, DO = args(); DRAFT = "draft" in DO
BW, BH, MORTAR = 0.225, 0.075, 0.010
# frame: middle x, middle z, width, height (from the wall piece's own middle), lamp size
FRAMES = {"big": (8, 32, (-0.235, 0.10, 1.12, 1.42)), "small": (4, 16, (0.0, 0.035, 0.66, 0.83)), "tile": (4, 16, None), "lit": (8, 20, None)}
SHIRT_IN = 0.80        # how much of the frame's opening the shirt's height fills


def bricks(cols, rows, m, mm, seed=4):
    """Real bricks, a few standing a hair proud, repeating every 4 across and 16 up so pieces of wall always join."""
    W, H = cols * BW, rows * BH; rnd = {}
    for r in range(-1, rows + 1):
        for c in range(-2, cols + 2):
            k = (r % 16, c % 4)
            if k not in rnd: q = random.Random(seed * 1000 + k[0] * 10 + k[1]); rnd[k] = (q.uniform(-.0022, .0022), q.uniform(-.004, .004), q.randrange(len(m)))
            d, t, i = rnd[k]; x = (c + (0.5 if r % 2 else 0) + 0.5) * BW - W / 2; z = (r + .5) * BH - H / 2
            o = box((BW - MORTAR, 0.05, BH - MORTAR), (x, 0.025 + d, z), m[i], 0.004, rot=(t, 0, t * .5))
    box((W + 1, 0.02, H + 1), (0, 0.0215, 0), mm)
    return W, H


def frame(cx, cz, w, h):
    k = w / 1.12
    wood = bumpy(mat("oak", (0.040, 0.020, 0.010), 0.28, 0, .5), 45, .08); brass = mat("brass", (0.80, 0.52, 0.18), .22, 1.0); felt = mat("felt", (0.013, 0.012, 0.014), .95)
    t, d = 0.075 * k, 0.085
    for (sx, sz, x, z) in ((w, t, 0, h / 2 - t / 2), (w, t, 0, -h / 2 + t / 2), (t, h, -w / 2 + t / 2, 0), (t, h, w / 2 - t / 2, 0)):
        box((sx, d, sz), (cx + x, -d / 2, cz + z), wood, 0.008 * k)
    a, b = w - 2 * t, h - 2 * t; g = 0.012 * k
    for (sx, sz, x, z) in ((a, g, 0, b / 2 - g / 2), (a, g, 0, -b / 2 + g / 2), (g, b, -a / 2 + g / 2, 0), (g, b, a / 2 - g / 2, 0)):
        box((sx, 0.05, sz), (cx + x, -0.030, cz + z), brass, 0.002)
    box((a, 0.004, b), (cx, -0.004, cz), felt)
    # the brass plate under the shirt (the name is drawn on by the game)
    box((a * .56, 0.006, 0.085 * k), (cx, -0.010, cz - b / 2 + 0.085 * k), brass, 0.003)
    # its own lamp: a brass arm and a long shade
    top = cz + h / 2
    tube([(cx, 0, top + .045 * k), (cx, -.10 * k, top + .115 * k), (cx, -.20 * k, top + .120 * k), (cx, -.235 * k, top + .085 * k)], 0.009 * k, brass)
    lathe([(0, 0), (0.030 * k, 0), (0.030 * k, 0.008), (0, 0.012)], brass, 32).matrix_world = Matrix.Translation((cx, 0, top + .045 * k)) @ Matrix.Rotation(math.radians(90), 4, "X")
    bpy.ops.mesh.primitive_cylinder_add(radius=0.034 * k, depth=w * .52, vertices=48, location=(cx, -.235 * k, top + .075 * k), rotation=(0, math.radians(90), 0)); put(bpy.context.object, brass)
    e = mat("bulb", (0, 0, 0), emit=(1.0, .80, .52), power=26)
    box((w * .48, 0.018 * k, 0.006), (cx, -.225 * k, top + .041 * k), e)
    area((cx, -.225 * k, top + .036 * k), (cx, -.015, cz + .10 * h), (w * .48, .03), 13 * k * k, (1.0, .82, .58), spread=125)
    area((cx, -1.5 * k, top + .35 * k), (cx, 0, cz - .1 * h), (.5 * k, .2 * k), 9 * k * k, (1.0, .84, .64), spread=48)


def light_all():
    """The corridor itself: just enough to see the bricks, the same everywhere."""
    s = bpy.context.scene; s.world.node_tree.nodes["Background"].inputs[0].default_value = (.040, .030, .026, 1)
    sun = bpy.data.lights.new("s", "SUN"); sun.energy = .13; sun.color = (1, .82, .66); sun.angle = .3
    o = bpy.data.objects.new("s", sun); s.collection.objects.link(o); o.rotation_euler = (math.radians(38), 0, math.radians(18))


def flat(W, H):
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(W, H); o = bpy.data.objects.new("c", c); bpy.context.scene.collection.objects.link(o)
    o.location = (0, -5, 0); o.rotation_euler = (math.radians(90), 0, 0); bpy.context.scene.camera = o


def wall(name):
    cols, rows, fr = FRAMES[name]; px = 130 if not DRAFT else 56
    s = fresh(cols * px, round(rows * BH / BW * px), 20 if DRAFT else 48, False)
    ms = [bumpy(mat(f"b{i}", c, r), 26, .5, .004, 8) for i, (c, r) in enumerate((((.105, .040, .026), .62), ((.085, .034, .024), .55), ((.120, .050, .032), .66), ((.070, .030, .024), .5)))]
    W, H = bricks(cols, rows, ms, bumpy(mat("mortar", (.060, .046, .038), .95), 60, .6, .004))
    if fr: frame(*fr)
    light_all(); flat(W, H)
    if name == "lit": area((.12 * W, -1.1, H * .62), (.12 * W, 0, H * .05), (.9, .3), 12, (1, .80, .56), spread=95)      # a pool of light for a man to stand in
    shoot(f"{OUT}/wall-{name}.png")


# ── the shirt ──
SW, SH = 0.74, 0.80
OUTLINE = [(.355, .012), (.40, .040), (.45, .056), (.50, .060), (.55, .056), (.60, .040), (.645, .012), (.72, .035), (.80, .075), (.875, .135), (.94, .235), (1.0, .355), (.965, .385), (.905, .415), (.845, .440), (.806, .345), (.802, .50), (.806, .75), (.812, .985), (.70, 1.0), (.50, 1.004), (.30, 1.0), (.188, .985), (.194, .75), (.198, .50), (.194, .345), (.155, .440), (.095, .415), (.035, .385), (0, .355), (.06, .235), (.125, .135), (.20, .075), (.28, .035)]


def inside(x, z):
    n, c = len(OUTLINE), False
    for i in range(n):
        (x1, z1), (x2, z2) = OUTLINE[i], OUTLINE[i - 1]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c


def edge(x, z, part):
    best = 9
    for i in part:
        (x1, z1), (x2, z2) = OUTLINE[i], OUTLINE[(i + 1) % len(OUTLINE)]; dx, dz = (x2 - x1), (z2 - z1)
        t = max(0, min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz))); best = min(best, math.hypot((x - x1 - dx * t) * SW, (z - z1 - dz * t) * SH))
    return best


def cutout(px=1400):
    """The shirt's shape as a picture (smooth edges, corners kept sharp only where cloth has them), so its edge is a clean cut."""
    P = [np.array(p) for p in OUTLINE]; n = len(P); curve = []
    for i in range(n):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]; hard = {0, 6, 11, 14, 18, 22, 26, 29}
        if i in hard: a = b
        if (i + 1) % n in hard: d = c
        for t in np.linspace(0, 1, 10, endpoint=False): curve.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    C = np.array(curve); w, h = px, round(px * 1.1); X, Z = np.meshgrid((np.arange(w) + .5) / w * 1.1 - .05, (np.arange(h) + .5) / h * 1.1 - .05); odd = np.zeros((h, w), bool)
    for (x1, z1), (x2, z2) in zip(C, np.roll(C, 1, axis=0)):
        if z1 == z2: continue
        r0, r1 = sorted((int((min(z1, z2) + .05) / 1.1 * h) - 1, int((max(z1, z2) + .05) / 1.1 * h) + 2)); r0 = max(0, r0)
        zz = Z[r0:r1]; odd[r0:r1] ^= ((z1 > zz) != (z2 > zz)) & (X[r0:r1] < (x2 - x1) * (zz - z1) / (z2 - z1) + x1)
    im = bpy.data.images.new("cut", w, h, float_buffer=False); im.colorspace_settings.name = "Non-Color"; a = np.ones((h, w, 4), np.float32); a[..., :3] = odd[::-1, :, None]; im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
    return im


CUT = None


def cut(m):
    """Nothing of the cloth outside the shape."""
    global CUT
    CUT = CUT or cutout(); nt = m.node_tree; N, L = nt.nodes, nt.links; out = next(n for n in N if n.type == "OUTPUT_MATERIAL"); was = out.inputs[0].links[0].from_socket
    u = N.new("ShaderNodeUVMap"); mp = N.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (.05 / 1.1, 1 - 1.05 / 1.1 , 0); mp.inputs["Scale"].default_value = (1 / 1.1, 1 / 1.1, 1); t = N.new("ShaderNodeTexImage"); t.image = CUT; t.extension = "CLIP"
    inv = N.new("ShaderNodeVectorMath"); inv.operation = "MULTIPLY_ADD"; inv.inputs[1].default_value = (1, -1, 1); inv.inputs[2].default_value = (0, 1, 0)
    tr = N.new("ShaderNodeBsdfTransparent"); mix = N.new("ShaderNodeMixShader")
    L.new(u.outputs[0], inv.inputs[0]); L.new(inv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0]); L.new(t.outputs[0], mix.inputs[0]); L.new(tr.outputs[0], mix.inputs[1]); L.new(was, mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])


def shirt():
    """A white shirt hung by its shoulders: a real cloth fall, then three pictures (the light on it, and which part is which)."""
    N = 70 if DRAFT else 88
    px = 620
    s = fresh(px if not DRAFT else 400, round((px if not DRAFT else 400) * 1.08), 16 if DRAFT else 128, True)
    vs, idx, fs = [], {}, []
    nz = round(N * SH / SW)
    for j in range(-3, nz + 4):
        for i in range(-3, N + 4):
            x, z = i / N, j / nz * 1.01
            if inside(x, z) or edge(x, z, range(len(OUTLINE))) < .016: idx[(i, j)] = len(vs); vs.append(((x - .5) * SW, 0, (.5 - z) * SH))
    for (i, j) in idx:
        q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
        if all(p in idx for p in q): fs.append(tuple(idx[p] for p in q))
    me = bpy.data.meshes.new("shirt"); me.from_pydata(vs, [], fs); me.update(); o = put(bpy.data.objects.new("shirt", me), None)
    uv = me.uv_layers.new(name="u")
    for l in me.loops: x, _, z = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (x / SW + .5, .5 - z / SH)
    pin = o.vertex_groups.new(name="pin")
    for v in me.vertices:
        x, z = v.co.x / SW + .5, .5 - v.co.z / SH
        if edge(x, z, (*range(0, 11), *range(29, 34))) < .011: pin.add([v.index], 1.0, "REPLACE")
    o.shape_key_add(name="Basis"); k = o.shape_key_add(name="hang"); rnd = random.Random(3)
    for v, q in zip(me.vertices, k.data):
        x, z = v.co.x, v.co.z; q.co = (x * .935, -0.014 - .009 * math.sin(x * 46 + 1.3) * (.5 - z / SH) - .004 * math.sin(x * 83 + z * 22) - rnd.random() * .001, z)
    k.value = 1.0
    c = o.modifiers.new("cloth", "CLOTH"); cs = c.settings; cs.quality = 6; cs.mass = .22; cs.tension_stiffness = cs.compression_stiffness = 18; cs.shear_stiffness = 4; cs.bending_stiffness = .22; cs.vertex_group_mass = "pin"; cs.rest_shape_key = o.data.shape_keys.key_blocks["Basis"]
    c.collision_settings.use_self_collision = False; c.collision_settings.distance_min = .004
    bpy.ops.mesh.primitive_plane_add(size=3, location=(0, .004, 0), rotation=(math.radians(90), 0, 0)); back = bpy.context.object; back.modifiers.new("c", "COLLISION"); back.collision.thickness_outer = .002; back.hide_render = True
    s.frame_end = 70; c.point_cache.frame_end = 70
    for f in range(1, 71): s.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); done = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.objects.remove(back)
    o = put(bpy.data.objects.new("s", done), None); sm = o.modifiers.new("s", "SMOOTH"); sm.iterations = 2; sm.factor = .5
    so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = .0035; so.offset = 0; su = o.modifiers.new("u", "SUBSURF"); su.levels = su.render_levels = 1
    # the collar and cuffs: rolls of cloth sewn on
    U = np.array([d.uv for d in done.uv_layers[0].data]); L = np.array([l.vertex_index for l in done.loops]); co = np.array([v.co for v in done.vertices]); uvv = np.zeros((len(co), 2)); uvv[L] = U
    def on(u, w): i = np.argmin(((uvv - (u, w)) ** 2).sum(1)); return co[i]
    white = bumpy(mat("cloth", (.80, .80, .80), .82), 900, .12, .0006, 2)
    if "Sheen Weight" in white.node_tree.nodes["Principled BSDF"].inputs: white.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = .25
    cut(white); o.data.materials.append(white)
    trim = []
    neck = [on(u, w) + np.array((0, -.011, .003)) for u, w in OUTLINE[:7]]; trim.append(tube([tuple(p) for p in neck], .0080, white, "collar"))
    for q in ((11, 12, 13, 14), (26, 27, 28, 29)): trim.append(tube([tuple(on(*OUTLINE[i]) + np.array((0, -.008, 0))) for i in q], .0058, white, "cuff"))
    # light from the frame's own lamp: above and in front, a little warm fill
    area((0, -.15, .60), (0, 0, -.05), (.62, .04), 2.0, (1.0, .90, .76), spread=140); area((.5, -1.5, .9), (0, 0, -.1), (.4, .2), 1.7, (1.0, .92, .82), spread=60); area((-1.3, -.55, .2), (0, 0, 0), (.15, 1), 1.5, (.78, .88, 1.0))
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (.05, .046, .042, 1)
    s.view_settings.look = "None"; s.view_settings.view_transform = "Standard"
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = SW * 1.02 * 1.08; co_ = bpy.data.objects.new("c", cam); s.collection.objects.link(co_); co_.location = (0, -5, 0); co_.rotation_euler = (math.radians(90), 0, 0); s.camera = co_
    shoot(f"{OUT}/shirt.png")
    # which part is which: red the sleeves, green the collar and cuffs
    s.cycles.samples = 32; s.view_settings.view_transform = "Standard"
    body = mat("id", (0, 0, 0)); nt = body.node_tree; N_, L_ = nt.nodes, nt.links; N_.clear(); out = N_.new("ShaderNodeOutputMaterial"); em = N_.new("ShaderNodeEmission"); uvn = N_.new("ShaderNodeUVMap"); sep = N_.new("ShaderNodeSeparateXYZ")
    # (the sleeve seam: a line from the shoulder to the armpit)
    a = N_.new("ShaderNodeMath"); a.operation = "SUBTRACT"; a.inputs[1].default_value = .5; b = N_.new("ShaderNodeMath"); b.operation = "ABSOLUTE"; g = N_.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; lim = N_.new("ShaderNodeMath"); lim.operation = "MULTIPLY_ADD"; lim.inputs[1].default_value = .085; lim.inputs[2].default_value = .268
    comb = N_.new("ShaderNodeCombineColor")
    L_.new(uvn.outputs[0], sep.inputs[0]); L_.new(sep.outputs[0], a.inputs[0]); L_.new(a.outputs[0], b.inputs[0]); L_.new(b.outputs[0], g.inputs[0]); L_.new(sep.outputs[1], lim.inputs[0]); L_.new(lim.outputs[0], g.inputs[1]); L_.new(g.outputs[0], comb.inputs[0]); L_.new(comb.outputs[0], em.inputs[0]); L_.new(em.outputs[0], out.inputs[0])
    cut(body); o.data.materials.clear(); o.data.materials.append(body); green = mat("g", (0, 0, 0), emit=(0, 1, 0), power=1)
    for t in trim: t.data.materials.clear(); t.data.materials.append(green)
    s.render.filepath = f"{OUT}/shirt-m.png"; bpy.ops.render.render(write_still=True)


for n in ("big", "small", "tile", "lit"):
    if n in DO: wall(n)
if "shirt" in DO: shirt()
