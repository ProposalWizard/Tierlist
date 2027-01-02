"""The back room of an old football clubhouse, at night: the table the board stands on, what lies on it, his chair, and the room behind him.
  python room.py PACKS CARDS WORK look|table|room [quality]      PACKS: Poly Haven downloads (models as NAME/NAME.gltf, surfaces as tex_NAME/Diffuse.jpg) · CARDS: portraits for the walls (guests.py) · WORK: a folder
look = one quick picture; table = the near things with their light baked in (WORK/table.glb, .npz); room = the room all the way round (WORK/room.png).
Metres; one square of the board = .2; the board's top is at 0; he sits at +y."""
import bpy, bmesh, sys, os, math, glob, time, numpy as np
from mathutils import Vector, Matrix; from PIL import Image, ImageDraw, ImageFilter
PACKS, CARDS, WORK, MODE = sys.argv[1:5]; Q = float(sys.argv[5]) if len(sys.argv) > 5 else 1.; T0 = time.time(); V = lambda *a: Vector(a); os.makedirs(WORK, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", 3)); SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"
TOP = -.048; FLOOR = -.80; BACK, SIDE, FRONT, CEIL = 3.5, 3.3, -3.6, 1.95; TX, TY0, TY1 = 1.26, -1.75, 1.36; NEAR = []
def link(o): SC.collection.objects.link(o); return o
# ---------- stuffs
def mat(name, colour=(1, 1, 1), rough=.6, metal=0., tex=None, scale=1., tint=None, emit=0., rot=0., bump=.5, sat=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; b.inputs["Base Color"].default_value = (*colour, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*colour, 1); b.inputs["Emission Strength"].default_value = emit
    if tex:
        d = f"{PACKS}/tex_{tex}" if not os.path.exists(tex) else None; c = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (scale,) * 3; mp.inputs["Rotation"].default_value = (0, 0, rot); L.new(c.outputs["Object" if d else "UV"], mp.inputs[0])
        def im(f, data):
            t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f); t.projection = "BOX" if d else "FLAT"; t.projection_blend = .2
            if data: t.image.colorspace_settings.name = "Non-Color"
            L.new(mp.outputs[0], t.inputs[0]); return t.outputs[0]
        col = im(f"{d}/Diffuse.jpg" if d else tex, False); hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = sat; L.new(col, hs.inputs["Color"]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; L.new(hs.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*(tint or (1, 1, 1)), 1); L.new(mx.outputs[2], b.inputs["Base Color"])
        if emit: L.new(mx.outputs[2], b.inputs["Emission Color"])
        if d and os.path.exists(f"{d}/Rough.jpg"): mr = N.new("ShaderNodeMapRange"); mr.inputs[3].default_value, mr.inputs[4].default_value = rough - .25, rough + .2; L.new(im(f"{d}/Rough.jpg", True), mr.inputs[0]); L.new(mr.outputs[0], b.inputs["Roughness"])
        if d and bump: bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .01; bw = N.new("ShaderNodeRGBToBW"); L.new(col, bw.inputs[0]); L.new(bw.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
    return m
# ---------- shapes
def mesh(name, vs, fs, m, near=False, smooth=False, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs], [], fs); me.materials.append(m); me.update(); o = link(bpy.data.objects.new(name, me)); smooth and me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if uv: u = me.uv_layers.new(name="UVMap"); [setattr(u.data[i], "uv", uv[l.vertex_index]) for i, l in enumerate(me.loops)]
    near and NEAR.append(o); return o
def box(name, x0, x1, y0, y1, z0, z1, m, near=False, bevel=.006):
    o = mesh(name, [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, near)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3; o.modifiers.new("n", "WEIGHTED_NORMAL"); o.data.polygons.foreach_set("use_smooth", [True] * 6)
    return o
def round_(name, prof, at, m, near=False, n=40, axis=None):
    vs = [(r * math.cos(2 * math.pi * j / n), r * math.sin(2 * math.pi * j / n), z) for r, z in prof for j in range(n)]; fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple((len(prof) - 1) * n + j for j in range(n))]; o = mesh(name, vs, fs, m, near, True)
    if axis: o.data.transform(V(*axis).to_track_quat("Z", "Y").to_matrix().to_4x4())
    o.location = at; return o
def get(name, at, turn=0., tall=None, near=False, lean=(0, 0), only=None, dim=1.):
    """a Poly Haven model, its foot at `at`, `tall` metres high"""
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{PACKS}/{name}/{name}.gltf"); new = [o for o in bpy.data.objects if o not in old]; ms = [o for o in new if o.type == "MESH" and (only is None or any(k in o.name for k in only))]; out = []
    for o in ms: q = link(bpy.data.objects.new(name, o.data.copy())); q.data.transform(o.matrix_world); out.append(q)
    for o in new: bpy.data.objects.remove(o)
    P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in out]); lo, hi = P.min(0), P.max(0); k = tall / (hi[2] - lo[2]) if tall else 1; M = Matrix.Translation(V(*at)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Rotation(math.radians(lean[0]), 4, "X") @ Matrix.Rotation(math.radians(lean[1]), 4, "Y") @ Matrix.Scale(k, 4) @ Matrix.Translation(V(-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in out: o.data.transform(M); near and NEAR.append(o)
    if dim != 1:
        for m in {m for o in out for m in o.data.materials}: n = m.node_tree.nodes["Principled BSDF"]; l = n.inputs["Base Color"].links; x = m.node_tree.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*(dim if isinstance(dim, tuple) else (dim,) * 3), 1); l and m.node_tree.links.new(l[0].from_socket, x.inputs[6]); m.node_tree.links.new(x.outputs[2], n.inputs["Base Color"])
    return out
def light(kind, at, to, power, colour, size=.3, **k):
    l = bpy.data.lights.new("l", kind); l.energy = power; l.color = colour
    if kind == "AREA": l.size = size
    else: l.shadow_soft_size = size
    for a, b in k.items(): setattr(l, a, b)
    o = link(bpy.data.objects.new("l", l)); o.location = at; o.rotation_euler = (V(*to) - V(*at)).to_track_quat("-Z", "Y").to_euler(); return o
# ---------- pictures for the walls and the window
def night():
    """out of the window: the ground across the road, its lights on, rain on the glass"""
    W, H = 900, 760; a = np.zeros((H, W, 3), np.float32); y = np.linspace(0, 1, H)[:, None, None]; a += np.array([.02, .05, .11]) * (1 - y) + np.array([.10, .20, .30]) * y ** 2; im = Image.fromarray((a * 255).astype(np.uint8)); d = ImageDraw.Draw(im); d.polygon([(0, 560), (150, 470), (520, 455), (900, 500), (900, 760), (0, 760)], fill=(9, 15, 19)); d.rectangle([0, 620, 900, 760], fill=(6, 10, 12)); rng = np.random.default_rng(2)
    g = Image.new("RGB", (W, H)); e = ImageDraw.Draw(g)
    for x, h in ((170, 150), (440, 205), (760, 120)):
        d.line([(x, 560), (x, h)], fill=(14, 20, 24), width=9); d.rectangle([x - 50, h - 42, x + 50, h + 22], fill=(18, 24, 28))
        for i in range(4):
            for j in range(3): c = (x - 36 + i * 24, h - 30 + j * 20); d.ellipse([c[0] - 8, c[1] - 8, c[0] + 8, c[1] + 8], fill=(255, 250, 232)); e.ellipse([c[0] - 24, c[1] - 24, c[0] + 24, c[1] + 24], fill=(255, 240, 205))
    e.polygon([(150, 480), (520, 460), (780, 500), (700, 400), (300, 380)], fill=(60, 92, 70))
    for i in range(26): x, y_ = int(rng.integers(0, W)), int(rng.integers(580, 700)); c = [(255, 190, 90), (255, 120, 60), (255, 230, 190)][i % 3]; d.rectangle([x, y_, x + 12, y_ + 9], fill=c); e.ellipse([x - 9, y_ - 9, x + 20, y_ + 18], fill=c)
    s = np.array(im, np.float32) + np.array(g.filter(ImageFilter.GaussianBlur(38)), np.float32) * 1.25 + np.array(g.filter(ImageFilter.GaussianBlur(9)), np.float32) * .5; im = Image.fromarray(np.clip(s, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)); d = ImageDraw.Draw(im, "RGBA")
    for i in range(420): x, y_, r = rng.integers(0, W), rng.integers(0, H), rng.uniform(1.2, 4.5); d.ellipse([x - r, y_ - r, x + r, y_ + r * 1.3], fill=(205, 225, 240, 70)); i % 9 == 0 and d.line([(x, y_), (x + rng.integers(-3, 3), y_ - rng.integers(30, 130))], fill=(190, 212, 230, 34), width=3)
    f = f"{WORK}/night.png"; im.save(f); return f
def portrait(name, tint=(1.05, .88, .66)):
    f = f"{CARDS}/g-{name}-card.png"; W = Image.new("RGB", (420, 520), (70, 58, 44)); d = ImageDraw.Draw(W); [d.ellipse([210 - r, 230 - r, 210 + r, 230 + r], fill=(70 + (300 - r) // 5, 58 + (300 - r) // 6, 44 + (300 - r) // 8)) for r in range(300, 0, -12)]
    if os.path.exists(f): im = Image.open(f).convert("RGBA").resize((470, 470)); W.paste(im, (-25, 60), im)
    a = np.array(W.convert("L"), np.float32)[:, :, None] * np.array(tint); q = f"{WORK}/p-{name}.png"; Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(q); return q
def tactics():
    W = Image.new("RGB", (900, 620), (28, 66, 46)); d = ImageDraw.Draw(W); c = (232, 236, 222); w = 6; d.rectangle([40, 40, 860, 580], outline=c, width=w); d.line([(450, 40), (450, 580)], fill=c, width=w); d.ellipse([370, 230, 530, 390], outline=c, width=w); d.rectangle([40, 180, 170, 440], outline=c, width=w); d.rectangle([730, 180, 860, 440], outline=c, width=w)
    for x, y in ((250, 150), (260, 460), (330, 300), (560, 180), (600, 430)): d.line([(x - 18, y - 18), (x + 18, y + 18)], fill=(240, 196, 84), width=8); d.line([(x + 18, y - 18), (x - 18, y + 18)], fill=(240, 196, 84), width=8)
    for a, b in (((350, 290), (545, 190)), ((575, 200), (720, 290)), ((270, 450), (580, 430))): d.line([a, b], fill=c, width=5); d.ellipse([b[0] - 9, b[1] - 9, b[0] + 9, b[1] + 9], fill=c)
    W = W.filter(ImageFilter.GaussianBlur(1.1)); f = f"{WORK}/tactics.png"; W.save(f); return f
def sheet():
    """his notes: a line-up in pencil"""
    W = Image.new("RGB", (440, 600), (196, 178, 142)); d = ImageDraw.Draw(W); c = (70, 62, 58); rng = np.random.default_rng(4)
    for y in range(36, 600, 30): d.line([(0, y), (440, y)], fill=(172, 166, 150), width=2)
    d.rectangle([50, 50, 390, 440], outline=c, width=4); d.line([(50, 245), (390, 245)], fill=c, width=3); d.ellipse([170, 195, 270, 295], outline=c, width=3); d.rectangle([140, 50, 300, 110], outline=c, width=3); d.rectangle([140, 380, 300, 440], outline=c, width=3)
    for x, y in ((110, 170), (220, 150), (320, 180), (150, 320), (290, 320)): d.line([(x - 13, y - 13), (x + 13, y + 13)], fill=(150, 34, 28), width=6); d.line([(x + 13, y - 13), (x - 13, y + 13)], fill=(150, 34, 28), width=6)
    d.line([(150, 305), (215, 170)], fill=c, width=3); d.line([(290, 305), (322, 205)], fill=c, width=3)
    for k in range(4): d.line([(60 + i * 9, 480 + k * 28 + rng.integers(-5, 6)) for i in range(int(rng.integers(18, 34)))], fill=c, width=3)
    f = f"{WORK}/sheet.png"; W.save(f); return f
def framed(x, z, w, h, pic, m, y=None, side=0):
    """a framed picture on the back wall (or, with side, on a side wall at y)"""
    f = .035; p = mesh("pic", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], mat("pic", tex=pic, rough=.35), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); obs = [p]
    for a, b, c, d in ((-w / 2 - f, w / 2 + f, h / 2, h / 2 + f), (-w / 2 - f, w / 2 + f, -h / 2 - f, -h / 2), (-w / 2 - f, -w / 2, -h / 2, h / 2), (w / 2, w / 2 + f, -h / 2, h / 2)): obs.append(box("frame", a, b, -.03, .01, c, d, m, bevel=.009))
    for o in obs: o.location = (x, BACK - .012, z) if not side else (side * (SIDE - .012), y, z); o.rotation_euler = (0, 0, -side * math.pi / 2)
# ---------- the room
def build():
    wood = mat("panel", tex="wooden_panels", scale=.62, rough=.42, tint=(1.25, 1.1, 1.0), bump=.9); plaster = mat("plaster", (.060, .135, .098), .8); floor = mat("floor", tex="wood_floor_worn", scale=.55, rough=.42, tint=(.62, .56, .54)); dark = mat("dark", tex="wood_table_001", scale=1.2, rough=.35, tint=(.9, .8, .7)); brass = mat("brass", (.72, .44, .14), .28, 1.); gilt = mat("gilt", (.58, .37, .13), .38, 1.); red = mat("red", (.33, .018, .018), .85); cream = mat("cream", (.72, .62, .44), .85)
    mesh("floor", [(-SIDE, FRONT, FLOOR), (SIDE, FRONT, FLOOR), (SIDE, BACK, FLOOR), (-SIDE, BACK, FLOOR)], [(0, 1, 2, 3)], floor); mesh("ceiling", [(-SIDE, FRONT, CEIL), (SIDE, FRONT, CEIL), (SIDE, BACK, CEIL), (-SIDE, BACK, CEIL)], [(3, 2, 1, 0)], mat("ceil", (.10, .085, .06), .9)); rail = .28
    for nm, z0, z1, m in (("low", FLOOR, rail, wood), ("high", rail, CEIL, plaster)): mesh(nm, [(-SIDE, FRONT, z0), (-SIDE, FRONT, z1), (-SIDE, BACK, z1), (-SIDE, BACK, z0), (SIDE, BACK, z1), (SIDE, BACK, z0), (SIDE, FRONT, z1), (SIDE, FRONT, z0)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6, 7), (7, 6, 1, 0)], m)
    for z0, z1, d in ((rail - .03, rail + .035, .05), (FLOOR, FLOOR + .12, .03), (CEIL - .10, CEIL, .07)): box("rail", -SIDE, SIDE, BACK - d, BACK, z0, z1, dark); box("rail", -SIDE, -SIDE + d, FRONT, BACK, z0, z1, dark); box("rail", SIDE - d, SIDE, FRONT, BACK, z0, z1, dark)
    # the window, left of him: the big night match across the road
    wx, wz, ww, wh = -1.72, .98, 1.50, 1.22; mesh("night", [(wx - ww / 2, BACK - .004, wz - wh / 2), (wx + ww / 2, BACK - .004, wz - wh / 2), (wx + ww / 2, BACK - .004, wz + wh / 2), (wx - ww / 2, BACK - .004, wz + wh / 2)], [(0, 1, 2, 3)], mat("night", tex=night(), emit=1.9), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    for x in (-ww / 2, -ww / 6, ww / 6, ww / 2): box("bar", wx + x - .022, wx + x + .022, BACK - .05, BACK, wz - wh / 2, wz + wh / 2, dark)
    for z in (-wh / 2, .12, wh / 2): box("bar", wx - ww / 2 - .05, wx + ww / 2 + .05, BACK - .055, BACK, wz + z - .024, wz + z + .024, dark)
    box("sill", wx - ww / 2 - .1, wx + ww / 2 + .1, BACK - .17, BACK, wz - wh / 2 - .05, wz - wh / 2 - .01, dark)
    for s in (-1, 1): n = 60; vs = [(wx + s * (ww / 2 + .02 + .15 * (i / n - .5) * 2 * (1 - .25 * k)), BACK - .11 + .035 * math.sin(i * 1.15 + k * .4), wz + wh / 2 + .12 - k * (wh + .34)) for k in np.linspace(0, 1, 14) for i in range(n + 1)]; o = mesh("curtain", vs, [(k * (n + 1) + i, k * (n + 1) + i + 1, (k + 1) * (n + 1) + i + 1, (k + 1) * (n + 1) + i) for k in range(13) for i in range(n)], red, smooth=True)
    round_("rod", [(.014, -ww / 2 - .28), (.014, ww / 2 + .28)], (wx, BACK - .11, wz + wh / 2 + .14), brass, axis=(1, 0, 0))
    # the wall behind him: champions, a tactics board, the trophy shelf
    framed(.05, 1.02, .34, .42, portrait("walter"), gilt); framed(-.45 - .05, 1.10, .22, .27, portrait("doreen"), gilt); framed(.55, 1.12, .24, .30, portrait("clive"), gilt); framed(.02, .50, .20, .25, portrait("ned"), dark); framed(1.18, .92, .22, .27, portrait("postman"), gilt)
    get("vintage_cabinet_01", (1.95, BACK - .28, FLOOR), 0, 1.75, dim=2.2); get("vintage_grandfather_clock_01", (2.92, BACK - .25, FLOOR), 0, 2.15, dim=2.2); get("dartboard", (-2.88, BACK - .05, .78), 0, .45)
    for i, (x, t, n) in enumerate(((1.62, .24, "brass_vase_04"), (2.30, .20, "brass_goblets"))): get(n, (x, BACK - .30, FLOOR + 1.752), 0, t)
    cup((1.95, BACK - .30, FLOOR + 1.752), .36, brass, dark)
    # the sides: a stove with its door glowing, a bookcase, a sofa, scarves on the wall
    get("barrel_stove", (-2.60, 1.35, FLOOR), 90, 1.05); get("wooden_bookshelf_worn", (SIDE - .24, 1.55, FLOOR), -90, 1.9); get("Sofa_01", (-SIDE + .55, -.55, FLOOR), 90, .86, dim=(.16, .30, .22)); get("dirty_football", (-1.95, 2.55, FLOOR), 20, .22); get("rubber_boots", (2.05, 2.75, FLOOR), 30, .30); get("round_wooden_table_01", (2.35, .35, FLOOR), 0, .66); framed(0, .95, .80, .56, tactics(), dark, .25, 1); framed(0, 1.0, .34, .42, portrait("professor"), gilt, 1.95, -1); framed(0, 1.0, .30, .37, portrait("abara"), gilt, .05, -1)
    for j, (x0, c1, c2) in enumerate(((-.62, red, cream),)):  # a scarf pinned along the rail over the pictures
        n = 44; L_ = 1.34; vs = [(x0 + L_ * i / n, BACK - .03, 1.64 - .16 * math.sin(math.pi * i / n) + dz) for i in range(n + 1) for dz in (-.075, .075)]; o = mesh("scarf", vs, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], c1); o.data.materials.append(c2); [setattr(p, "material_index", (i // 4) % 2) for i, p in enumerate(o.data.polygons)]
    rng = np.random.default_rng(5); cols = [mat(f"b{i}", k, .6) for i, k in enumerate(((.20, .03, .025), (.03, .09, .06), (.03, .05, .12), (.34, .22, .07), (.10, .05, .03), (.42, .36, .24)))]  # books on the shelves
    for i in range(6):
        y = 1.12; z = FLOOR + .135 + i * .302
        while y < 1.92:
            w, h = rng.uniform(.02, .05), rng.uniform(.15, .24)
            if rng.random() > .13: box("book", SIDE - .36, SIDE - .12, y, y + w, z, z + h, cols[int(rng.integers(6))], bevel=.003)
            y += w + .002
    # the lamp over the table and the two on the wall
    for x in (-.62, 1.52): round_("sconce", [(.05, 0), (.05, .015), (.018, .02), (.018, .08)], (x, BACK, .88 + .5), brass, axis=(0, -1, 0)); round_("shade", [(.038, 0), (.085, -.12), (.082, -.12), (.034, 0)], (x, BACK - .11, 1.50), mat("shade", (1, .56, .20), .9, emit=5.5)); light("POINT", (x, BACK - .16, 1.38), (x, 0, 0), 30, (1, .62, .30), .06)
    light("POINT", (-2.22, 1.35, FLOOR + .32), (0, 0, 0), 8, (1, .34, .08), .12); light("AREA", (wx, BACK - .30, wz), (wx * .4, 0, -.4), 34, (.42, .66, 1), 1.2); light("AREA", (0, -.2, 1.80), (0, .05, 0), 62 if MODE != "room" else 46, (1, .80, .55), .55, spread=math.radians(118)); light("AREA", (2.4, -2.4, 1.7), (.4, 1, -.2), 40, (1, .74, .50), 1.2); light("AREA", (-1.0, -2.2, 1.7), (0, 3.4, .5), 95, (1, .80, .60), 1.6)
    w = bpy.data.worlds.new("w"); SC.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.02, .03, .05, 1)
    return dark, brass, red, cream
def cup(at, tall, brass, dark, near=False):
    k = tall / .36; o = round_("cup", [(r * k, z * k) for r, z in ((.055, 0), (.055, .03), (.03, .045), (.018, .06), (.014, .10), (.024, .115), (.014, .13), (.05, .15), (.085, .20), (.10, .27), (.104, .31), (.110, .315), (.098, .316), (.08, .22), (.0, .17))], at, brass, near)
    for s in (-1, 1):
        q = [V(s * (.10 + .055 * math.sin(a)) * k, 0, (.25 + .055 * math.cos(a)) * k) for a in np.linspace(-.1, math.pi + .1, 18)]; n = 8; vs = []
        for i, p in enumerate(q): t = (q[min(i + 1, 17)] - q[max(i - 1, 0)]).normalized(); u = V(0, 1, 0); v = t.cross(u); vs += [p + (u * math.cos(b) + v * math.sin(b)) * .007 * k for b in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        h = mesh("ear", vs, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(17) for j in range(n)], brass, near, True); h.location = at
def table(dark, brass, red, cream):
    """everything close enough to touch"""
    oak = mat("oak", tex="wood_table_worn", scale=.52, rough=.36, tint=(.98, .80, .62), bump=.25); top = box("top", -TX, TX, TY0, TY1, TOP - .055, TOP, oak, True, .014); leather = mat("leather", (.020, .070, .045), .55); box("apron", -TX + .09, TX - .09, TY0 + .09, TY1 - .09, TOP - .17, TOP - .05, dark, True)
    for x in (-TX + .14, TX - .14): round_("leg", [(.05, 0), (.05, .05), (.035, .09), (.06, .2), (.065, .32), (.04, .44), (.055, .5), (.055, .6)], (x, TY1 - .14, FLOOR), dark, True, 20)
    b = box("board", -.764, .764, -1.14, 1.14, TOP, -.001, mat("marble", (.04, .12, .08), .3), bevel=0); b["ghost"] = 1  # only its shadow is wanted: the game has the board
    get("GreenChair_01", (0, TY1 + .36, FLOOR), 0, 1.42, True, dim=1.9); T = TOP + .001
    # left of the board: his old score book and pencil, a mug; right: a clock, a cup, medals
    def book(x, y, z, w, d, h, turn, m):
        o = box("book", -w / 2, w / 2, -d / 2, d / 2, 0, h, m, True, .004); p = box("pages", -w / 2 + .004, w / 2 + .004 - .010, -d / 2 + .005, d / 2 - .005, .005, h - .005, cream, True, .001)
        for q in (o, p): q.location = (x, y, z); q.rotation_euler = (0, 0, math.radians(turn))
        p.scale = (1.012, 1, 1)
    blue = mat("blue", (.022, .055, .13), .6); book(-1.01, -.10, T, .20, .27, .034, 8, red); book(-1.00, -.11, T + .034, .17, .24, .026, -7, blue); round_("pencil", [(.0045, 0), (.0045, .15), (.001, .165)], (-.93, -.20, T + .067), mat("pencil", (.75, .46, .05), .5), True, 8, (.5, .85, 0))
    mug(-1.02, .55, T, mat("mug", (.62, .60, .54), .22), mat("tea", (.13, .045, .012), .15)); get("mantel_clock_01", (1.02, .66, T), -24, .30, True); cup((1.0, .16, T), .25, brass, dark, True)
    for i, (x, y, z) in enumerate(((.93, -.30, 0), (.975, -.345, 0), (.95, -.315, .007), (1.05, -.27, 0))): round_("medal", [(.026, 0), (.028, .002), (.028, .005), (.026, .007), (.018, .0062), (.0, .0062)], (x, y, T + z), brass, True, 24)
    n = 30; q = [V(.95 + .10 * math.sin(i * .22) + .002 * i, -.36 - .016 * i, T + .003 + .004 * math.sin(i * .9)) for i in range(n)]; o = mesh("ribbon", [p + V(w_, 0, 0) for p in q for w_ in (-.017, .017)], [(2 * i + 2, 2 * i + 3, 2 * i + 1, 2 * i) for i in range(n - 1)], red, True, True); get("dirty_football", (-1.0, -.78, T), 50, .22, True)
    o = mesh("sheet", [(-.11, -.15, .001), (.11, -.15, .001), (.11, .15, .003), (-.11, .15, .001)], [(0, 1, 2, 3)], mat("sheet", tex=sheet(), rough=.8), True, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); o.location = (1.0, -.92, T); o.rotation_euler = (0, 0, .22)
def mug(x, y, z, m, tea):
    round_("mug", [(.034, 0), (.040, .004), (.041, .05), (.041, .095), (.039, .097), (.036, .094), (.036, .02), (0, .018)], (x, y, z), m, True, 32); round_("tea", [(.0355, .078), (.0, .0782)], (x, y, z), tea, True, 32); q = [V(.040 + .030 * math.sin(a), 0, .05 + .028 * math.cos(a)) for a in np.linspace(0, math.pi, 14)]; n = 8; vs = []
    for i, p in enumerate(q): t = (q[min(i + 1, 13)] - q[max(i - 1, 0)]).normalized(); u = V(0, 1, 0); v = t.cross(u); vs += [p + (u * math.cos(b) + v * math.sin(b)) * .0058 for b in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    h = mesh("ear", vs, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(13) for j in range(n)], m, True, True); h.location = (x, y, z); h.rotation_euler = (0, 0, 2.5)
parts = build(); table(*parts)
c = link(bpy.data.objects.new("c", bpy.data.cameras.new("c"))); SC.camera = c
if MODE == "look":
    c.data.lens = 30; c.location = (.25, -2.0, 1.15); c.rotation_euler = (V(0, 1.2, .10) - c.location).to_track_quat("-Z", "Y").to_euler(); SC.render.resolution_x, SC.render.resolution_y = 1100, 760; SC.cycles.samples = int(36 * Q); SC.render.filepath = f"{WORK}/look.png"; bpy.ops.render.render(write_still=True)
if MODE == "room":
    # everything round the middle of the table, as far as you can ever look: 220 degrees wide, 75 down to 40 up
    for o in NEAR + [o for o in bpy.data.objects if o.get("ghost")]: o.visible_camera = False
    c.data.type = "PANO"; k = c.data if hasattr(c.data, "panorama_type") else c.data.cycles; k.panorama_type = "EQUIRECTANGULAR"; k.longitude_min, k.longitude_max, k.latitude_min, k.latitude_max = (math.radians(a) for a in (-110, 110, -75, 40)); c.location = (0, -1.0, 1.0); c.rotation_euler = (math.pi / 2, 0, 0); SC.render.resolution_x, SC.render.resolution_y = 2640, 1380; SC.cycles.samples = int(64 * Q); SC.view_settings.exposure = .35; SC.render.filepath = f"{WORK}/room.png"; bpy.ops.render.render(write_still=True)
if MODE == "table":
    size = 2048; c.location = (0, -2.3, 2.3); c.rotation_euler = (V(0, .3, 0) - c.location).to_track_quat("-Z", "Y").to_euler(); obs = []
    for m in bpy.data.materials: # a clock is read through its glass
        if "glass" in m.name: nt = m.node_tree; nt.links.new(nt.nodes.new("ShaderNodeBsdfTransparent").outputs[0], [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0].inputs[0])
    for o in NEAR:
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; n = len(o.data.polygons)
        if o.name.split(".")[0] in ("top", "apron", "book", "sheet"): # nobody sees under these
            b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.z < -.9 or (o.name.startswith("apron") and f.normal.z > .9)], context="FACES"); b.to_mesh(o.data); b.free()
        if n > 9000: b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(o.data); b.free()
        if n > 9000: d = o.modifiers.new("d", "DECIMATE"); d.ratio = 7000 / n
        bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = o.data
        if not me.uv_layers: me.uv_layers.new(name="UVMap")
        me.uv_layers[0].name = "UVMap"; [me.uv_layers.remove(u) for u in list(me.uv_layers)[1:]]; me.uv_layers.new(name="bake"); me.uv_layers.active = me.uv_layers["bake"]; me.uv_layers["UVMap"].active_render = True; 
        if not o.name.startswith(("dirty",)): bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.002); bpy.ops.object.mode_set(mode="OBJECT")
        obs.append((o, len(me.polygons)))
    # how much of the picture each thing gets for its size
    grow = {"top": 1.0, "apron": .25, "leg": .2, "GreenChair_01": .75, "mantel_clock_01": 1.7, "dirty_football": 1.5}; bpy.ops.object.select_all(action="DESELECT")
    for o, _ in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0][0]; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT")
    for o, _ in obs: u = o.data.uv_layers["bake"]; a = np.empty(len(u.data) * 2, np.float32); u.data.foreach_get("uv", a); u.data.foreach_set("uv", a * grow.get(o.name.split(".")[0], 1.6))
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = "table"; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(margin=.0015, rotate=True); bpy.ops.object.mode_set(mode="OBJECT"); print("triangles", sum(len(p.vertices) - 2 for p in o.data.polygons), f"{time.time() - T0:.0f}s", flush=True)
    im = bpy.data.images.new("lit", size, size, float_buffer=True)
    for m in o.data.materials: n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n
    SC.cycles.samples = int(80 * Q); SC.render.bake.view_from = "ACTIVE_CAMERA"; bpy.ops.object.bake(type="COMBINED", margin=6); SC.view_settings.exposure = .35; im.save_render(f"{WORK}/table.png", scene=SC)
    me = o.data; me.uv_layers.remove(me.uv_layers["UVMap"]); [me.color_attributes.remove(a) for a in list(me.color_attributes)]; gl = [i for i, m in enumerate(me.materials) if "glass" in m.name]; b = bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b, geom=[f for f in b.faces if f.material_index in gl], context="FACES"); b.to_mesh(me); b.free()
    ch = [i for i, m in enumerate(me.materials) if "chair" in m.name.lower()]; print("chair stuff", ch, [m.name for m in me.materials])
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_mode(type="FACE"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT"); me.polygons.foreach_set("select", [p.material_index in ch for p in me.polygons]); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.separate(type="SELECTED"); bpy.ops.object.mode_set(mode="OBJECT"); two = [x for x in bpy.context.selected_objects]; [setattr(x, "name", "table" if x is o else "chair") for x in two]
    for x in two: x.data.materials.clear()
    bpy.ops.export_scene.gltf(filepath=f"{WORK}/g-table.glb", use_selection=True, export_yup=True)
print(MODE, f"{time.time() - T0:.0f}s")
